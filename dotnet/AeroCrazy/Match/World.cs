using AeroCrazy.Combat;
using AeroCrazy.Flight;
using AeroCrazy.Landscape;
using AeroCrazy.Numerics;

namespace AeroCrazy.Match;

/// <summary>Junta os componentes da partida e avança um quadro.</summary>
public sealed class World
{
    private readonly Airspace airspace;

    public Terrain Terrain { get; }
    public Session Session { get; } = new();
    public Encounters Encounters { get; }
    public SideRings SideRings { get; }
    public Cleared Cleared { get; } = new();
    public ShotPool Shots { get; } = new();
    public Arsenal Arsenal { get; }
    public EventLog Events { get; } = new();
    public Aircraft Aircraft { get; private set; }
    public ChaseCamera Camera { get; private set; }

    public World(Terrain terrain)
    {
        Terrain = terrain;
        airspace = new Airspace(terrain);
        Encounters = new Encounters(terrain, Session);
        SideRings = new SideRings(terrain, airspace);
        Arsenal = new Arsenal(Cleared);
        Aircraft = new Aircraft(terrain.River, 0f);
        Camera = new ChaseCamera(Aircraft);
    }

    public void Step(Controls controls, float dt)
    {
        River river = Terrain.River;
        Events.Clear();
        Session.Tick(dt);
        if (controls.Has(Buttons.Menu)) Session.Reset();
        if (controls.Has(Buttons.Start) && Session.CanBegin) Begin(controls.Has(Buttons.Tour) ? GameMode.Tour : GameMode.War);
        switch (Session.Phase)
        {
            case Phase.Flying:
                Vec3 before = Aircraft.Position;
                Aircraft.Update(controls, river.Heading(Aircraft.S), dt);
                airspace.KeepInReach(Aircraft);
                Fly(controls, before, dt);
                break;
            case Phase.Ready:
                Aircraft.Update(Controls.Autopilot(Aircraft, river), river.Heading(Aircraft.S), dt);
                break;
            default:
                Shots.Advance(Terrain, dt);
                Session.CountDown(dt);
                if (Session.Phase == Phase.Crashed && Session.Timer <= 0f) Respawn();
                break;
        }
        Camera.Update(Aircraft, dt);
    }

    private void Begin(GameMode mode)
    {
        Session.Begin(Aircraft.S, mode);
        Cleared.Clear();
        Shots.Clear();
        Arsenal.Reset(keepSelection: false);
        Aircraft = new Aircraft(Terrain.River, Aircraft.S);
        Events.Add(GameEvent.Start, Aircraft.Position);
    }

    /// <summary>Volta ao centro do rio, no ponto da queda, com um escudo temporário.</summary>
    private void Respawn()
    {
        Aircraft = new Aircraft(Terrain.River, Aircraft.S);
        Camera = new ChaseCamera(Aircraft);
        Session.Resume();
        Arsenal.Reset(keepSelection: true);
    }

    private void Fly(Controls controls, Vec3 before, float dt)
    {
        float oldS = -before.Z;
        Rules rules = Session.Rules;
        Session.WearShield(dt);
        if (rules.Weapons)
        {
            if (controls.Has(Buttons.Fire)) FireGun(controls.Has(Buttons.Jet));
            Fight(controls, dt);
        }
        Shots.Advance(Terrain, dt);
        if (rules.Scoring) Award((Aircraft.S - oldS) * 0.1f);
        if (rules.Enemies) MeetEncounters();
        PassArch(oldS);
        if (rules.Fuel && Session.Burn(Aircraft.Speed, dt)) Crash();
        else if (Session.Protected)
        {
            if (airspace.Blocked(Aircraft.X, Aircraft.S)) airspace.Slide(Aircraft, before, dt);
        }
        else if (airspace.Scrapes(Aircraft)) Crash();
    }

    /// <summary>No F-22, o canhão fica na raiz da asa direita e a munição é contada.</summary>
    private void FireGun(bool jet)
    {
        bool fired = jet
            ? Shots.Ready && Arsenal.SpendRounds() && Shots.Fire(Aircraft, 1.1f, Arsenal.GunCadence)
            : Shots.Fire(Aircraft, 0f, 0.17f);
        if (fired) Events.Add(GameEvent.Shot, Aircraft.Position);
    }

    private void Award(float points)
    {
        if (Session.Award(points)) Events.Add(GameEvent.ExtraLife, Aircraft.Position);
    }

    private void MeetEncounters()
    {
        int slot = Encounters.SlotAt(Aircraft.S);
        for (int id = slot - 1; id < slot + 7; id++)
        {
            Encounter it = Encounters.At(id);
            if (it.Exists && !Cleared.Has(id))
            {
                if (it.Kind == EncounterKind.FuelRing) Collect(it, id); else Face(it, id);
            }
            foreach (bool right in (ReadOnlySpan<bool>)[false, true])
            {
                int ringId = SideRings.IdOf(id, right);
                Encounter ring = SideRings.At(id, right);
                if (ring.Exists && !Cleared.Has(ringId)) Collect(ring, ringId);
            }
        }
    }

    private void Collect(Encounter ring, int id)
    {
        if (!ring.Touches(Aircraft.X, Aircraft.S, 0f, 2f)) return;
        Cleared.Add(id);
        Session.Refuel();
        Arsenal.Resupply();
        Events.Add(GameEvent.Refuel, ring.Position);
        Award(50f);
    }

    /// <summary>Um inimigo ou uma rocha: pode ser atingido por tiros e derruba o avião.</summary>
    private void Face(Encounter it, int id)
    {
        Vec3 at = new(it.X, Aircraft.CruiseAltitude, -it.S);
        if (Shots.Hits(it))
        {
            if (it.Kind == EncounterKind.Spire) Events.Add(GameEvent.Spark, at + new Vec3(0f, 0f, 4f));
            else
            {
                bool drone = it.Kind == EncounterKind.Drone;
                Cleared.Add(id);
                Events.Add(drone ? GameEvent.DroneDown : GameEvent.DredgerDown, at);
                Award(drone ? 150f : 100f);
                return;
            }
        }
        if (Session.Protected || !it.Touches(Aircraft.X, Aircraft.S, 2.8f, 4f)) return;
        if (it.Kind != EncounterKind.Spire) Cleared.Add(id);
        Crash();
    }

    /// <summary>Mira, portas e mísseis do F-22.</summary>
    private void Fight(Controls controls, float dt)
    {
        bool jet = controls.Has(Buttons.Jet);
        if (jet)
        {
            if (controls.Has(Buttons.Swap)) Arsenal.Swap();
            if (Arsenal.Track(Aircraft, Encounters, Terrain, dt)) Events.Add(GameEvent.Lock, Aircraft.Position);
            // Apertar de novo enquanto a baia abre não é um erro.
            if (controls.Has(Buttons.Launch) && !Arsenal.Launching)
                Events.Add(Arsenal.Request() ? GameEvent.Bay : GameEvent.NoLock, Aircraft.Position);
        }
        if (Arsenal.Operate(Aircraft, jet && controls.Has(Buttons.Fire), dt)) Events.Add(GameEvent.Missile, Aircraft.Position);
        for (int i = 0; i < Arsenal.Missiles.Length; i++)
            if (Arsenal.Missiles[i] is { } missile) Guide(missile, i, dt);
    }

    private void Guide(Missile missile, int index, float dt)
    {
        Vec3 last = missile.Position;
        switch (missile.Guide(Encounters, Cleared, Terrain, dt))
        {
            case FlightResult.Hit:
                Arsenal.Discard(index);
                Cleared.Add(missile.Target);
                Events.Add(GameEvent.DroneDown, Encounters.At(missile.Target).Position);
                Award(150f);
                break;
            case FlightResult.Lost:
                Arsenal.Discard(index);
                Events.Add(GameEvent.MissileLost, last);
                break;
        }
    }

    /// <summary>Cada arco de pedra marca um novo trecho.</summary>
    private void PassArch(float before)
    {
        float arch = MathF.Floor(Aircraft.S / Encounters.ArchEvery);
        if (arch <= MathF.Floor(before / Encounters.ArchEvery)) return;
        if (Terrain.River.Shore(Aircraft.X, Aircraft.S) is > 6f and < 32f && !Session.Protected) Crash();
        if (!Session.Flying) return;
        Session.NextStage();
        Arsenal.Rearm();
        Events.Add(GameEvent.Arch, Aircraft.Position);
        if (Session.Rules.Scoring) Award(500f);
    }

    private void Crash()
    {
        if (!Session.Flying) return;
        Events.Add(GameEvent.Crash, Aircraft.Position);
        if (Session.Crash()) Events.Add(GameEvent.GameOver, Aircraft.Position);
    }
}

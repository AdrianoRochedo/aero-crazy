using AeroCrazy.Flight;
using AeroCrazy.Landscape;
using AeroCrazy.Match;

namespace AeroCrazy.Combat;

/// <summary>Armamento do F-22: mísseis nas baias, canhão, portas e travamento de alvo.</summary>
public sealed class Arsenal
{
    /// <summary>100 tiros por segundo: cada traçante desenhado representa seis projéteis.</summary>
    public const float GunCadence = 0.06f;
    private const int RoundsPerTracer = 6;
    // Carga ar-ar interna do F-22, segundo a Força Aérea dos EUA.
    private const int RadarLoad = 6;
    private const int HeatLoad = 2;
    private const int GunLoad = 480;

    private readonly Missile?[] missiles = new Missile?[4];
    private readonly Func<int, bool> available;
    /// <summary>Tipo do míssil que espera a porta abrir.</summary>
    private MissileKind pending;

    public Arsenal(Cleared cleared) => available = id => !cleared.Has(id) && !Engaged(id);

    public int Radar { get; private set; } = RadarLoad;
    public int Heat { get; private set; } = HeatLoad;
    public int Rounds { get; private set; } = GunLoad;
    public MissileKind Selected { get; private set; } = MissileKind.Radar;
    public Targeting Targeting { get; private set; } = new();
    public BayDoors Doors { get; private set; } = new();
    public bool Launching => pending != MissileKind.None;
    public ReadOnlySpan<Missile?> Missiles => missiles;

    private int Left(MissileKind kind) => kind == MissileKind.Heat ? Heat : Radar;

    /// <summary>Avião novo: carga completa, portas fechadas e nada em voo.</summary>
    public void Reset(bool keepSelection)
    {
        Rearm();
        Array.Clear(missiles);
        pending = MissileKind.None;
        Targeting = new Targeting();
        Doors = new BayDoors();
        if (!keepSelection) Selected = MissileKind.Radar;
    }

    /// <summary>Repõe toda a carga, sem mexer nos mísseis em voo nem nas portas.</summary>
    public void Rearm() => (Radar, Heat, Rounds) = (RadarLoad, HeatLoad, GunLoad);

    /// <summary>Um anel devolve parte da carga.</summary>
    public void Resupply() => (Radar, Rounds) = (Math.Min(Radar + 1, RadarLoad), Math.Min(Rounds + 160, GunLoad));

    public void Swap()
    {
        if (Launching) return;
        Selected = Selected == MissileKind.Radar ? MissileKind.Heat : MissileKind.Radar;
        Targeting.Release();
    }

    /// <summary>Gasta munição do canhão; devolve se há o que disparar.</summary>
    public bool SpendRounds()
    {
        if (Rounds < RoundsPerTracer) return false;
        Rounds -= RoundsPerTracer;
        return true;
    }

    private bool Engaged(int id) => Array.Exists(missiles, m => m?.Target == id);

    /// <summary>Devolve se o buscador acabou de travar em um alvo.</summary>
    public bool Track(Aircraft a, Encounters all, Terrain terrain, float dt) =>
        !Launching && Targeting.Track(a, MissileSpec.Of(Selected), Left(Selected) > 0, all, terrain, available, dt);

    /// <summary>Pede o lançamento: a porta abre primeiro. Devolve se foi aceito.</summary>
    public bool Request()
    {
        if (Launching || !Targeting.Locked || Left(Selected) <= 0 || Array.IndexOf(missiles, null) < 0) return false;
        pending = Selected;
        return true;
    }

    /// <summary>Anima as portas e solta o míssil quando a baia está aberta. Devolve se um míssil saiu.</summary>
    public bool Operate(Aircraft a, bool firingGun, float dt)
    {
        // Dois AIM-9: primeiro a baia direita, depois a esquerda.
        bool rightNext = Heat > 1;
        bool radar = pending == MissileKind.Radar;
        bool heat = pending == MissileKind.Heat;
        Doors.Animate(radar, heat && !rightNext, heat && rightNext, firingGun, dt);
        if (!Launching) return false;
        float door = radar ? Doors.Main : rightNext ? Doors.Right : Doors.Left;
        if (door < 1f) return false;
        float side = radar ? (Radar % 2 == 1 ? -0.45f : 0.45f) : rightNext ? 1.9f : -1.9f;
        Launch(a, side);
        return true;
    }

    private void Launch(Aircraft a, float side)
    {
        int free = Array.IndexOf(missiles, null);
        if (free >= 0) missiles[free] = new Missile(pending, Targeting.Target, a, side);
        if (pending == MissileKind.Radar) Radar--; else Heat--;
        pending = MissileKind.None;
        Doors.HoldOpen();
        Targeting.Release();
    }

    public void Discard(int index) => missiles[index] = null;
}

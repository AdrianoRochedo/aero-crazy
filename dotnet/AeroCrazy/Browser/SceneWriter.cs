using AeroCrazy.Combat;
using AeroCrazy.Landscape;
using AeroCrazy.Match;
using AeroCrazy.Numerics;

namespace AeroCrazy.Browser;

/// <summary>Dados do quadro para desenhar: placar, encontros, eventos, projéteis e armas. O formato é lido por `web/src/core.js`.</summary>
public sealed class SceneWriter(World world)
{
    private const int ItemsAt = 16;
    private const int EventsAt = 256;
    private const int ShotsAt = 304;
    private const int MissilesAt = 384;
    private const int ArsenalAt = 409;
    private const int SlotsBehind = 1;
    private const int SlotsAhead = 17;
    private const float ArchKind = 5f;

    public void Write(Span<float> scene)
    {
        Session g = world.Session;
        bool gone = g.Phase is Phase.Crashed or Phase.Over;
        bool blink = g.Shield > 0f && g.Rules.Deadly && (int)(g.Clock * 9f) % 2 == 0 && g.Flying;
        scene[0] = WriteItems(scene[ItemsAt..EventsAt]);
        scene[1] = WriteShots(scene[ShotsAt..MissilesAt]);
        scene[2] = world.Events.Count;
        scene[3] = (int)g.Phase;
        scene[4] = g.Score;
        scene[5] = g.Lives;
        scene[6] = g.Fuel;
        scene[7] = g.Phase == Phase.Ready ? 0f : world.Aircraft.S - g.Origin;
        scene[8] = g.Stage;
        scene[9] = gone || blink ? 0f : 1f;
        scene[10] = g.Timer;
        scene[11] = (int)g.Mode;
        world.Events.CopyTo(scene[EventsAt..ShotsAt]);
        scene[MissilesAt] = WriteMissiles(scene[(MissilesAt + 1)..ArsenalAt]);
        WriteArsenal(scene.Slice(ArsenalAt, 12));
    }

    private int WriteItems(Span<float> items)
    {
        int count = 0;
        if (world.Session.Phase != Phase.Ready && world.Session.Rules.Enemies)
        {
            int slot = Encounters.SlotAt(world.Aircraft.S);
            for (int id = slot - SlotsBehind; id < slot + SlotsAhead; id++)
            {
                Encounter it = world.Encounters.At(id);
                if (it.Exists && !world.Cleared.Has(id)) Put(items, count++, it);
                foreach (bool right in (ReadOnlySpan<bool>)[false, true])
                {
                    Encounter ring = world.SideRings.At(id, right);
                    if (ring.Exists && !world.Cleared.Has(SideRings.IdOf(id, right))) Put(items, count++, ring);
                }
            }
        }
        River river = world.Terrain.River;
        float first = MathF.Floor(world.Aircraft.S / Encounters.ArchEvery);
        for (int k = 0; k < 2; k++)
        {
            float s = (first + k) * Encounters.ArchEvery;
            if (s > 100f && s - world.Aircraft.S < 1250f)
                Put(items, count++, ArchKind, new Vec3(river.Center(s), 0f, -s), -river.Heading(s), river.HalfWidth(s) + 15f);
        }
        return count;
    }

    private static void Put(Span<float> items, int index, Encounter it) => Put(items, index, (int)it.Kind, it.Position, it.Spin, 1f);

    private static void Put(Span<float> items, int index, float kind, Vec3 p, float spin, float width)
    {
        Span<float> item = items.Slice(index * 6, 6);
        item[0] = kind;
        p.CopyTo(item[1..]);
        item[4] = spin;
        item[5] = width;
    }

    private int WriteShots(Span<float> target)
    {
        int count = 0;
        foreach (Shot shot in world.Shots.Shots)
        {
            if (!shot.Flying) continue;
            Span<float> entry = target.Slice(count++ * 4, 4);
            new Vec3(shot.X, shot.Y, -shot.S).CopyTo(entry);
            entry[3] = -shot.Yaw;
        }
        return count;
    }

    private int WriteMissiles(Span<float> target)
    {
        int count = 0;
        foreach (Missile? missile in world.Arsenal.Missiles)
        {
            if (missile is null) continue;
            Span<float> entry = target.Slice(count++ * 6, 6);
            missile.Position.CopyTo(entry);
            entry[3] = -missile.Yaw;
            entry[4] = missile.Pitch;
            entry[5] = (int)missile.Kind + (missile.Burning ? 10f : 0f);
        }
        return count;
    }

    private void WriteArsenal(Span<float> target)
    {
        Arsenal g = world.Arsenal;
        bool aiming = g.Targeting.Target != Targeting.NoTarget;
        Vec3 at = aiming ? world.Encounters.At(g.Targeting.Target).Position : default;
        ReadOnlySpan<float> own = [g.Radar, g.Heat, g.Rounds, (int)g.Selected, g.Doors.Main, g.Doors.Left, g.Doors.Right,
            aiming ? Scalar.Clamp(g.Targeting.Lock, 0f, 1f) : -1f, at.X, at.Y, at.Z, g.Doors.Gun];
        own.CopyTo(target);
    }
}

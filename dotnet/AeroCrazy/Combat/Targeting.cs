using AeroCrazy.Flight;
using AeroCrazy.Landscape;
using AeroCrazy.Match;
using AeroCrazy.Numerics;

namespace AeroCrazy.Combat;

/// <summary>Procura e trava o drone mais próximo do nariz.</summary>
public sealed class Targeting
{
    public const int NoTarget = -1;

    public int Target { get; private set; } = NoTarget;
    /// <summary>De 0 a 1 enquanto o buscador trava.</summary>
    public float Lock { get; private set; }
    public bool Locked => Lock >= 1f && Target != NoTarget;

    public void Release() => (Target, Lock) = (NoTarget, 0f);

    /// <summary>Devolve se acabou de travar.</summary>
    /// <param name="available">Diz se um alvo ainda não foi destruído nem tem míssil a caminho.</param>
    public bool Track(Aircraft a, MissileSpec spec, bool armed, Encounters all, Terrain terrain, Func<int, bool> available, float dt)
    {
        int found = armed ? Best(a, spec, all, terrain, available) : NoTarget;
        if (found != Target) (Target, Lock) = (found, 0f);
        if (found == NoTarget || Lock >= 1f) return false;
        Lock += dt / spec.LockTime;
        return Lock >= 1f;
    }

    private int Best(Aircraft a, MissileSpec spec, Encounters all, Terrain terrain, Func<int, bool> available)
    {
        int found = NoTarget;
        float best = 1000000f;
        int first = Encounters.SlotAt(a.S);
        for (int id = first; id < first + 18; id++)
        {
            Encounter e = all.At(id);
            if (e.Kind != EncounterKind.Drone || !available(id) || !Sees(a, spec, e, terrain)) continue;
            float off = MathF.Abs(MathF.Atan2(e.X - a.X, e.S - a.S) - a.Yaw);
            // O alvo atual tem preferência, para a mira não pular.
            float score = (e.S - a.S) * (0.4f + off * 3f) * (id == Target ? 0.3f : 1f);
            if (score < best) (best, found) = (score, id);
        }
        return found;
    }

    /// <summary>O alvo está dentro do cone do buscador, na distância certa e sem pedra no caminho?</summary>
    private static bool Sees(Aircraft a, MissileSpec spec, Encounter e, Terrain terrain)
    {
        float ahead = e.S - a.S;
        if (ahead < spec.Near || ahead > spec.Far) return false;
        if (MathF.Abs(MathF.Atan2(e.X - a.X, ahead) - a.Yaw) > spec.Cone) return false;
        for (int i = 1; i < 8; i++)
        {
            float k = i / 8f;
            if (terrain.Obstacle(Scalar.Mix(a.X, e.X, k), Scalar.Mix(a.S, e.S, k)) > Aircraft.CruiseAltitude) return false;
        }
        return true;
    }
}

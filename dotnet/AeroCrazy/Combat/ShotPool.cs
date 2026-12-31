using AeroCrazy.Flight;
using AeroCrazy.Landscape;
using AeroCrazy.Match;

namespace AeroCrazy.Combat;

public record struct Shot(float X, float Y, float S, float Yaw, float Life)
{
    public readonly bool Flying => Life > 0f;
}

/// <summary>Projéteis em voo e cadência de tiro.</summary>
public sealed class ShotPool
{
    private const float ShotSpeed = 250f;
    private readonly Shot[] shots = new Shot[20];
    private float cooldown;

    public bool Ready => cooldown <= 0f;
    public ReadOnlySpan<Shot> Shots => shots;

    public void Clear()
    {
        Array.Clear(shots);
        cooldown = 0f;
    }

    /// <summary>Dispara se a cadência permitir. `side` é a posição do cano. Devolve se houve disparo.</summary>
    public bool Fire(Aircraft a, float side, float cadence)
    {
        if (!Ready) return false;
        int free = Array.FindIndex(shots, shot => !shot.Flying);
        if (free < 0) return false;
        float sin = MathF.Sin(a.Yaw);
        float cos = MathF.Cos(a.Yaw);
        shots[free] = new Shot(a.X + sin * 8f + cos * side, a.Y, a.S + cos * 8f - sin * side, a.Yaw, 1.05f);
        cooldown = cadence;
        return true;
    }

    public void Advance(Terrain terrain, float dt)
    {
        cooldown -= dt;
        foreach (ref Shot shot in shots.AsSpan())
        {
            if (!shot.Flying) continue;
            shot.X += MathF.Sin(shot.Yaw) * ShotSpeed * dt;
            shot.S += MathF.Cos(shot.Yaw) * ShotSpeed * dt;
            shot.Life -= dt;
            if (terrain.Obstacle(shot.X, shot.S) > shot.Y) shot.Life = 0f;
        }
    }

    /// <summary>Consome o primeiro projétil que toca o alvo.</summary>
    public bool Hits(Encounter target)
    {
        foreach (ref Shot shot in shots.AsSpan())
        {
            if (!shot.Flying || !target.Touches(shot.X, shot.S, 1.3f, 3.2f)) continue;
            shot.Life = 0f;
            return true;
        }
        return false;
    }
}

using AeroCrazy.Flight;
using AeroCrazy.Landscape;
using AeroCrazy.Match;
using AeroCrazy.Numerics;

namespace AeroCrazy.Combat;

public enum FlightResult { Flying, Hit, Lost }

/// <summary>Um míssil lançado, que persegue seu alvo até acertar ou se perder.</summary>
public sealed class Missile(MissileKind kind, int target, Aircraft a, float side)
{
    private readonly MissileSpec spec = MissileSpec.Of(kind);
    private float x = a.X + MathF.Cos(a.Yaw) * side;
    private float y = a.Y - (kind == MissileKind.Radar ? 0.9f : 0.3f);
    private float s = a.S - MathF.Sin(a.Yaw) * side;
    private float climb = -MissileSpec.Of(kind).Drop;
    private float speed = a.Speed;
    private float age;

    public MissileKind Kind => kind;
    public int Target => target;
    public float Yaw { get; private set; } = a.Yaw;
    public float Pitch => MathF.Atan2(climb, speed);
    public bool Burning => age >= spec.Ignition;
    public Vec3 Position => new(x, y, -s);

    public FlightResult Guide(Encounters all, Cleared cleared, Terrain terrain, float dt)
    {
        Encounter e = all.At(target);
        bool gone = cleared.Has(target);
        float drift = gone ? 0f : (all.At(target, 0.1f).X - e.X) * 10f;
        Vec3 aim = gone ? new Vec3(x + MathF.Sin(Yaw) * 100f, y, -(s + MathF.Cos(Yaw) * 100f)) : e.Position;
        // Passos curtos: a 330 m/s um quadro inteiro poderia saltar o alvo.
        for (int i = 0; i < 4; i++)
        {
            Fly(aim, drift, dt * 0.25f);
            if (!gone && MathF.Abs(x - e.X) < 5f && MathF.Abs(s - e.S) < 5f && MathF.Abs(y - e.Y) < 5f) return FlightResult.Hit;
            if (age > 5f || y < 0.3f || terrain.Obstacle(x, s) > y) return FlightResult.Lost;
        }
        return FlightResult.Flying;
    }

    /// <summary>Cai da baia, acende o motor e persegue o ponto em que o alvo estará.</summary>
    private void Fly(Vec3 aim, float drift, float dt)
    {
        age += dt;
        if (!Burning) climb -= 9.8f * dt;
        else
        {
            speed = Scalar.Approach(speed, spec.TopSpeed, 1.9f, dt);
            float ahead = -aim.Z - s;
            float wait = Scalar.Clamp(ahead / speed, 0f, 3f);
            // Longe, segue a posição prevista pelo radar do avião; perto, o próprio buscador refina a mira.
            float lead = ahead < spec.Active ? drift * wait : drift * wait * 0.4f;
            float want = MathF.Atan2(aim.X + lead - x, ahead > 1f ? ahead : 1f);
            Yaw += Scalar.Clamp(want - Yaw, -spec.Turn * dt, spec.Turn * dt);
            climb = Scalar.Approach(climb, Scalar.Clamp((aim.Y - y) * 3.5f, -30f, 30f), 7f, dt);
        }
        x += MathF.Sin(Yaw) * speed * dt;
        s += MathF.Cos(Yaw) * speed * dt;
        y += climb * dt;
    }
}

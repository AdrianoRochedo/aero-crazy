using AeroCrazy.Landscape;
using AeroCrazy.Numerics;

namespace AeroCrazy.Flight;

/// <summary>Estado e física do avião. Só o rumo move o avião para os lados; nada o arrasta.</summary>
public sealed class Aircraft
{
    public const float MinSpeed = 32f;
    public const float MaxSpeed = 92f;
    public const float CruiseAltitude = 13f;
    /// <summary>Maior ângulo em relação à frente, em radianos.</summary>
    public const float MaxTurn = 0.95f;
    private const float TurnRate = 1.5f;
    private const float FullBank = 0.95f;

    public float X { get; private set; }
    public float Y { get; private set; } = CruiseAltitude;
    public float S { get; private set; }
    public float Yaw { get; private set; }
    public float Roll { get; private set; }
    public float Pitch { get; private set; }
    public float Speed { get; private set; } = 52f;
    public float Propeller { get; private set; }

    public Aircraft(River river, float s)
    {
        X = river.Center(s);
        S = s;
        Yaw = river.Heading(s);
    }

    public Vec3 Position => new(X, Y, -S);
    /// <summary>0 na velocidade mínima, 1 na máxima.</summary>
    public float Pull => (Speed - MinSpeed) / (MaxSpeed - MinSpeed);

    /// <param name="course">Direção do rio: sem comando, o avião se alinha a ela aos poucos.</param>
    public void Update(Controls c, float course, float dt)
    {
        float targetSpeed = Scalar.Clamp(Speed + c.Throttle * 40f, MinSpeed, MaxSpeed);
        float oldSpeed = Speed;
        Speed = Scalar.Approach(Speed, targetSpeed, 0.9f, dt);
        Roll = Scalar.Approach(Roll, c.Steer * FullBank, 6f, dt);
        // Inclinar é virar. Contra a curva o avião responde mais rápido, para corrigir a tempo.
        bool correcting = c.Steer * Yaw < 0f;
        Yaw += Roll / FullBank * TurnRate * (correcting ? 1.6f : 1f) * dt;
        if (c.Steer == 0f) Yaw = Scalar.Approach(Yaw, course, 1.2f, dt);
        Yaw = Scalar.Clamp(Yaw, -MaxTurn, MaxTurn);
        Pitch = Scalar.Approach(Pitch, (Speed - oldSpeed) * -0.12f, 3f, dt);
        X += MathF.Sin(Yaw) * Speed * dt;
        S += MathF.Cos(Yaw) * Speed * dt;
        Y = CruiseAltitude + 0.35f * MathF.Sin(S * 0.021f);
        Propeller += 46f * dt;
        if (Propeller > 6.2831853f) Propeller -= 6.2831853f;
    }

    public void SteerTo(float yaw) => Yaw = yaw;

    public void Relocate(float x, float s, float yaw) => (X, S, Yaw) = (x, s, yaw);

    public Mat4 ModelMatrix()
    {
        float cp = MathF.Cos(Pitch);
        Vec3 forward = new(MathF.Sin(Yaw) * cp, MathF.Sin(Pitch), -MathF.Cos(Yaw) * cp);
        Vec3 flat = forward.Cross(Vec3.Up).Normalized();
        Vec3 lift = flat.Cross(forward);
        float cr = MathF.Cos(Roll);
        float sr = MathF.Sin(Roll);
        return Mat4.FromAxes(flat * cr - lift * sr, lift * cr + flat * sr, forward * -1f, Position);
    }
}

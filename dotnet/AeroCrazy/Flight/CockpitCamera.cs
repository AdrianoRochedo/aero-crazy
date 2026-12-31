using AeroCrazy.Numerics;

namespace AeroCrazy.Flight;

/// <summary>Câmera do piloto: presa ao avião, com a cabeça resistindo um pouco às manobras.</summary>
public static class CockpitCamera
{
    /// <summary>Olho do piloto em relação ao centro do avião.</summary>
    private static Vec3 Seat(bool jet) => jet ? new Vec3(0f, 0.98f, -4.3f) : new Vec3(0f, 0.92f, -1.9f);

    public static CameraView View(Aircraft a, bool jet, float aspect)
    {
        Vec3 seat = Seat(jet);
        Mat4 m = a.ModelMatrix();
        Vec3 offset = new Vec3(m[4], m[5], m[6]) * seat.Y + new Vec3(m[8], m[9], m[10]) * seat.Z;
        float yaw = a.Yaw + a.Roll * 0.05f;
        Vec3 forward = new Vec3(MathF.Sin(yaw), a.Pitch * 0.8f - 0.045f, -MathF.Cos(yaw)).Normalized();
        return new CameraView(a.Position + offset, forward, a.Roll * 0.86f, 0.60f + 0.08f * a.Pull, aspect);
    }
}

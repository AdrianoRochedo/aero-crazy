using AeroCrazy.Numerics;

namespace AeroCrazy.Flight;

/// <summary>Câmera externa, que segue o avião com suavidade.</summary>
public sealed class ChaseCamera(Aircraft start)
{
    private float x = start.X;
    private float yaw = start.Yaw;
    private float pull;

    public void Update(Aircraft a, float dt)
    {
        yaw = Scalar.Approach(yaw, a.Yaw * 0.72f, 2.2f, dt);
        x = Scalar.Approach(x, a.X - MathF.Sin(yaw) * 19f, 6.5f, dt);
        pull = Scalar.Approach(pull, a.Pull, 2f, dt);
    }

    public CameraView View(Aircraft a, float aspect)
    {
        Vec3 eye = new(x, a.Y + 5.6f, -(a.S - 17f - 4f * pull));
        Vec3 forward = new Vec3(MathF.Sin(yaw), -0.13f, -MathF.Cos(yaw)).Normalized();
        return new CameraView(eye, forward, a.Roll * 0.12f, 0.56f + 0.1f * pull, aspect);
    }
}

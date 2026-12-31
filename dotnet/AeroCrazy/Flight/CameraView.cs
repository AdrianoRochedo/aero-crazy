using AeroCrazy.Numerics;

namespace AeroCrazy.Flight;

/// <summary>Resultado de uma câmera, pronto para o renderizador.</summary>
public readonly struct CameraView
{
    private readonly float aspect;

    public Vec3 Eye { get; }
    public Vec3 Forward { get; }
    public Vec3 Right { get; }
    public Vec3 Up { get; }
    public float TanHalf { get; }
    public Mat4 ViewProjection { get; }

    public CameraView(Vec3 eye, Vec3 forward, float roll, float tanHalf, float aspect)
    {
        this.aspect = aspect;
        Vec3 flat = forward.Cross(Vec3.Up).Normalized();
        Vec3 lift = flat.Cross(forward);
        float cr = MathF.Cos(roll);
        float sr = MathF.Sin(roll);
        Eye = eye;
        Forward = forward;
        Right = flat * cr - lift * sr;
        Up = lift * cr + flat * sr;
        TanHalf = tanHalf;
        ViewProjection = Mat4.Perspective(tanHalf, aspect, 0.5f, 2400f) * Mat4.View(eye, Right, Up, forward);
    }

    /// <summary>Projeção só com a rotação, para desenhar a cabine sem perder precisão longe da origem.</summary>
    public Mat4 NearProjection() => Mat4.Perspective(TanHalf, aspect, 0.04f, 12f) * Mat4.View(default, Right, Up, Forward);
}

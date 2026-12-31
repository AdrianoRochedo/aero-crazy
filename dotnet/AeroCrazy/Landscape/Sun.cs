using AeroCrazy.Numerics;

namespace AeroCrazy.Landscape;

/// <summary>Luz do sol (ou da lua) compartilhada entre relevo e renderização.</summary>
public static class Sun
{
    public static Vec3 Direction(bool low) =>
        (low ? new Vec3(-0.40f, 0.17f, -0.90f) : new Vec3(-0.62f, 0.55f, -0.56f)).Normalized();
}

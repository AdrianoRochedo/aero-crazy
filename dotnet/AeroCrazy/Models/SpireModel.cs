using AeroCrazy.Numerics;
using AeroCrazy.Landscape;

namespace AeroCrazy.Models;

/// <summary>Agulha de rocha no meio do rio. Material 1 = recebe sol pleno.</summary>
public static class SpireModel
{
    public static MeshBuilder Build()
    {
        MeshBuilder b = new();
        Noise n = new(31);
        List<Ring> rings = [];
        for (int i = 0; i < 25; i++)
        {
            float t = i / 24f;
            float y = 34f * t;
            List<Vec3> points = [];
            for (int k = 0; k < 26; k++)
            {
                float a = 6.2831853f * k / 26f;
                float c = MathF.Cos(a);
                float d = MathF.Sin(a);
                float shape = 6.4f * (1f - t * 0.62f) * (1f - Scalar.Smooth(0.82f, 1.02f, t));
                float r = shape * (0.66f + 0.72f * n.Fbm(c * 1.5f + y * 0.07f + 20f, d * 1.5f + y * 0.16f + 20f, 3)) + 0.02f;
                points.Add(new Vec3(r * c + 1.6f * MathF.Sin(y * 0.13f), y, r * d));
            }
            rings.Add(new Ring(points));
        }
        b.Loft(rings, 1f);
        return b;
    }
}

using AeroCrazy.Numerics;
using AeroCrazy.Landscape;

namespace AeroCrazy.Models;

/// <summary>Árvore de copa redonda, para as avenidas.</summary>
public static class RoundTreeModel
{
    public static MeshBuilder Build()
    {
        MeshBuilder b = new();
        Noise n = new(12);
        Parts.Rod(b, new Vec3(0f, 0f, 0f), new Vec3(0f, 0.5f, 0f), 0.035f, 9f);
        List<Ring> rings = [];
        for (int i = 0; i < 9; i++)
        {
            float t = 3.1415927f * i / 8f;
            List<Vec3> points = [];
            for (int k = 0; k < 12; k++)
            {
                float a = 0.5235988f * k;
                float r = 0.33f * MathF.Sin(t) * (0.8f + 0.45f * n.Hash(k, i)) + 0.005f;
                points.Add(new Vec3(r * MathF.Cos(a), 0.66f - 0.32f * MathF.Cos(t), r * MathF.Sin(a)));
            }
            rings.Add(new Ring(points));
        }
        b.Loft(rings, 1f);
        return b;
    }
}

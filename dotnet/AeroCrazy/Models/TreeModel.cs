using AeroCrazy.Numerics;

namespace AeroCrazy.Models;

/// <summary>Conífera de baixa complexidade, usada em instâncias.</summary>
public static class TreeModel
{
    public static MeshBuilder Build()
    {
        MeshBuilder b = new();
        for (int tier = 0; tier < 4; tier++)
        {
            float f = tier;
            float low = 0.12f + 0.2f * f;
            float wide = 0.27f - 0.055f * f;
            List<Ring> rings = [];
            for (int k = 0; k < 2; k++)
            {
                Ring ring = new([]);
                for (int i = 0; i < 10; i++)
                {
                    float a = 0.6283185f * i + f;
                    float jag = i % 2 == 0 ? 1f : 0.62f;
                    float r = k == 0 ? wide * jag : 0.012f;
                    float y = k == 0 ? low - 0.05f * jag : low + 0.34f;
                    ring.Points.Add(new Vec3(r * MathF.Cos(a), y, r * MathF.Sin(a)));
                }
                rings.Add(ring);
            }
            b.Loft(rings, f);
        }
        return b;
    }
}

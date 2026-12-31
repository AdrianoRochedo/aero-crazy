using AeroCrazy.Numerics;

namespace AeroCrazy.Models;

/// <summary>Palmeira: tronco curvo e folhas arqueadas. Altura 1.</summary>
public static class PalmModel
{
    public static MeshBuilder Build()
    {
        MeshBuilder b = new();
        for (int i = 0; i < 4; i++)
        {
            float t = i / 4f;
            Vec3 from = new(0.10f * t * t, 0.8f * t, 0f);
            float u = t + 0.25f;
            Parts.Rod(b, from, new Vec3(0.10f * u * u, 0.8f * u, 0f), 0.022f - 0.008f * t, 9f);
        }
        for (int i = 0; i < 11; i++)
        {
            float a = 0.5711987f * i;
            float lift = i % 2 == 0 ? 0.17f : 0.07f;
            List<Ring> rings = [];
            for (int k = 0; k < 5; k++)
            {
                float t = k / 4f;
                float r = 0.40f * t;
                float y = 0.8f + lift * MathF.Sin(t * 2.4f) * 1.3f - 0.30f * t * t;
                float w = 0.055f * MathF.Sin(0.35f + t * 2.75f) + 0.004f;
                float ca = MathF.Cos(a);
                float sa = MathF.Sin(a);
                List<Vec3> points = [];
                points.Add(new Vec3(0.10f + ca * r - sa * w, y - w * 0.55f, sa * r + ca * w));
                points.Add(new Vec3(0.10f + ca * r, y + 0.008f, sa * r));
                points.Add(new Vec3(0.10f + ca * r + sa * w, y - w * 0.55f, sa * r - ca * w));
                points.Add(new Vec3(0.10f + ca * r, y, sa * r));
                rings.Add(new Ring(points));
            }
            b.Loft(rings, 1f);
        }
        return b;
    }
}

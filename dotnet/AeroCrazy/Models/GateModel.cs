using AeroCrazy.Numerics;

namespace AeroCrazy.Models;

/// <summary>Portal de luz de Porto Lume: dois pilares e um arco luminoso. Vão de -1 a 1 em x.</summary>
public static class GateModel
{
    public static MeshBuilder Build()
    {
        MeshBuilder b = new();
        for (int band = 0; band < 3; band++)
        {
            List<Ring> rings = [];
            float lift = band * 3.4f;
            float thick = band == 1 ? 0.5f : 1.1f;
            for (int i = 0; i < 41; i++)
            {
                float a = 3.1415927f * i / 40f;
                List<Vec3> points = [];
                for (int k = 0; k < 6; k++)
                {
                    float q = 1.0471976f * k;
                    float r = thick * MathF.Cos(q);
                    points.Add(new Vec3(MathF.Cos(a) * (1f + r / 50f), MathF.Sin(a) * (40f + lift + r) + 2f, thick * MathF.Sin(q)));
                }
                rings.Add(new Ring(points));
            }
            b.Loft(rings, (band == 1 ? Material.Glow : Material.Paint));
        }
        return b;
    }
}

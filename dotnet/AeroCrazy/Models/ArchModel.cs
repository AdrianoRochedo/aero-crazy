using AeroCrazy.Numerics;
using AeroCrazy.Landscape;

namespace AeroCrazy.Models;

/// <summary>Arco natural de pedra. O vão vai de -1 a 1 em x e é esticado pela largura do rio.</summary>
public static class ArchModel
{
    public static MeshBuilder Build()
    {
        MeshBuilder b = new();
        Noise n = new(57);
        List<Ring> rings = [];
        for (int i = 0; i < 49; i++)
        {
            float t = i / 48f;
            float a = 3.1415927f * (1f - t);
            Vec3 up = new(MathF.Cos(a), MathF.Sin(a), 0f);
            float thick = 7.5f + 5.5f * MathF.Abs(MathF.Cos(a));
            List<Vec3> points = [];
            for (int k = 0; k < 22; k++)
            {
                float q = 6.2831853f * k / 22f;
                float rough = 0.62f + 0.76f * n.Fbm(t * 14f + MathF.Cos(q) + 9f, MathF.Sin(q) * 1.3f + t * 5f + 9f, 4);
                float r = thick * rough;
                float reach = r * MathF.Cos(q);
                points.Add(new Vec3(up.X + up.X * reach / 46f, 44f * up.Y + up.Y * reach - 6f * (1f - up.Y), r * 1.15f * MathF.Sin(q)));
            }
            rings.Add(new Ring(points));
        }
        b.Loft(rings, 1f);
        return b;
    }
}

using AeroCrazy.Numerics;

namespace AeroCrazy.Models;

/// <summary>Sentinela: casco em lente com três rotores carenados e um olho luminoso.</summary>
public static class DroneModel
{
    public static MeshBuilder Build()
    {
        MeshBuilder b = new();
        float[] ys = [-0.7f, -0.5f, -0.1f, 0.25f, 0.6f, 0.72f];
        float[] rs = [0.05f, 0.75f, 1.3f, 1.2f, 0.5f, 0.05f];
        List<Ring> hull = [];
        for (int i = 0; i < 6; i++)
        {
            List<Vec3> points = [];
            for (int k = 0; k < 6; k++)
            {
                float a = 1.0471976f * k;
                points.Add(new Vec3(rs[i] * MathF.Cos(a), ys[i], rs[i] * MathF.Sin(a)));
            }
            hull.Add(new Ring(points));
        }
        b.LoftFaceted(hull, Material.Paint);
        Parts.Hoop(b, new Vec3(0f, 0.1f, 0f), 1.27f, 0.1f, true, Material.Glow);
        for (int i = 0; i < 3; i++)
        {
            float a = 2.0943951f * i + 0.5235988f;
            Vec3 hub = new(2.7f * MathF.Cos(a), 0.15f, 2.7f * MathF.Sin(a));
            Parts.Hoop(b, hub, 1.15f, 0.13f, true, Material.Trim);
            Parts.Rod(b, new Vec3(0f, 0.1f, 0f), hub, 0.14f, Material.Metal);
            for (int k = 0; k < 3; k++)
            {
                float t = 2.0943951f * k + a;
                Parts.Rod(b, hub, hub + new Vec3(1.05f * MathF.Cos(t), 0f, 1.05f * MathF.Sin(t)), 0.06f, Material.Metal);
            }
        }
        return b;
    }
}

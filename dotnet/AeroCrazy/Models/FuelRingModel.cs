using AeroCrazy.Numerics;

namespace AeroCrazy.Models;

/// <summary>Anel de combustível suspenso por um balão. O avião passa por dentro.</summary>
public static class FuelRingModel
{
    public static MeshBuilder Build()
    {
        MeshBuilder b = new();
        Parts.Hoop(b, new Vec3(0f, 0f, 0f), 7.6f, 0.34f, false, Material.Glow);
        Parts.Hoop(b, new Vec3(0f, 0f, 0f), 8.2f, 0.24f, false, Material.Metal);
        List<Ring> balloon = [];
        for (int i = 0; i < 15; i++)
        {
            float a = 3.1415927f * i / 14f;
            float r = 3f * MathF.Sin(a) + 0.02f;
            balloon.Add(Ring.Oval(0f, 13.4f, -5f * MathF.Cos(a), r, r, 20));
        }
        b.Loft(balloon, Material.Paint);
        for (int side = 0; side < 2; side++)
        {
            float k = side == 0 ? -1f : 1f;
            Parts.Rod(b, new Vec3(k * 4.6f, 6.8f, 0f), new Vec3(k * 1.6f, 11f, 0f), 0.07f, Material.Metal);
            Parts.Block(b, new Vec3(k * 8.4f, -1.5f, 0f), 1.5f, new Vec3(0.5f, 0f, 0.5f), new Vec3(0.5f, 0f, 0.5f), Material.Trim);
        }
        return b;
    }
}

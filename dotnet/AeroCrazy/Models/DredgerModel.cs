using AeroCrazy.Numerics;

namespace AeroCrazy.Models;

/// <summary>Draga: plataforma mineradora com torre alta e roda de caçambas.</summary>
public static class DredgerModel
{
    public static MeshBuilder Build()
    {
        MeshBuilder b = new();
        for (int side = 0; side < 2; side++)
        {
            float k = side == 0 ? -1f : 1f;
            Parts.Block(b, new Vec3(k * 3.6f, -1f, 0f), 1.6f, new Vec3(1.1f, 0f, 7.2f), new Vec3(1.5f, 0f, 8f), Material.Paint);
            Parts.Rod(b, new Vec3(k * 2.4f, 2f, 1.5f), new Vec3(k * 0.7f, 14.6f, 0.2f), 0.22f, Material.Metal);
            Parts.Rod(b, new Vec3(k * 2.4f, 2f, -2.5f), new Vec3(k * 0.7f, 14.6f, -0.8f), 0.22f, Material.Metal);
            Parts.Rod(b, new Vec3(k * 1.9f, 5.8f, 1.1f), new Vec3(-k * 1.4f, 9.4f, 0.7f), 0.13f, Material.Metal);
        }
        Parts.Block(b, new Vec3(0f, 1.4f, 0f), 2.1f, new Vec3(4.9f, 0f, 6.2f), new Vec3(4.9f, 0f, 6.2f), Material.Trim);
        Parts.Block(b, new Vec3(0f, 2f, 3.6f), 5.4f, new Vec3(2.6f, 0f, 2f), new Vec3(1.9f, 0f, 1.5f), Material.Paint);
        Parts.Block(b, new Vec3(0f, 5.4f, 3.6f), 6f, new Vec3(1.7f, 0f, 1.3f), new Vec3(1.7f, 0f, 1.3f), Material.Glow);
        Parts.Block(b, new Vec3(0f, 12f, -0.3f), 14.8f, new Vec3(1.3f, 0f, 1.3f), new Vec3(1.7f, 0f, 1.7f), Material.Paint);
        Parts.Block(b, new Vec3(0f, 14.8f, -0.3f), 15.3f, new Vec3(0.9f, 0f, 0.9f), new Vec3(0.4f, 0f, 0.4f), Material.Glow);
        Parts.Hoop(b, new Vec3(0f, 4.6f, -6.4f), 3.1f, 0.34f, false, Material.Trim);
        for (int i = 0; i < 8; i++)
        {
            float a = 0.7853982f * i;
            Vec3 rim = new(3.1f * MathF.Cos(a), 4.6f + 3.1f * MathF.Sin(a), -6.4f);
            Parts.Rod(b, new Vec3(0f, 4.6f, -6.4f), rim, 0.12f, Material.Metal);
            Parts.Block(b, rim + new Vec3(0f, -0.45f, 0f), rim.Y + 0.45f, new Vec3(0.45f, 0f, 0.7f), new Vec3(0.6f, 0f, 0.8f), Material.Metal);
        }
        return b;
    }
}

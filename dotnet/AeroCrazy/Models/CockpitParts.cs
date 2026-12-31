using AeroCrazy.Numerics;

namespace AeroCrazy.Models;

/// <summary>Cabines vistas por dentro. O olho do piloto é a origem; a frente é -z. Medidas em metros.</summary>
public static class CockpitParts
{
    /// <summary>Painel com aba: um perfil lateral estendido em x, com queda suave nas pontas.</summary>
    public static void Dashboard(MeshBuilder b, float half, float droop, float lip)
    {
        float[] ys = [-0.172f, -0.158f, -0.21f, -0.62f, -0.62f, -0.20f];
        float[] zs = [-0.52f, -0.60f, -1.2f, -1.2f, -0.64f, -0.625f];
        List<Ring> rings = [];
        for (int i = 0; i < 13; i++)
        {
            float u = i / 6f - 1f;
            List<Vec3> points = [];
            for (int k = 0; k < 6; k++)
            {
                float raise = k < 2 ? lip * (1f - Scalar.Smooth(0.12f, 0.34f, MathF.Abs(u))) : 0f;
                points.Add(new Vec3(u * half, ys[k] - droop * u * u + raise, zs[k]));
            }
            rings.Add(new Ring(points));
        }
        b.LoftFaceted(rings, Material.Metal);
    }

    /// <summary>Arco da capota, de um lado ao outro.</summary>
    public static void Bow(MeshBuilder b, float half, float top, float z0, float z1, float radius, float material)
    {
        Vec3 last = new(half, -0.42f, z0);
        for (int i = 1; i < 25; i++)
        {
            float a = 3.1415927f * i / 24f;
            float rise = MathF.Sin(a);
            Vec3 next = new(half * MathF.Cos(a), -0.42f + (top + 0.42f) * rise, Scalar.Mix(z0, z1, rise));
            Parts.Rod(b, last, next, radius, material);
            last = next;
        }
    }

    /// <summary>Lateral da cabine, abaixo da linha do vidro.</summary>
    public static void Sill(MeshBuilder b, float k, float x, float y)
    {
        Parts.Block(b, new Vec3(k * (x + 0.09f), -0.8f, -0.35f), y, new Vec3(0.10f, 0f, 0.85f), new Vec3(0.07f, 0f, 0.85f), Material.Paint);
        Parts.Rod(b, new Vec3(k * x, y, -1.15f), new Vec3(k * x, y, 0.5f), 0.018f, Material.Metal);
    }

    /// <summary>Bico do avião à frente do para-brisa.</summary>
    public static void Nose(MeshBuilder b, float wide, float tall, float length, float y)
    {
        List<Ring> rings = [];
        for (int i = 0; i < 9; i++)
        {
            float t = i / 8f;
            float r = MathF.Sqrt(1f - t * t * 0.998f);
            rings.Add(Ring.Oval(0f, y - 0.10f * t, -1f - length * t, wide * r, tall * r, 28));
        }
        b.Loft(rings, Material.Paint);
    }
}

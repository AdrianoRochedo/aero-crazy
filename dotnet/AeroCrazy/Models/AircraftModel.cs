using AeroCrazy.Numerics;

namespace AeroCrazy.Models;

/// <summary>Modelo original: avião de dupla cauda com hélice traseira. Nariz em -z.</summary>
public static class AircraftModel
{
    private static void Pod(MeshBuilder b)
    {
        float[] zs = [-4.6f, -4.5f, -4.1f, -3.4f, -2.4f, -1.2f, 0.2f, 1.4f, 2.2f, 2.7f, 2.8f];
        float[] rs = [0.02f, 0.17f, 0.4f, 0.62f, 0.8f, 0.9f, 0.9f, 0.78f, 0.6f, 0.38f, 0.02f];
        List<Ring> rings = [];
        for (int i = 0; i < 11; i++) rings.Add(Ring.Oval(0f, 0f, zs[i], rs[i], rs[i] * 1.06f, 28));
        b.Loft(rings, Material.Paint);
        float[] cz = [-3.3f, -3f, -2.4f, -1.7f, -0.9f, -0.1f, 0.6f, 0.9f];
        float[] cr = [0.02f, 0.24f, 0.45f, 0.56f, 0.58f, 0.5f, 0.26f, 0.02f];
        List<Ring> glass = [];
        for (int i = 0; i < 8; i++) glass.Add(Ring.Oval(0f, 0.56f, cz[i], cr[i], cr[i] * 1.12f, 24));
        b.Loft(glass, Material.Glass);
    }

    private static void Wings(MeshBuilder b)
    {
        float[] xs = [-7.4f, -7.2f, -5.6f, -2.3f, 0f, 2.3f, 5.6f, 7.2f, 7.4f];
        float[] ch = [0.35f, 0.95f, 1.4f, 2f, 2.2f, 2f, 1.4f, 0.95f, 0.35f];
        List<Ring> main = [];
        for (int i = 0; i < 9; i++)
        {
            float lift = 0.28f + MathF.Abs(xs[i]) * 0.055f;
            main.Add(Ring.Airfoil(new Vec3(xs[i], lift, -0.3f + MathF.Abs(xs[i]) * 0.07f), ch[i], ch[i] * 0.13f, false));
        }
        b.Loft(main, Material.Paint);
        for (int side = 0; side < 2; side++)
        {
            float k = side == 0 ? -1f : 1f;
            List<Ring> tip = [];
            tip.Add(Ring.Airfoil(new Vec3(k * 5.7f, 0.6f, 0.1f), 1.44f, 0.2f, false));
            tip.Add(Ring.Airfoil(new Vec3(k * 6.6f, 0.65f, 0.16f), 1.2f, 0.17f, false));
            b.Loft(tip, Material.Trim);
        }
    }

    private static void Booms(MeshBuilder b)
    {
        for (int side = 0; side < 2; side++)
        {
            float x = side == 0 ? -2.3f : 2.3f;
            float[] zs = [-2.1f, -2f, -1.5f, -0.4f, 1.4f, 4.2f, 6.6f, 6.8f];
            float[] rs = [0.02f, 0.14f, 0.28f, 0.34f, 0.27f, 0.18f, 0.13f, 0.02f];
            List<Ring> boom = [];
            for (int i = 0; i < 8; i++) boom.Add(Ring.Oval(x, 0.36f, zs[i], rs[i], rs[i], 16));
            b.Loft(boom, Material.Paint);
            List<Ring> fin = [];
            fin.Add(Ring.Airfoil(new Vec3(x, 0f, 5.9f), 1.3f, 0.1f, true));
            fin.Add(Ring.Airfoil(new Vec3(x, 0.9f, 6f), 1.4f, 0.12f, true));
            fin.Add(Ring.Airfoil(new Vec3(x, 2.1f, 6.4f), 0.9f, 0.08f, true));
            fin.Add(Ring.Airfoil(new Vec3(x, 2.25f, 6.6f), 0.3f, 0.02f, true));
            b.Loft(fin, Material.Trim);
        }
        List<Ring> tail = [];
        for (int i = 0; i < 5; i++) tail.Add(Ring.Airfoil(new Vec3(-2.3f + 1.15f * i, 1.7f, 6.3f), 0.95f, 0.1f, false));
        b.Loft(tail, Material.Paint);
    }

    public static MeshBuilder Body()
    {
        MeshBuilder b = new();
        Pod(b);
        Wings(b);
        Booms(b);
        return b;
    }

    /// <summary>Hélice, centrada no próprio eixo para poder girar.</summary>
    public static MeshBuilder Propeller()
    {
        MeshBuilder b = new();
        for (int blade = 0; blade < 3; blade++)
        {
            float a = 2.0943951f * blade;
            float ca = MathF.Cos(a);
            float sa = MathF.Sin(a);
            List<Ring> rings = [];
            for (int k = 0; k < 5; k++)
            {
                float r = 0.1f + 0.36f * k;
                float w = k == 4 ? 0.05f : 0.15f;
                Ring ring = Ring.Oval(0f, 0f, 0f, w, 0.035f, 8);
                float twist = 0.9f - 0.12f * k;
                for (int n = 0; n < ring.Points.Count; n++)
                {
                    Vec3 p = ring.Points[n];
                    float side = p.X * MathF.Cos(twist) - p.Y * MathF.Sin(twist);
                    float deep = p.X * MathF.Sin(twist) + p.Y * MathF.Cos(twist);
                    ring.Points[n] = new Vec3(ca * r - sa * side, sa * r + ca * side, deep);
                }
                rings.Add(ring);
            }
            b.Loft(rings, Material.Metal);
        }
        return b;
    }
}

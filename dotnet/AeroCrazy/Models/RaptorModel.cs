using AeroCrazy.Numerics;

namespace AeroCrazy.Models;

/// <summary>F-22: caça a jato de asas em diamante e caudas inclinadas. Nariz em -z. Medidas em metros reais; `body` reduz para a escala do jogo.</summary>
public static class RaptorModel
{
    /// <summary>Seção com quinas laterais. `w` meia largura, `top`/`low` alturas, `flat` largura do topo.</summary>
    private static Ring Section(float z, float w, float chine, float top, float low, float flat)
    {
        List<Vec3> points = [];
        float t = w * flat;
        points.Add(new Vec3(w, chine, z));
        points.Add(new Vec3(Scalar.Mix(w, t, 0.5f), Scalar.Mix(chine, top, 0.62f), z));
        points.Add(new Vec3(t, top, z));
        points.Add(new Vec3(-t, top, z));
        points.Add(new Vec3(-Scalar.Mix(w, t, 0.5f), Scalar.Mix(chine, top, 0.62f), z));
        points.Add(new Vec3(-w, chine, z));
        points.Add(new Vec3(-w * 0.72f, low, z));
        points.Add(new Vec3(w * 0.72f, low, z));
        return new Ring(points);
    }

    private static void Fuselage(MeshBuilder b)
    {
        float[] z = [-9.4f, -8.9f, -7.8f, -6.4f, -5f, -3.4f, -1f, 2f, 5f, 6.9f];
        float[] w = [0.02f, 0.2f, 0.52f, 0.8f, 0.98f, 1.15f, 1.6f, 1.8f, 1.7f, 1.5f];
        float[] c = [-0.12f, -0.12f, -0.08f, -0.02f, 0.05f, 0.1f, 0.14f, 0.14f, 0.12f, 0.1f];
        float[] t = [-0.1f, 0.05f, 0.3f, 0.56f, 0.78f, 0.95f, 0.98f, 0.88f, 0.66f, 0.45f];
        float[] l = [-0.14f, -0.27f, -0.5f, -0.68f, -0.8f, -0.86f, -0.88f, -0.84f, -0.62f, -0.36f];
        List<Ring> rings = [];
        for (int i = 0; i < 10; i++) rings.Add(Section(z[i], w[i], c[i], t[i], l[i], 0.36f));
        b.LoftFaceted(rings, Material.Paint);
        b.Cap(rings[9], new Vec3(0f, 0f, 1f), Material.Metal);
    }

    private static void Canopy(MeshBuilder b)
    {
        float[] z = [-7.3f, -7f, -6.4f, -5.6f, -4.8f, -4f, -3.2f, -2.5f, -2.2f];
        float[] r = [0.02f, 0.22f, 0.42f, 0.52f, 0.54f, 0.5f, 0.4f, 0.2f, 0.02f];
        float[] y = [0.36f, 0.4f, 0.52f, 0.68f, 0.78f, 0.86f, 0.9f, 0.92f, 0.92f];
        List<Ring> rings = [];
        for (int i = 0; i < 9; i++) rings.Add(Ring.Oval(0f, y[i], z[i], r[i], r[i] * 1.15f, 24));
        b.Loft(rings, Material.Glass);
    }

    /// <summary>Entradas de ar em losango, ao lado da cabine, e bocais retangulares.</summary>
    private static void Engines(MeshBuilder b, float k)
    {
        List<Ring> duct = [];
        for (int i = 0; i < 4; i++)
        {
            float[] z = [-4.6f, -2.6f, 1.5f, 5.6f];
            float[] outer = [2f, 2.12f, 2.2f, 1.95f];
            float[] top = [0.42f, 0.56f, 0.52f, 0.4f];
            float[] low = [-0.8f, -0.86f, -0.82f, -0.5f];
            float rake = i == 0 ? 0.7f : 0f;
            List<Vec3> points = [];
            points.Add(new Vec3(k * 0.95f, top[i], z[i] - rake));
            points.Add(new Vec3(k * (outer[i] - 0.1f), top[i], z[i]));
            points.Add(new Vec3(k * outer[i], 0.1f, z[i]));
            points.Add(new Vec3(k * (outer[i] - 0.45f), low[i], z[i] + rake * 0.6f));
            points.Add(new Vec3(k * 0.95f, low[i], z[i]));
            duct.Add(new Ring(points));
        }
        b.LoftFaceted(duct, Material.Paint);
        b.Cap(duct[0], new Vec3(0f, 0f, -1f), Material.Metal);
        List<Ring> nozzle = [];
        for (int i = 0; i < 3; i++)
        {
            float[] z = [6f, 7.2f, 8f];
            float[] h = [0.44f, 0.36f, 0.2f];
            List<Vec3> points = [];
            points.Add(new Vec3(k * 0.64f + 0.56f, h[i], z[i]));
            points.Add(new Vec3(k * 0.64f - 0.56f, h[i], z[i]));
            points.Add(new Vec3(k * 0.64f - 0.56f, -h[i], z[i]));
            points.Add(new Vec3(k * 0.64f + 0.56f, -h[i], z[i]));
            nozzle.Add(new Ring(points));
        }
        b.LoftFaceted(nozzle, Material.Metal);
        b.Cap(nozzle[2], new Vec3(0f, 0f, 1f), Material.Metal);
        List<Ring> flame = [];
        flame.Add(Ring.Oval(k * 0.64f, 0f, 8.01f, 0.4f, 0.1f, 16));
        flame.Add(Ring.Oval(k * 0.64f, 0f, 9.3f, 0.02f, 0.01f, 16));
        b.Loft(flame, Material.Exhaust);
    }

    /// <summary>Superfície definida pelo bordo de ataque e pela corda em cada estação.</summary>
    private static void Panel(MeshBuilder b, float k, float[] x, float[] lead, float[] chord, float y, float droop)
    {
        List<Ring> rings = [];
        for (int i = 0; i < 3; i++)
        {
            Vec3 at = new(k * x[i], y - droop * (x[i] - x[0]), lead[i] + 0.3f * chord[i]);
            rings.Add(Ring.Airfoil(at, chord[i], 0.05f * chord[i], false));
        }
        b.Loft(rings, Material.Paint);
    }

    private static void Surfaces(MeshBuilder b, float k)
    {
        Panel(b, k, [1.3f, 6.5f, 6.78f], [-2.5f, 2.3f, 2.9f], [8.2f, 1.95f, 1f], 0.14f, 0.05f);
        Panel(b, k, [1.7f, 4.3f, 4.45f], [5.7f, 8f, 8.4f], [3.5f, 1.3f, 0.6f], 0.05f, 0f);
        float lean = 0.48f;
        List<Ring> fin = [];
        for (int i = 0; i < 3; i++)
        {
            float[] up = [0f, 2.75f, 2.9f];
            float[] lead = [2.9f, 4.2f, 4.6f];
            float[] chord = [3.9f, 1.75f, 1.1f];
            Vec3 at = new(k * (1.75f + up[i] * MathF.Sin(lean)), 0.3f + up[i] * MathF.Cos(lean), lead[i] + 0.3f * chord[i]);
            fin.Add(Ring.Canted(at, chord[i], 0.05f * chord[i], k * lean));
        }
        b.Loft(fin, Material.Trim);
    }

    public static MeshBuilder Body()
    {
        MeshBuilder b = new();
        Fuselage(b);
        Canopy(b);
        for (int side = 0; side < 2; side++)
        {
            float k = side == 0 ? -1f : 1f;
            Engines(b, k);
            Surfaces(b, k);
        }
        b.Resize(0.8f);
        return b;
    }
}

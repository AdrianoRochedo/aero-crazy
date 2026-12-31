using AeroCrazy.Numerics;

namespace AeroCrazy.Models;

/// <summary>Mísseis do F-22 nas proporções públicas, com o corpo um pouco mais grosso para serem vistos. Nariz em -z.</summary>
public static class MissileModel
{
    /// <summary>Quatro aletas em X: `z` do bordo de ataque, corda na raiz e na ponta, e alcance a partir do eixo.</summary>
    private static void Fins(MeshBuilder b, float z, float root, float tip, float sweep, float reach)
    {
        for (int i = 0; i < 4; i++)
        {
            float a = 0.7853982f + 1.5707963f * i;
            float c = MathF.Cos(a);
            float s = MathF.Sin(a);
            List<Ring> rings = [];
            for (int end = 0; end < 2; end++)
            {
                float r = end == 0 ? 0.05f : reach;
                float lead = end == 0 ? z : z + sweep;
                float chord = end == 0 ? root : tip;
                List<Vec3> points = [];
                points.Add(new Vec3(c * r, s * r, lead));
                points.Add(new Vec3(c * r - s * 0.012f, s * r + c * 0.012f, lead + chord * 0.5f));
                points.Add(new Vec3(c * r, s * r, lead + chord));
                points.Add(new Vec3(c * r + s * 0.012f, s * r - c * 0.012f, lead + chord * 0.5f));
                rings.Add(new Ring(points));
            }
            b.LoftFaceted(rings, Material.Metal);
            b.Cap(rings[1], new Vec3(c, s, 0f), Material.Metal);
        }
    }

    private static void Tube(MeshBuilder b, float half, float radius, float nose)
    {
        List<Ring> rings = [];
        for (int i = 0; i < 6; i++)
        {
            float t = i / 5f;
            float r = radius * MathF.Sqrt(1f - (1f - t) * (1f - t) * 0.995f);
            rings.Add(Ring.Oval(0f, 0f, -half + nose * t, r, r, 14));
        }
        rings.Add(Ring.Oval(0f, 0f, half, radius, radius, 14));
        b.Loft(rings, Material.Paint);
        b.Cap(rings[6], new Vec3(0f, 0f, 1f), Material.Metal);
        List<Ring> band = [];
        band.Add(Ring.Oval(0f, 0f, -half * 0.42f, radius * 1.02f, radius * 1.02f, 14));
        band.Add(Ring.Oval(0f, 0f, -half * 0.38f, radius * 1.02f, radius * 1.02f, 14));
        b.Loft(band, Material.Trim);
    }

    /// <summary>AIM-120: 3,66 m, asas no meio e aletas de controle na cauda.</summary>
    public static MeshBuilder Radar()
    {
        MeshBuilder b = new();
        Tube(b, 1.83f, 0.12f, 0.62f);
        Fins(b, -0.05f, 0.55f, 0.12f, 0.40f, 0.30f);
        Fins(b, 1.32f, 0.42f, 0.20f, 0.20f, 0.32f);
        return b;
    }

    /// <summary>AIM-9: 2,87 m, mais fino, com aletas pequenas.</summary>
    public static MeshBuilder Heat()
    {
        MeshBuilder b = new();
        Tube(b, 1.44f, 0.09f, 0.24f);
        Fins(b, -0.78f, 0.26f, 0.10f, 0.12f, 0.17f);
        Fins(b, 1.02f, 0.36f, 0.22f, 0.14f, 0.25f);
        return b;
    }
}

using AeroCrazy.Numerics;

namespace AeroCrazy.Models;

/// <summary>Peças comuns às máquinas do cânion.</summary>
public static class Parts
{
    /// <summary>Aro fechado no plano xy (vertical) ou xz (deitado).</summary>
    public static void Hoop(MeshBuilder b, Vec3 at, float radius, float thick, bool flat, float material)
    {
        List<Ring> rings = [];
        for (int i = 0; i < 33; i++)
        {
            float a = 6.2831853f * i / 32f;
            List<Vec3> points = [];
            for (int k = 0; k < 8; k++)
            {
                float t = 6.2831853f * k / 8f;
                float r = radius + thick * MathF.Cos(t);
                float side = thick * MathF.Sin(t);
                float u = r * MathF.Cos(a);
                float v = r * MathF.Sin(a);
                points.Add(flat ? at + new Vec3(u, side * 1.8f, v) : at + new Vec3(u, v, side));
            }
            rings.Add(new Ring(points));
        }
        b.Loft(rings, material);
    }

    /// <summary>Bloco afunilado: base em `y0`, topo em `y1`.</summary>
    public static void Block(MeshBuilder b, Vec3 at, float y1, Vec3 half0, Vec3 half1, float material)
    {
        List<Ring> rings = [];
        rings.Add(Slab(at, half0));
        rings.Add(Slab(new Vec3(at.X, y1, at.Z), half1));
        b.LoftFaceted(rings, material);
        b.Cap(rings[1], new Vec3(0f, 1f, 0f), material);
    }

    private static Ring Slab(Vec3 at, Vec3 half)
    {
        List<Vec3> points = [];
        points.Add(at + new Vec3(half.X, 0f, half.Z));
        points.Add(at + new Vec3(-half.X, 0f, half.Z));
        points.Add(at + new Vec3(-half.X, 0f, -half.Z));
        points.Add(at + new Vec3(half.X, 0f, -half.Z));
        return new Ring(points);
    }

    /// <summary>Haste entre dois pontos.</summary>
    public static void Rod(MeshBuilder b, Vec3 from, Vec3 to, float radius, float material)
    {
        Vec3 dir = (to - from).Normalized();
        Vec3 pick = MathF.Abs(dir.Y) > 0.8f ? new Vec3(1f, 0f, 0f) : new Vec3(0f, 1f, 0f);
        Vec3 u = dir.Cross(pick).Normalized();
        Vec3 v = dir.Cross(u);
        List<Ring> rings = [];
        for (int end = 0; end < 2; end++)
        {
            List<Vec3> points = [];
            for (int k = 0; k < 6; k++)
            {
                float t = 1.0471976f * k;
                Vec3 c = end == 0 ? from : to;
                points.Add(c + u * (radius * MathF.Cos(t)) + v * (radius * MathF.Sin(t)));
            }
            rings.Add(new Ring(points));
        }
        b.Loft(rings, material);
    }
}

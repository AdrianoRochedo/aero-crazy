using AeroCrazy.Numerics;

namespace AeroCrazy.Models;

/// <summary>Um anel de pontos: seção transversal de uma peça.</summary>
public sealed class Ring(List<Vec3> points)
{
    public List<Vec3> Points => points;

    /// <summary>Seção de fuselagem no plano xy, na posição z.</summary>
    public static Ring Oval(float cx, float cy, float z, float rx, float ry, int sides)
    {
        List<Vec3> points = new(sides);
        for (int i = 0; i < sides; i++)
        {
            float a = 6.2831853f * i / sides;
            points.Add(new Vec3(cx + rx * MathF.Cos(a), cy + ry * MathF.Sin(a), z));
        }
        return new Ring(points);
    }

    /// <summary>Perfil aerodinâmico, com a envergadura em x ou, se vertical, em y.</summary>
    public static Ring Airfoil(Vec3 at, float chord, float thick, bool vertical)
    {
        List<Vec3> points = new(20);
        for (int i = 0; i < 20; i++)
        {
            float a = 6.2831853f * i / 20f;
            float c = 0.5f - 0.5f * MathF.Cos(a);
            float body = MathF.Sqrt(c) * (1f - c) * 1.9f + 0.03f;
            float h = thick * body * (i <= 10 ? 1f : -0.6f);
            float z = at.Z + (c - 0.3f) * chord;
            points.Add(vertical ? new Vec3(at.X + h, at.Y, z) : new Vec3(at.X, at.Y + h, z));
        }
        return new Ring(points);
    }

    /// <summary>Perfil inclinado: `lean` é o ângulo da superfície a partir da vertical.</summary>
    public static Ring Canted(Vec3 at, float chord, float thick, float lean)
    {
        Ring flat = Airfoil(new Vec3(0f, 0f, at.Z), chord, thick, true);
        return new Ring(flat.Points.ConvertAll(p => new Vec3(at.X + p.X * MathF.Cos(lean), at.Y - p.X * MathF.Sin(lean), p.Z)));
    }

    public Vec3 Center()
    {
        Vec3 sum = default;
        foreach (Vec3 p in points) sum += p;
        return sum * (1f / points.Count);
    }
}

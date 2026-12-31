using System.Runtime.InteropServices;
using AeroCrazy.Numerics;

namespace AeroCrazy.Models;

/// <summary>Monta malhas unindo anéis. Vértice: posição, normal, material, livre.</summary>
public sealed class MeshBuilder
{
    private const int VertexFloats = 8;
    private readonly List<float> data = [];

    private void Vertex(Vec3 p, Vec3 n, float material) => data.AddRange([p.X, p.Y, p.Z, n.X, n.Y, n.Z, material, 0f]);

    /// <summary>União suave entre os anéis.</summary>
    public void Loft(List<Ring> rings, float material) => Join(rings, material, SmoothNormal, true);

    /// <summary>União facetada: arestas vivas em volta da seção, suave no comprimento.</summary>
    public void LoftFaceted(List<Ring> rings, float material) => Join(rings, material, FacetNormal, false);

    private void Join(List<Ring> rings, float material, Func<List<Ring>, int, int, Vec3> normal, bool perVertex)
    {
        int sides = rings[0].Points.Count;
        for (int r = 0; r < rings.Count - 1; r++)
            for (int i = 0; i < sides; i++)
            {
                int j = (i + 1) % sides;
                Vec3 p00 = rings[r].Points[i], p01 = rings[r].Points[j];
                Vec3 p10 = rings[r + 1].Points[i], p11 = rings[r + 1].Points[j];
                Vec3 n00 = normal(rings, r, i), n10 = normal(rings, r + 1, i);
                Vec3 n01 = perVertex ? normal(rings, r, j) : n00;
                Vec3 n11 = perVertex ? normal(rings, r + 1, j) : n10;
                Vertex(p00, n00, material);
                Vertex(p10, n10, material);
                Vertex(p11, n11, material);
                Vertex(p00, n00, material);
                Vertex(p11, n11, material);
                Vertex(p01, n01, material);
            }
    }

    private static Vec3 SmoothNormal(List<Ring> rings, int r, int i)
    {
        List<Vec3> points = rings[r].Points;
        int n = points.Count;
        Vec3 along = rings[Math.Min(r + 1, rings.Count - 1)].Points[i] - rings[Math.Max(r - 1, 0)].Points[i];
        Vec3 around = points[(i + 1) % n] - points[(i + n - 1) % n];
        return Outward(around.Cross(along).Normalized(), points[i] - rings[r].Center());
    }

    private static Vec3 FacetNormal(List<Ring> rings, int r, int i)
    {
        List<Vec3> points = rings[r].Points;
        int j = (i + 1) % points.Count;
        List<Vec3> before = rings[Math.Max(r - 1, 0)].Points, after = rings[Math.Min(r + 1, rings.Count - 1)].Points;
        Vec3 along = after[i] + after[j] - (before[i] + before[j]);
        Vec3 edge = points[j] - points[i];
        return Outward(edge.Cross(along).Normalized(), (points[i] + points[j]) * 0.5f - rings[r].Center());
    }

    /// <summary>Garante que a normal aponte para fora do centro do anel.</summary>
    private static Vec3 Outward(Vec3 normal, Vec3 direction) => normal.Dot(direction) < 0f ? normal * -1f : normal;

    /// <summary>Fecha uma abertura com um leque plano voltado para `facing`.</summary>
    public void Cap(Ring ring, Vec3 facing, float material)
    {
        Vec3 middle = ring.Center();
        for (int i = 0; i < ring.Points.Count; i++)
        {
            Vertex(middle, facing, material);
            Vertex(ring.Points[i], facing, material);
            Vertex(ring.Points[(i + 1) % ring.Points.Count], facing, material);
        }
    }

    public void Resize(float k)
    {
        for (int v = 0; v < data.Count; v += VertexFloats)
            for (int axis = 0; axis < 3; axis++) data[v + axis] *= k;
    }

    /// <summary>Copia para a memória do navegador e devolve o número de vértices.</summary>
    public int CopyTo(Span<float> target)
    {
        if (data.Count > target.Length) return 0;
        CollectionsMarshal.AsSpan(data).CopyTo(target);
        return data.Count / VertexFloats;
    }
}

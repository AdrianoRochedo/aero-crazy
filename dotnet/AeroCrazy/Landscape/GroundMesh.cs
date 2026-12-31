using AeroCrazy.Numerics;

namespace AeroCrazy.Landscape;

/// <summary>Malha do chão. Cada vértice: posição, normal, luz do sol e abertura para o céu.</summary>
public sealed class GroundMesh(Terrain terrain)
{
    private const int Columns = 150;
    private const int Rows = 72;
    private const int VertexFloats = 8;

    /// <summary>Gera as linhas [from, to) de um trecho, para dividir o trabalho entre quadros.</summary>
    public void BuildRows(int chunk, int from, int to, Span<float> target)
    {
        for (int row = from; row < to; row++)
        {
            float s = (chunk + row / (float)Rows) * Terrain.ChunkLength;
            for (int column = 0; column <= Columns; column++)
            {
                float x = ColumnX(column, s);
                float y = terrain.Height(x, s);
                Span<float> vertex = target.Slice((row * (Columns + 1) + column) * VertexFloats, VertexFloats);
                vertex[0] = x;
                vertex[1] = y;
                vertex[2] = -s;
                terrain.Normal(x, s).CopyTo(vertex[3..]);
                vertex[6] = terrain.Sunlight(x, y, s);
                vertex[7] = terrain.Openness(x, y, s);
            }
        }
    }

    /// <summary>Mais vértices perto do rio, menos no planalto.</summary>
    private float ColumnX(int column, float s)
    {
        float u = 2f * column / Columns - 1f;
        float even = terrain.Relief.Spread;
        return terrain.River.Center(s) + 300f * u * (even + (1f - even) * u * u);
    }
}

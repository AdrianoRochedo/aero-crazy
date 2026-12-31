namespace AeroCrazy.Landscape;

/// <summary>Superfície do rio. Cada vértice: x, z, profundidade, luz do sol.</summary>
public sealed class WaterMesh(Terrain terrain)
{
    private const int Columns = 90;
    private const int Rows = 48;

    public void Build(int chunk, Span<float> target)
    {
        float sea = terrain.Relief.Sea;
        for (int row = 0; row <= Rows; row++)
        {
            float s = (chunk + row / (float)Rows) * Terrain.ChunkLength;
            for (int column = 0; column <= Columns; column++)
            {
                float u = 2f * column / Columns - 1f;
                float span = sea > 0f ? sea * (0.4f + 0.6f * u * u) : terrain.River.HalfWidth(s) + 6f;
                float x = terrain.River.Center(s) + u * span;
                Span<float> vertex = target.Slice((row * (Columns + 1) + column) * 4, 4);
                vertex[0] = x;
                vertex[1] = -s;
                vertex[2] = -terrain.Height(x, s);
                vertex[3] = terrain.Sunlight(x, 0f, s);
            }
        }
    }
}

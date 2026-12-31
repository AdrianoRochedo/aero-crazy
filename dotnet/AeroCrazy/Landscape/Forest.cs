namespace AeroCrazy.Landscape;

/// <summary>Espalha árvores em áreas planas. Cada uma: x, y, z, escala, giro, luz.</summary>
public sealed class Forest(Terrain terrain)
{
    private const int Attempts = 900;
    private const int TreeFloats = 6;

    public int Scatter(int chunk, Span<float> target)
    {
        int count = 0;
        for (int i = 0; i < Attempts && (count + 1) * TreeFloats <= target.Length; i++)
        {
            float s = (chunk + terrain.Noise.Hash(i, chunk * 3 + 1)) * Terrain.ChunkLength;
            float side = terrain.Noise.Hash(i, chunk * 3 + 2) * 2f - 1f;
            float x = terrain.River.Center(s) + side * 190f;
            float y = terrain.Height(x, s);
            if (!Grows(x, y, s)) continue;
            float r = terrain.Noise.Hash(i + 7777, chunk * 3);
            Span<float> tree = target.Slice(count++ * TreeFloats, TreeFloats);
            tree[0] = x;
            tree[1] = y - 0.3f;
            tree[2] = -s;
            tree[3] = 3.2f + 4.6f * r * r;
            tree[4] = r * 40f;
            tree[5] = terrain.Sunlight(x, y + 2f, s);
        }
        return count;
    }

    private bool Grows(float x, float y, float s)
    {
        Relief relief = terrain.Relief;
        return relief.AllowsTrees(terrain.River.Shore(x, s)) && y > relief.TreeFloor && y < relief.TreeCeiling
            && terrain.Normal(x, s).Y > 0.84f && terrain.Noise.Fbm(x * 0.03f, s * 0.03f + 50f, 2) > 1f - relief.TreeDensity;
    }
}

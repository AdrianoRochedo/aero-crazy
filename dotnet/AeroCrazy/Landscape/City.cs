using AeroCrazy.Numerics;

namespace AeroCrazy.Landscape;

/// <summary>Traçado urbano: quarteirões que acompanham o canal dos dois lados.</summary>
public sealed class City(River river, Noise noise)
{
    private const float Block = 36f;
    private const int Lanes = 4;

    public Building BuildingAt(int block, int lane, bool right)
    {
        float s = (block + 0.5f) * Block;
        int id = lane * 2 + (right ? 1 : 0);
        float a = noise.Hash(block * 7 + 3, id + 300);
        float b = noise.Hash(block * 7 + 4, id + 300);
        float h = noise.Hash(block * 7 + 5, id + 300);
        float away = river.HalfWidth(s) + 28f + lane * 34f;
        float grand = noise.Fbm(s * 0.006f + 30f, id * 3.1f, 2);
        float rows = lane;
        float height = 13f + 20f * h + rows * 11f + Scalar.Smooth(0.42f, 0.75f, grand) * (36f + 74f * h * h) * (0.45f + 0.3f * rows);
        return new Building(river.Center(s) + (right ? away : -away), s, 9f + 4.5f * a, 10f + 5f * b, height, a, b);
    }

    /// <summary>Altura do telhado sobre um ponto, ou 0 se não houver prédio.</summary>
    public float Roof(float x, float s)
    {
        int block = (int)MathF.Floor(s / Block);
        bool right = x > river.Center(s);
        for (int lane = 0; lane < Lanes; lane++)
        {
            Building b = BuildingAt(block, lane, right);
            if (b.Covers(x, s)) return b.Height + 4f;
        }
        return 0f;
    }

    /// <summary>Grava os prédios de um trecho e devolve quantos são.</summary>
    public int WriteChunk(int chunk, Span<float> target)
    {
        float from = chunk * Terrain.ChunkLength;
        int first = (int)MathF.Floor(from / Block);
        int count = 0;
        for (int step = 0; step < 6; step++)
            for (int side = 0; side < 2; side++)
                for (int lane = 0; lane < Lanes; lane++)
                {
                    Building b = BuildingAt(first + step, lane, side == 1);
                    if (b.S >= from && b.S < from + Terrain.ChunkLength) b.CopyTo(target[(count++ * Building.Floats)..]);
                }
        return count;
    }
}

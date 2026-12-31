using AeroCrazy.Numerics;

namespace AeroCrazy.Landscape;

/// <summary>Ruído procedural com semente: a mesma semente gera sempre o mesmo mundo.</summary>
public readonly record struct Noise(uint Seed)
{
    public float Hash(int ix, int iy)
    {
        unchecked
        {
            uint h = (uint)ix * 374761393u + (uint)iy * 668265263u + Seed * 1274126177u;
            h = (h ^ (h >> 13)) * 1274126177u;
            h ^= h >> 16;
            return (h & 0xffffff) / 16777216f;
        }
    }

    public float Value(float x, float y)
    {
        float fx = MathF.Floor(x);
        float fy = MathF.Floor(y);
        int ix = (int)fx;
        int iy = (int)fy;
        float tx = x - fx;
        float ty = y - fy;
        float u = tx * tx * (3f - 2f * tx);
        float v = ty * ty * (3f - 2f * ty);
        float a = Scalar.Mix(Hash(ix, iy), Hash(ix + 1, iy), u);
        float b = Scalar.Mix(Hash(ix, iy + 1), Hash(ix + 1, iy + 1), u);
        return Scalar.Mix(a, b, v);
    }

    /// <summary>Soma de oitavas, resultado entre 0 e 1.</summary>
    public float Fbm(float x, float y, int octaves)
    {
        float sum = 0f;
        float amplitude = 0.5f;
        float total = 0f;
        for (int i = 0; i < octaves; i++)
        {
            sum += amplitude * Value(x, y);
            total += amplitude;
            amplitude *= 0.5f;
            (x, y) = (x * 1.62f + y * 1.18f + 17.3f, y * 1.62f - x * 1.18f + 9.1f);
        }
        return sum / total;
    }
}

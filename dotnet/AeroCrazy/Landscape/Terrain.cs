using AeroCrazy.Numerics;

namespace AeroCrazy.Landscape;

/// <summary>Terreno de um cenário, esculpido em volta do rio.</summary>
public sealed class Terrain
{
    public const float ChunkLength = 160f;

    public Relief Relief { get; }
    public River River { get; }
    public Noise Noise { get; }
    public Vec3 Sun { get; }
    /// <summary>Só existe nos cenários urbanos.</summary>
    public City? City { get; }

    /// <param name="place">Lugar e altura do sol em um só número: cenário + 16 x sol baixo.</param>
    public Terrain(uint seed, int place)
    {
        Relief = Relief.Of(place % 16);
        River = new River(seed, Relief.Width);
        Noise = new Noise(seed);
        Sun = Landscape.Sun.Direction(place / 16 == 1);
        City = Relief is CityRelief ? new City(River, Noise) : null;
    }

    public float Height(float x, float s) => Relief.Height(new Site(x, s, River.Shore(x, s), Noise));

    /// <summary>Altura do que se pode atingir em um ponto: chão ou prédio.</summary>
    public float Obstacle(float x, float s)
    {
        float ground = Height(x, s);
        if (City is null) return ground;
        float roof = City.Roof(x, s);
        return roof > ground ? roof : ground;
    }

    public Vec3 Normal(float x, float s)
    {
        const float e = 0.9f;
        float dx = Height(x + e, s) - Height(x - e, s);
        float ds = Height(x, s + e) - Height(x, s - e);
        return new Vec3(-dx, 2f * e, ds).Normalized();
    }

    /// <summary>Sombra do sol: marcha pelo relevo em direção à luz. 1 = iluminado.</summary>
    public float Sunlight(float x, float y, float s)
    {
        float lit = 1f;
        float distance = 3f;
        for (int i = 0; i < 13; i++)
        {
            float gap = y + 0.6f + Sun.Y * distance - Height(x + Sun.X * distance, s - Sun.Z * distance);
            float part = Scalar.Clamp(0.5f + 9f * gap / distance, 0f, 1f);
            if (part < lit) lit = part;
            if (lit <= 0f) return 0f;
            distance *= 1.36f;
        }
        return lit;
    }

    /// <summary>Oclusão ambiente: compara o ponto com a média da vizinhança.</summary>
    public float Openness(float x, float y, float s)
    {
        const float r = 7f;
        float around = (Height(x + r, s) + Height(x - r, s) + Height(x, s + r) + Height(x, s - r)) * 0.25f;
        return Scalar.Clamp(0.85f - (around - y) * 0.07f, 0.25f, 1f);
    }
}

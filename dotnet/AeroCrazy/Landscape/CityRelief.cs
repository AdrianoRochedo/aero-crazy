using AeroCrazy.Numerics;

namespace AeroCrazy.Landscape;

/// <summary>Cais reto, bairros planos e colinas ao fundo.</summary>
public sealed class CityRelief : Relief
{
    public override float Width => 1.1f;
    public override float TreeFloor => 2f;
    public override float TreeCeiling => 60f;
    public override float TreeDensity => 0.6f;

    /// <summary>Na cidade, as árvores ficam na avenida do cais e nas colinas.</summary>
    public override bool AllowsTrees(float shore) => shore is > 3f and < 11f or > 175f;

    public override float Height(in Site p)
    {
        if (p.Shore <= 0f) return p.Bed;
        float hill = Scalar.Smooth(150f, 270f, p.Shore);
        float step = 3f * Scalar.Smooth(0f, 1.6f, p.Shore) + 1.6f * Scalar.Smooth(12f, 13.6f, p.Shore);
        return -0.4f + step + hill * (28f + 58f * p.Noise.Fbm(p.X * 0.01f, p.S * 0.01f, 4));
    }
}

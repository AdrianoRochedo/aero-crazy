using AeroCrazy.Numerics;

namespace AeroCrazy.Landscape;

/// <summary>Um ponto do terreno, com o que todas as fórmulas de relevo precisam.</summary>
/// <param name="Shore">Distância até a margem; negativa dentro do canal.</param>
public readonly record struct Site(float X, float S, float Shore, Noise Noise)
{
    /// <summary>Leito do rio, igual em todos os relevos com margens.</summary>
    public float Bed => -0.4f - 5f * Scalar.Smooth(0f, 16f, -Shore);

    public float Ridge(float scale, int octaves) => 1f - MathF.Abs(2f * Noise.Fbm(X * scale, S * scale, octaves) - 1f);
}

namespace AeroCrazy.Landscape;

/// <summary>Um prédio de Porto Lume.</summary>
public readonly record struct Building(float X, float S, float HalfWidth, float HalfDepth, float Height, float Tint, float Style)
{
    public const int Floats = 8;

    public bool Covers(float x, float s) => MathF.Abs(x - X) < HalfWidth && MathF.Abs(s - S) < HalfDepth;

    /// <summary>Formato do navegador: x, y, z, largura, altura, profundidade, cor, estilo.</summary>
    public void CopyTo(Span<float> target)
    {
        ReadOnlySpan<float> row = [X, 4f, -S, HalfWidth, Height, HalfDepth, Tint, Style];
        row.CopyTo(target);
    }
}

namespace AeroCrazy.Landscape;

/// <summary>Traçado do rio. `s` é a distância percorrida (o mundo avança em -z).</summary>
public readonly struct River(uint seed, float width)
{
    private readonly float phase = seed % 997 * 0.37f;

    public float Center(float s) => 46f * MathF.Sin(s * 0.0026f + phase) + 14f * MathF.Sin(s * 0.0061f + phase * 1.7f);

    public float HalfWidth(float s) =>
        width * (34f + 8f * MathF.Sin(s * 0.0061f + phase * 2.3f) + 4f * MathF.Sin(s * 0.017f));

    /// <summary>Direção do rio em radianos (0 = reto para a frente).</summary>
    public float Heading(float s) => MathF.Atan2(Center(s + 4f) - Center(s - 4f), 8f);

    /// <summary>Distância até a margem; negativa dentro do canal.</summary>
    public float Shore(float x, float s) => MathF.Abs(x - Center(s)) - HalfWidth(s);
}

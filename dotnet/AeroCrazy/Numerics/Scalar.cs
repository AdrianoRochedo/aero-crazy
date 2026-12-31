namespace AeroCrazy.Numerics;

public static class Scalar
{
    public static float Clamp(float x, float low, float high) => x < low ? low : x > high ? high : x;
    public static float Mix(float a, float b, float t) => a + (b - a) * t;

    public static float Smooth(float low, float high, float x)
    {
        float t = Clamp((x - low) / (high - low), 0f, 1f);
        return t * t * (3f - 2f * t);
    }

    /// <summary>Aproxima um valor de outro de forma independente da taxa de quadros.</summary>
    public static float Approach(float from, float to, float rate, float dt) => to + (from - to) * MathF.Exp(-rate * dt);
}

using AeroCrazy.Numerics;

namespace AeroCrazy.Landscape;

/// <summary>Paredes em degraus com ravinas.</summary>
public sealed class CanyonRelief : Relief
{
    public override float TreeFloor => 0.7f;
    public override float TreeCeiling => 500f;
    public override float TreeDensity => 0.54f;

    public override float Height(in Site p)
    {
        if (p.Shore <= 0f) return p.Bed;
        float gully = p.Ridge(0.013f, 3);
        float rough = p.Noise.Fbm(p.X * 0.06f + 40f, p.S * 0.06f, 4);
        float inland = p.Shore - (gully * 34f + (rough - 0.5f) * 16f) * Scalar.Smooth(3f, 34f, p.Shore);
        if (inland < 0f) inland = 0f;
        float top = 46f + 62f * p.Noise.Fbm(p.X * 0.0045f + 9f, p.S * 0.0045f + 3f, 2);
        float rise = Scalar.Smooth(5f, 60f, inland) * 5f;
        float step = MathF.Floor(rise);
        float ledge = (step + Scalar.Smooth(0.3f, 0.75f, rise - step)) / 5f;
        float wall = Scalar.Mix(rise / 5f, ledge, 0.7f);
        float far = Scalar.Smooth(10f, 60f, p.Shore);
        float bank = -0.4f + 0.16f * p.Shore * (1f - far) + 4f * far;
        return bank + top * wall + (rough - 0.5f) * (1.2f * Scalar.Smooth(0f, 12f, p.Shore) + 9f * wall);
    }
}

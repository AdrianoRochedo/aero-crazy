using AeroCrazy.Numerics;

namespace AeroCrazy.Landscape;

/// <summary>Paredões altos que mergulham na água, com cristas afiadas.</summary>
public sealed class FjordRelief : Relief
{
    public override float Width => 1.3f;
    public override float TreeFloor => 1f;
    public override float TreeCeiling => 85f;
    public override float TreeDensity => 0.6f;

    public override float Height(in Site p)
    {
        if (p.Shore <= 0f) return p.Bed * 2.2f + 0.48f;
        float ridge = p.Ridge(0.0065f, 5);
        float spur = p.Ridge(0.021f, 4);
        float inland = p.Shore - 26f * (1f - spur) * Scalar.Smooth(2f, 30f, p.Shore);
        if (inland < 0f) inland = 0f;
        float climb = Scalar.Smooth(-30f, 215f, inland) - 0.0417f;
        if (climb < 0f) climb = 0f;
        float far = Scalar.Smooth(20f, 80f, p.Shore);
        float bank = 0.10f * p.Shore * (1f - far) + 3f * far;
        float peak = 105f + 215f * ridge * ridge;
        return -0.4f + bank + peak * climb * Scalar.Smooth(0f, 26f, inland) + (spur - 0.5f) * 34f * Scalar.Smooth(8f, 90f, inland);
    }
}

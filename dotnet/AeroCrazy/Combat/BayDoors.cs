using AeroCrazy.Numerics;

namespace AeroCrazy.Combat;

/// <summary>Portas das baias e do canhão, de 0 (fechada) a 1 (aberta).</summary>
public sealed class BayDoors
{
    private float hold;

    public float Main { get; private set; }
    public float Left { get; private set; }
    public float Right { get; private set; }
    public float Gun { get; private set; }

    public void HoldOpen() => hold = 0.55f;

    public void Animate(bool main, bool left, bool right, bool gun, float dt)
    {
        hold = Scalar.Clamp(hold - dt, 0f, 9f);
        float closing = hold > 0f ? 0f : -3.2f * dt;
        Main = Move(Main, main ? 7f * dt : closing);
        Right = Move(Right, right ? 7f * dt : closing);
        Left = Move(Left, left ? 7f * dt : closing);
        Gun = Move(Gun, gun ? 25f * dt : -0.6f * dt);
    }

    private static float Move(float door, float step) => Scalar.Clamp(door + step, 0f, 1f);
}

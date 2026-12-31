using AeroCrazy.Landscape;
using AeroCrazy.Numerics;

namespace AeroCrazy.Flight;

/// <summary>Botões de um quadro, na numeração combinada com o navegador.</summary>
[Flags]
public enum Buttons
{
    None = 0,
    Fire = 1,
    Start = 2,
    Tour = 4,
    Menu = 8,
    Inside = 16,
    Jet = 32,
    Launch = 64,
    Swap = 128,
}

/// <summary>Comandos do jogador em um quadro.</summary>
public readonly record struct Controls(float Steer, float Throttle, Buttons Buttons)
{
    public bool Has(Buttons button) => (Buttons & button) != 0;

    /// <summary>Segue o centro do rio na tela inicial.</summary>
    public static Controls Autopilot(Aircraft a, River river)
    {
        float turn = MathF.Atan2(river.Center(a.S + 45f) - a.X, 45f);
        return new Controls(Scalar.Clamp((turn - a.Yaw) * 3f, -1f, 1f), 0f, Buttons.None);
    }
}

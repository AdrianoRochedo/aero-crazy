namespace AeroCrazy.Match;

public enum GameMode { War, Tour }

/// <summary>O que vale em cada modo de jogo. Um modo novo é uma nova combinação.</summary>
public sealed record Rules(bool Enemies, bool Weapons, bool Fuel, bool Deadly, bool Scoring)
{
    private static readonly Rules War = new(true, true, true, true, true);
    private static readonly Rules Tour = new(false, false, false, false, false);

    public static Rules Of(GameMode mode) => mode == GameMode.Tour ? Tour : War;
}

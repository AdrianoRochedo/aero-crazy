using AeroCrazy.Numerics;

namespace AeroCrazy.Match;

public enum Phase { Ready, Flying, Crashed, Over }

/// <summary>Placar e regras de uma partida: fase, pontos, vidas e combustível.</summary>
public sealed class Session
{
    private const float ExtraLifeEvery = 10000f;
    private float nextLife;

    public Phase Phase { get; private set; }
    public GameMode Mode { get; private set; }
    public float Timer { get; private set; }
    public float Score { get; private set; }
    public int Lives { get; private set; }
    public float Fuel { get; private set; }
    public float Origin { get; private set; }
    public float Clock { get; private set; }
    public float Shield { get; private set; }
    public int Stage { get; private set; }

    public Session() => Reset();

    public Rules Rules => Rules.Of(Mode);
    public bool Flying => Phase == Phase.Flying;
    /// <summary>Com escudo ou em passeio, nada derruba o avião.</summary>
    public bool Protected => Shield > 0f || !Rules.Deadly;
    public bool CanBegin => Phase == Phase.Ready || (Phase == Phase.Over && Timer <= 0f);

    /// <summary>Volta à tela inicial. O relógio do mundo não para.</summary>
    public void Reset()
    {
        (Phase, Mode, Timer, Score, Lives, Fuel) = (Phase.Ready, GameMode.War, 0f, 0f, 3, 1f);
        (Origin, Shield, Stage, nextLife) = (0f, 0f, 1, ExtraLifeEvery);
    }

    public void Begin(float s, GameMode mode)
    {
        Reset();
        (Phase, Mode, Origin, Shield) = (Phase.Flying, mode, s, 2f);
    }

    public void Resume() => (Phase, Fuel, Shield) = (Phase.Flying, 1f, 3f);

    public void Tick(float dt) => Clock += dt;
    public void CountDown(float dt) => Timer -= dt;
    public void WearShield(float dt) => Shield = Scalar.Clamp(Shield - dt, 0f, 9f);
    public void NextStage() => Stage++;
    public void Refuel() => Fuel = Scalar.Clamp(Fuel + 0.5f, 0f, 1f);

    /// <summary>Soma pontos e devolve se o jogador ganhou uma vida.</summary>
    public bool Award(float points)
    {
        Score += points;
        if (Score < nextLife) return false;
        nextLife += ExtraLifeEvery;
        Lives++;
        return true;
    }

    /// <summary>Gasta combustível: voar rápido consome mais. Devolve se acabou.</summary>
    public bool Burn(float speed, float dt)
    {
        Fuel -= (0.010f + speed * 0.00016f) * dt;
        if (Fuel > 0f) return false;
        Fuel = 0f;
        return true;
    }

    /// <summary>Perde uma vida. Devolve se a partida acabou.</summary>
    public bool Crash()
    {
        Lives--;
        Timer = 1.7f;
        Phase = Lives <= 0 ? Phase.Over : Phase.Crashed;
        return Phase == Phase.Over;
    }
}

using AeroCrazy.Numerics;

namespace AeroCrazy.Match;

public enum GameEvent
{
    Shot = 1, DroneDown, DredgerDown, Refuel, Crash, Arch, Spark, GameOver, ExtraLife, Start, Missile, Lock, Bay, NoLock, MissileLost,
}

/// <summary>O que aconteceu no quadro, para o navegador tocar sons e efeitos.</summary>
public sealed class EventLog
{
    private const int Capacity = 12;
    private readonly float[] data = new float[Capacity * 4];

    public int Count { get; private set; }

    public void Clear()
    {
        Count = 0;
        Array.Clear(data);
    }

    public void Add(GameEvent kind, Vec3 at)
    {
        if (Count >= Capacity) return;
        Span<float> entry = data.AsSpan(Count++ * 4, 4);
        entry[0] = (int)kind;
        at.CopyTo(entry[1..]);
    }

    public void CopyTo(Span<float> target) => data.CopyTo(target);
}

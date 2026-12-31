namespace AeroCrazy.Match;

/// <summary>Lembra os encontros recentes que já foram destruídos ou coletados.</summary>
public sealed class Cleared
{
    private readonly int[] slots = new int[24];
    private int next;

    public Cleared() => Clear();

    public void Clear()
    {
        Array.Fill(slots, -1);
        next = 0;
    }

    public bool Has(int slot) => Array.IndexOf(slots, slot) >= 0;

    public void Add(int slot)
    {
        slots[next] = slot;
        next = (next + 1) % slots.Length;
    }
}

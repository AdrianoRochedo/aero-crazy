using AeroCrazy.Flight;
using AeroCrazy.Landscape;
using AeroCrazy.Numerics;

namespace AeroCrazy.Match;

/// <summary>Distribui os encontros. A posição é função do tempo, então nada precisa ser guardado.</summary>
public sealed class Encounters(Terrain terrain, Session session)
{
    public const float SlotLength = 50f;
    public const float ArchEvery = 1600f;
    private readonly River river = terrain.River;
    private readonly Noise noise = terrain.Noise;

    public static int SlotAt(float s) => (int)(s / SlotLength);

    /// <summary>0 no começo da partida, 1 a partir de 9 km.</summary>
    private float Progress(float s) => Scalar.Clamp((s - session.Origin) / 9000f, 0f, 1f);

    private EncounterKind KindAt(int slot, float s)
    {
        if (s < session.Origin + 260f) return EncounterKind.Empty;
        float fromArch = s - ArchEvery * MathF.Floor(s / ArchEvery + 0.5f);
        if (MathF.Abs(fromArch) < 60f) return EncounterKind.Empty;
        float hard = Progress(s);
        float roll = noise.Hash(slot, 911);
        if (slot % 7 == 3 && roll < 1f - 0.3f * hard) return EncounterKind.FuelRing;
        if (roll > 0.56f + 0.36f * hard) return EncounterKind.Empty;
        return noise.Hash(slot, 912) switch
        {
            < 0.42f => EncounterKind.Drone,
            < 0.74f => EncounterKind.Dredger,
            _ => EncounterKind.Spire,
        };
    }

    /// <param name="later">Segundos à frente do agora, para prever o movimento do alvo.</param>
    public Encounter At(int slot, float later = 0f)
    {
        float s = slot * SlotLength;
        EncounterKind kind = KindAt(slot, s);
        if (kind == EncounterKind.Empty) return new Encounter { S = s };
        float clock = session.Clock + later;
        float center = river.Center(s);
        float half = river.HalfWidth(s);
        float a = noise.Hash(slot, 913);
        float b = noise.Hash(slot, 914);
        return kind switch
        {
            EncounterKind.Drone => new Encounter(kind,
                center + (half - 9f) * (0.45f + 0.5f * b) * MathF.Sin(clock * (0.5f + 0.5f * a + 0.7f * Progress(s)) + a * 6.28f),
                Aircraft.CruiseAltitude + 0.7f * MathF.Sin(clock * 2.1f + b * 6.28f), s, clock * 0.9f + a * 6.28f, 3.4f, 3f),
            EncounterKind.Dredger => new Encounter(kind,
                center + (half - 13f) * 0.75f * MathF.Sin(clock * (0.2f + 0.2f * a) + b * 6.28f), 0f, s, -river.Heading(s), 5f, 8f),
            EncounterKind.Spire => new Encounter(kind, center + (a < 0.5f ? -1f : 1f) * half * (0.12f + 0.5f * b), -4f, s, a * 40f, 3.6f, 3.6f),
            _ => Encounter.FuelRing(center + half * 0.55f * (2f * a - 1f), s, -river.Heading(s)),
        };
    }
}

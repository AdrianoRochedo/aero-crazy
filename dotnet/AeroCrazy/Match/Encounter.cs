using AeroCrazy.Numerics;

namespace AeroCrazy.Match;

public enum EncounterKind { Empty, Drone, Dredger, Spire, FuelRing }

/// <summary>Algo que o avião encontra no rio.</summary>
public readonly record struct Encounter(EncounterKind Kind, float X, float Y, float S, float Spin, float ReachX, float ReachS)
{
    public Vec3 Position => new(X, Y, -S);
    public bool Exists => Kind != EncounterKind.Empty;

    public bool Touches(float x, float s, float marginX, float marginS) =>
        MathF.Abs(X - x) < ReachX + marginX && MathF.Abs(S - s) < ReachS + marginS;

    public static Encounter FuelRing(float x, float s, float spin) =>
        new(EncounterKind.FuelRing, x, Flight.Aircraft.CruiseAltitude, s, spin, 6.8f, 0.5f);
}

using AeroCrazy.Landscape;

namespace AeroCrazy.Match;

/// <summary>Onde há caminhos fora da rota, cada lado tem seus próprios anéis de combustível, sempre em espaço livre.</summary>
public sealed class SideRings(Terrain terrain, Airspace airspace)
{
    public Encounter At(int slot, bool right)
    {
        float s = slot * Encounters.SlotLength;
        Encounter none = new() { S = s };
        if (!terrain.Relief.HasSideRoutes || slot % 5 != 0 || slot <= 0) return none;
        River river = terrain.River;
        float first = terrain.Noise.Hash(slot, right ? 921 : 922) * 100f;
        for (int i = 0; i < 6; i++)
        {
            float outward = first + i * 21f;
            if (outward > 100f) outward -= 126f;
            float aside = river.HalfWidth(s) + 26f + (outward < 0f ? outward + 26f : outward);
            float x = river.Center(s) + (right ? aside : -aside);
            if (!airspace.Blocked(x, s) && !airspace.Blocked(x, s - 20f) && !airspace.Blocked(x, s + 14f))
                return Encounter.FuelRing(x, s, -river.Heading(s));
        }
        return none;
    }

    /// <summary>Número que identifica um anel lateral entre os encontros já coletados.</summary>
    public static int IdOf(int slot, bool right) => slot + (right ? 1000000 : 2000000);
}

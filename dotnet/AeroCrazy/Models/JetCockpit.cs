using AeroCrazy.Numerics;

namespace AeroCrazy.Models;

/// <summary>F-22 do Aero Crazy: vidro amplo, visor na linha dos olhos e três telas.</summary>
public static class JetCockpit
{
    public static MeshBuilder Build()
    {
        MeshBuilder b = new();
        CockpitParts.Dashboard(b, 0.80f, 0.09f, 0.022f);
        CockpitParts.Nose(b, 0.50f, 0.34f, 3.6f, -0.78f);
        CockpitParts.Bow(b, 0.82f, 0.70f, 0.02f, 0.10f, 0.02f, Material.Metal);
        for (int side = 0; side < 2; side++)
        {
            float k = side == 0 ? -1f : 1f;
            CockpitParts.Sill(b, k, 0.78f, -0.27f);
            Parts.Rod(b, new Vec3(k * 0.158f, -0.15f, -0.60f), new Vec3(k * 0.150f, 0.075f, -0.66f), 0.005f, Material.Metal);
            Parts.Block(b, new Vec3(k * 0.52f, -0.60f, -0.30f), -0.42f, new Vec3(0.13f, 0f, 0.26f), new Vec3(0.12f, 0f, 0.25f), Material.Metal);
        }
        Parts.Rod(b, new Vec3(-0.150f, 0.075f, -0.66f), new Vec3(0.150f, 0.075f, -0.66f), 0.004f, Material.Metal);
        return b;
    }
}

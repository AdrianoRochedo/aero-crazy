using AeroCrazy.Numerics;

namespace AeroCrazy.Models;

/// <summary>Dupla cauda: capota com armação e mostradores redondos de aro de cobre.</summary>
public static class ClassicCockpit
{
    public static MeshBuilder Build()
    {
        MeshBuilder b = new();
        CockpitParts.Dashboard(b, 0.72f, 0.05f, 0f);
        CockpitParts.Nose(b, 0.62f, 0.42f, 1.7f, -0.80f);
        CockpitParts.Bow(b, 0.70f, 0.50f, -0.86f, -0.62f, 0.017f, Material.Paint);
        CockpitParts.Bow(b, 0.74f, 0.62f, -0.10f, 0.02f, 0.017f, Material.Paint);
        Parts.Rod(b, new Vec3(0.24f, 0.40f, -0.66f), new Vec3(0.26f, 0.53f, 0.02f), 0.012f, Material.Paint);
        Parts.Rod(b, new Vec3(-0.24f, 0.40f, -0.66f), new Vec3(-0.26f, 0.53f, 0.02f), 0.012f, Material.Paint);
        for (int i = 0; i < 5; i++)
        {
            float x = -0.36f + 0.18f * i;
            Parts.Hoop(b, new Vec3(x, -0.292f, -0.604f), 0.078f, 0.007f, false, Material.Trim);
        }
        for (int side = 0; side < 2; side++) CockpitParts.Sill(b, (side == 0 ? -1f : 1f), 0.70f, -0.30f);
        return b;
    }
}

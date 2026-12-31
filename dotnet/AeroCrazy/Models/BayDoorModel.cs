using AeroCrazy.Numerics;

namespace AeroCrazy.Models;

/// <summary>Portas das baias: painel fino com a dobradiça na origem, estendido para -x.</summary>
public static class BayDoorModel
{
    public static MeshBuilder Build(float width, float half)
    {
        MeshBuilder b = new();
        Parts.Block(b, new Vec3(-width * 0.5f, -0.02f, 0f), 0.02f, new Vec3(width * 0.5f, 0f, half), new Vec3(width * 0.5f, 0f, half), Material.Paint);
        // Borda dentada, comum em aeronaves furtivas.
        for (int i = 0; i < 5; i++)
        {
            float z = half * (-0.8f + 0.4f * i);
            Parts.Block(b, new Vec3(-width * 1.03f, -0.02f, z), 0.02f, new Vec3(width * 0.05f, 0f, half * 0.12f), new Vec3(width * 0.05f, 0f, half * 0.12f), Material.Metal);
        }
        return b;
    }
}

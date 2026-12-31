using AeroCrazy.Numerics;

namespace AeroCrazy.Models;

/// <summary>Prédio de base unitária: três volumes recuados e uma coroa. Esticado por instância.</summary>
public static class TowerModel
{
    public static MeshBuilder Build()
    {
        MeshBuilder b = new();
        float[] from = [0f, 0.5f, 0.8f, 0.95f];
        float[] to = [0.5f, 0.8f, 0.95f, 1f];
        float[] half = [1f, 0.8f, 0.58f, 0.3f];
        for (int i = 0; i < 4; i++)
        {
            float h = half[i];
            Parts.Block(b, new Vec3(0f, from[i], 0f), to[i], new Vec3(h, 0f, h), new Vec3(h, 0f, h), i);
        }
        return b;
    }
}

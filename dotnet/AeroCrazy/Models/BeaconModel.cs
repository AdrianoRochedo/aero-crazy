using AeroCrazy.Numerics;

namespace AeroCrazy.Models;

/// <summary>Farol no meio do canal: coluna canelada com lanternas.</summary>
public static class BeaconModel
{
    public static MeshBuilder Build()
    {
        MeshBuilder b = new();
        Parts.Block(b, new Vec3(0f, 0f, 0f), 6f, new Vec3(4.2f, 0f, 4.2f), new Vec3(3.2f, 0f, 3.2f), Material.Paint);
        float[] ys = [6f, 12f, 18f, 24f, 28f, 33f];
        float[] rs = [2.9f, 2.4f, 2.1f, 1.9f, 2.5f, 0.1f];
        List<Ring> column = [];
        for (int i = 0; i < 6; i++)
        {
            List<Vec3> points = [];
            for (int k = 0; k < 20; k++)
            {
                float a = 0.31415927f * k;
                float r = rs[i] * ((k % 2 == 0 ? 1f : 0.88f));
                points.Add(new Vec3(r * MathF.Cos(a), ys[i], r * MathF.Sin(a)));
            }
            column.Add(new Ring(points));
        }
        b.LoftFaceted(column, Material.Paint);
        for (int y = 0; y < 4; y++) Parts.Hoop(b, new Vec3(0f, 11f + 5.6f * y, 0f), 2.75f, 0.22f, true, Material.Glow);
        return b;
    }
}

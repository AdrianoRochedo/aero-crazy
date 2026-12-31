using AeroCrazy.Numerics;

namespace AeroCrazy.Models;

public static class ShotModel
{
    public static MeshBuilder Build()
    {
        MeshBuilder b = new();
        List<Ring> rings = [];
        rings.Add(Ring.Oval(0f, 0f, -2.6f, 0.02f, 0.02f, 8));
        rings.Add(Ring.Oval(0f, 0f, -1.6f, 0.2f, 0.2f, 8));
        rings.Add(Ring.Oval(0f, 0f, 2.6f, 0.02f, 0.02f, 8));
        b.Loft(rings, Material.Glow);
        return b;
    }
}

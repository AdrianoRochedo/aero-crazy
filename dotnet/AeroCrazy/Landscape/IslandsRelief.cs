using AeroCrazy.Numerics;

namespace AeroCrazy.Landscape;

/// <summary>
/// Mar aberto com ilhas: praia rasa e torres de calcário cobertas de mata.
/// Entre 130 e 200 m da rota há sempre um canal externo livre, onde fica o limite do mapa.
/// </summary>
public sealed class IslandsRelief : Relief
{
    public override float Width => 1.45f;
    public override float Reach => 182f;
    public override float Sea => 330f;
    public override float Spread => 0.85f;
    public override bool HasSideRoutes => true;
    public override float TreeFloor => 1.3f;
    public override float TreeCeiling => 200f;
    public override float TreeDensity => 0.62f;

    public override float Height(in Site p)
    {
        float open = Scalar.Smooth(-6f, 46f, p.Shore);
        float channel = Scalar.Smooth(105f, 135f, p.Shore) * (1f - Scalar.Smooth(195f, 222f, p.Shore));
        float mass = p.Noise.Fbm(p.X * 0.0085f + 70f, p.S * 0.0085f, 3) * open * (1f - channel);
        float rough = p.Noise.Fbm(p.X * 0.055f, p.S * 0.055f + 20f, 4);
        float sand = -11f + 9.2f * Scalar.Smooth(0.22f, 0.44f, mass) + 4.6f * Scalar.Smooth(0.43f, 0.54f, mass);
        float core = mass + (rough - 0.5f) * 0.10f;
        float tower = Scalar.Smooth(0.535f, 0.60f, core) * (22f + 52f * p.Noise.Fbm(p.X * 0.012f + 5f, p.S * 0.012f, 2))
            + Scalar.Smooth(0.60f, 0.80f, core) * 58f;
        return sand + tower + (rough - 0.5f) * (1.6f * Scalar.Smooth(0.44f, 0.5f, mass) + 13f * Scalar.Smooth(0.55f, 0.65f, core));
    }
}

namespace AeroCrazy.Combat;

public enum MissileKind
{
    None,
    /// <summary>AIM-120: radar próprio no fim do voo, navegação inercial até lá.</summary>
    Radar,
    /// <summary>AIM-9: segue o calor do alvo desde o lançamento.</summary>
    Heat,
}

/// <summary>Desempenho em escala de jogo; alcance e velocidade reais não caberiam no percurso.</summary>
/// <param name="Active">Distância em que o buscador do próprio míssil assume.</param>
public sealed record MissileSpec(float Cone, float Near, float Far, float LockTime, float Ignition, float TopSpeed, float Turn, float Drop, float Active)
{
    private static readonly MissileSpec Radar = new(0.42f, 110f, 840f, 0.75f, 0.32f, 330f, 3f, 8.1f, 260f);
    private static readonly MissileSpec Heat = new(0.50f, 35f, 380f, 0.35f, 0f, 260f, 4.6f, 0f, 1000f);

    public static MissileSpec Of(MissileKind kind) => kind == MissileKind.Heat ? Heat : Radar;
}

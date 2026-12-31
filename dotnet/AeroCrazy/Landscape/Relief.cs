namespace AeroCrazy.Landscape;

/// <summary>Forma de um cenário: valores comuns e a fórmula de altura. Um cenário novo é uma nova classe.</summary>
public abstract class Relief
{
    /// <summary>Multiplica a largura do curso d'água.</summary>
    public virtual float Width => 1f;
    /// <summary>Até onde se pode voar para os lados, a partir da margem da rota.</summary>
    public virtual float Reach => 1000f;
    /// <summary>Meia largura da água desenhada; 0 acompanha as margens.</summary>
    public virtual float Sea => 0f;
    /// <summary>Detalhe perto do rio (0,42) ou por igual até a borda (1).</summary>
    public virtual float Spread => 0.42f;
    /// <summary>Há caminhos fora da rota, com seus próprios anéis de combustível?</summary>
    public virtual bool HasSideRoutes => false;
    public abstract float TreeFloor { get; }
    public abstract float TreeCeiling { get; }
    public abstract float TreeDensity { get; }

    public abstract float Height(in Site p);
    public virtual bool AllowsTrees(float shore) => true;

    /// <summary>0 Cânion Rubro, 1 Arquipélago Esmeralda, 2 Fiordes da Aurora, 3 Porto Lume.</summary>
    public static Relief Of(int scenery) => scenery switch
    {
        1 => new IslandsRelief(),
        2 => new FjordRelief(),
        3 => new CityRelief(),
        _ => new CanyonRelief(),
    };
}

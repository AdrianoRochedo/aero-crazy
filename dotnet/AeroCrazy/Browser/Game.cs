using AeroCrazy.Flight;
using AeroCrazy.Landscape;
using AeroCrazy.Match;

namespace AeroCrazy.Browser;

/// <summary>Uma partida aberta no navegador: o mundo, as malhas do cenário e quem escreve cada quadro.</summary>
public sealed class Game
{
    private readonly World world;
    private readonly SceneWriter scene;
    private readonly FrameWriter frame;

    public Game(uint seed, int place)
    {
        Terrain = new Terrain(seed, place);
        Ground = new GroundMesh(Terrain);
        Water = new WaterMesh(Terrain);
        Forest = new Forest(Terrain);
        world = new World(Terrain);
        scene = new SceneWriter(world);
        frame = new FrameWriter(world);
    }

    public Terrain Terrain { get; }
    public GroundMesh Ground { get; }
    public WaterMesh Water { get; }
    public Forest Forest { get; }

    public void Advance(Controls controls, float dt, float aspect, Span<float> frameTarget, Span<float> sceneTarget)
    {
        world.Step(controls, dt);
        scene.Write(sceneTarget);
        frame.Write(controls, aspect, frameTarget);
    }
}

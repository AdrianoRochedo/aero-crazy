using System.Runtime.InteropServices;
using System.Runtime.InteropServices.JavaScript;
using System.Runtime.Versioning;
using AeroCrazy.Flight;
using AeroCrazy.Models;

namespace AeroCrazy.Browser;

/// <summary>Fronteira com o navegador: única parte que o JavaScript enxerga.</summary>
[SupportedOSPlatform("browser")]
public static unsafe partial class Exports
{
    private static Game game = new(7, 0);

    public static void Main() { }

    /// <summary>Reserva memória que não se move, lida diretamente pelo JavaScript.</summary>
    [JSExport]
    public static int Allocate(int floats) => (int)NativeMemory.AllocZeroed((nuint)floats, sizeof(float));

    [JSExport]
    public static void Start(int seed, int place) => game = new Game((uint)seed, place);

    [JSExport]
    public static void Advance(float steer, float throttle, int buttons, float dt, float aspect, int frame, int frameLength, int scene, int sceneLength) =>
        game.Advance(new Controls(steer, throttle, (Buttons)buttons), dt, aspect, Memory(frame, frameLength), Memory(scene, sceneLength));

    [JSExport]
    public static void TerrainRows(int chunk, int from, int to, int target, int length) => game.Ground.BuildRows(chunk, from, to, Memory(target, length));

    [JSExport]
    public static int Trees(int chunk, int target, int length) => game.Forest.Scatter(chunk, Memory(target, length));

    [JSExport]
    public static void Water(int chunk, int target, int length) => game.Water.Build(chunk, Memory(target, length));

    [JSExport]
    public static int Buildings(int chunk, int target, int length) => game.Terrain.City?.WriteChunk(chunk, Memory(target, length)) ?? 0;

    [JSExport]
    public static int Model(int kind, int target, int length) => ModelCatalog.Build(kind).CopyTo(Memory(target, length));

    private static Span<float> Memory(int address, int length) => new((void*)address, length);
}

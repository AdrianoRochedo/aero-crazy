using AeroCrazy.Flight;
using AeroCrazy.Match;
using AeroCrazy.Numerics;

namespace AeroCrazy.Browser;

/// <summary>
/// Câmera e avião de um quadro: 0 projeção, 16 reflexo, 32 avião, 48 olho, 51 direita, 54 cima, 57 frente, 60 sol, 63 hélice,
/// 64 velocidade, 65 distância, 66 dentro da cabine, 67 inclinação, 68 rumo, 69 projeção da cabine.
/// </summary>
public sealed class FrameWriter(World world)
{
    public void Write(Controls controls, float aspect, Span<float> frame)
    {
        Aircraft a = world.Aircraft;
        // Depois de uma queda, a câmera externa mostra o que aconteceu.
        bool inside = controls.Has(Buttons.Inside) && (world.Session.Phase is Phase.Flying or Phase.Ready);
        CameraView view = inside ? CockpitCamera.View(a, controls.Has(Buttons.Jet), aspect) : world.Camera.View(a, aspect);
        view.ViewProjection.CopyTo(frame);
        (view.ViewProjection * Mat4.MirrorY()).CopyTo(frame[16..]);
        a.ModelMatrix().CopyTo(frame[32..]);
        view.Eye.CopyTo(frame[48..]);
        (view.Right * (view.TanHalf * aspect)).CopyTo(frame[51..]);
        (view.Up * view.TanHalf).CopyTo(frame[54..]);
        view.Forward.CopyTo(frame[57..]);
        world.Terrain.Sun.CopyTo(frame[60..]);
        frame[63] = a.Propeller;
        frame[64] = a.Speed;
        frame[65] = a.S;
        frame[66] = inside ? 1f : 0f;
        frame[67] = a.Roll;
        frame[68] = a.Yaw;
        view.NearProjection().CopyTo(frame[69..]);
    }
}

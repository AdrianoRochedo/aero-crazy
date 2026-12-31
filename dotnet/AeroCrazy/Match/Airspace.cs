using AeroCrazy.Flight;
using AeroCrazy.Landscape;
using AeroCrazy.Numerics;

namespace AeroCrazy.Match;

/// <summary>Relação entre o avião e o relevo: colisões, limite do mapa e desvio das pedras.</summary>
public sealed class Airspace(Terrain terrain)
{
    /// <summary>Compara o relevo com o nariz e as pontas das asas.</summary>
    public bool Scrapes(Aircraft a)
    {
        float floor = a.Y - 1f;
        float cy = MathF.Cos(a.Yaw);
        float sy = MathF.Sin(a.Yaw);
        float wing = 4.6f * MathF.Cos(a.Roll);
        float drop = 4.6f * MathF.Sin(a.Roll);
        return terrain.Obstacle(a.X + sy * 6f, a.S + cy * 6f) > floor
            || terrain.Obstacle(a.X + cy * wing, a.S - sy * wing) > floor - drop
            || terrain.Obstacle(a.X - cy * wing, a.S + sy * wing) > floor + drop;
    }

    /// <summary>Há pedra ou prédio no espaço que o avião ocupa, seja qual for a inclinação?</summary>
    public bool Blocked(float x, float s)
    {
        const float floor = Aircraft.CruiseAltitude - 1.5f;
        return terrain.Obstacle(x, s + 7f) > floor || terrain.Obstacle(x, s) > floor
            || terrain.Obstacle(x + 5.5f, s) > floor || terrain.Obstacle(x - 5.5f, s) > floor;
    }

    /// <summary>Na borda do mapa o avião deixa de se afastar e segue em paralelo, sem ser puxado de volta.</summary>
    public void KeepInReach(Aircraft a)
    {
        River river = terrain.River;
        float reach = terrain.Relief.Reach;
        float aside = a.X - river.Center(a.S);
        float far = MathF.Abs(aside) - river.HalfWidth(a.S);
        float free = 1f - Scalar.Smooth(reach - 40f, reach, far);
        if (free >= 1f) return;
        float widest = Scalar.Mix(river.Heading(a.S), aside > 0f ? Aircraft.MaxTurn : -Aircraft.MaxTurn, free);
        if ((aside > 0f && a.Yaw > widest) || (aside < 0f && a.Yaw < widest)) a.SteerTo(widest);
    }

    /// <summary>Protegido, o avião contorna a pedra pelo lado livre mais próximo.</summary>
    /// <param name="before">Posição do avião antes de entrar na pedra.</param>
    public void Slide(Aircraft a, Vec3 before, float dt)
    {
        float oldS = -before.Z;
        float side = OpenSide(before.X, before.Y, oldS);
        float x = before.X + side * 34f * dt;
        // Se nem de lado há espaço, cruza a ponta de pedra para não ficar preso.
        float s = Blocked(x, a.S) ? oldS : a.S;
        a.Relocate(x, s, Scalar.Approach(a.Yaw, side * 0.6f, 5f, dt));
    }

    /// <summary>Lado (-1 ou 1) por onde há passagem à frente mais perto do avião.</summary>
    private float OpenSide(float x, float y, float s)
    {
        bool left = true;
        bool right = true;
        for (int i = 1; i < 60; i++)
        {
            float d = i * 3f;
            right = right && terrain.Obstacle(x + d, s) < y;
            left = left && terrain.Obstacle(x - d, s) < y;
            if (right && LaneIsClear(x + d, s)) return 1f;
            if (left && LaneIsClear(x - d, s)) return -1f;
        }
        return x > terrain.River.Center(s) ? -1f : 1f;
    }

    private bool LaneIsClear(float x, float s)
    {
        for (int i = 0; i < 6; i++)
            for (int k = -1; k <= 1; k++)
                if (terrain.Obstacle(x + k * 5f, s + i * 6f) > Aircraft.CruiseAltitude - 2f) return false;
        return true;
    }
}

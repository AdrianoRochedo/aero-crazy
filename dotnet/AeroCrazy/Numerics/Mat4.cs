using System.Runtime.CompilerServices;

namespace AeroCrazy.Numerics;

/// <summary>Matriz 4x4 em ordem de colunas, no formato que o WebGL espera.</summary>
[InlineArray(16)]
public struct Mat4
{
    private float first;

    private static Mat4 Of(ReadOnlySpan<float> values)
    {
        Mat4 m = default;
        values.CopyTo(m);
        return m;
    }

    public static Mat4 FromAxes(Vec3 x, Vec3 y, Vec3 z, Vec3 p) =>
        Of([x.X, x.Y, x.Z, 0f, y.X, y.Y, y.Z, 0f, z.X, z.Y, z.Z, 0f, p.X, p.Y, p.Z, 1f]);

    public static Mat4 Perspective(float tanHalf, float aspect, float near, float far)
    {
        float a = (far + near) / (near - far);
        float b = 2f * far * near / (near - far);
        return Of([1f / (tanHalf * aspect), 0f, 0f, 0f, 0f, 1f / tanHalf, 0f, 0f, 0f, 0f, a, -1f, 0f, 0f, b, 0f]);
    }

    public static Mat4 View(Vec3 eye, Vec3 right, Vec3 up, Vec3 forward) => Of([
        right.X, up.X, -forward.X, 0f,
        right.Y, up.Y, -forward.Y, 0f,
        right.Z, up.Z, -forward.Z, 0f,
        -right.Dot(eye), -up.Dot(eye), forward.Dot(eye), 1f]);

    /// <summary>Espelha a cena no plano da água (y = 0), para o reflexo.</summary>
    public static Mat4 MirrorY() => Of([1f, 0f, 0f, 0f, 0f, -1f, 0f, 0f, 0f, 0f, 1f, 0f, 0f, 0f, 0f, 1f]);

    public static Mat4 operator *(in Mat4 a, in Mat4 b)
    {
        Mat4 result = default;
        for (int c = 0; c < 4; c++)
            for (int r = 0; r < 4; r++)
            {
                float sum = 0f;
                for (int k = 0; k < 4; k++) sum += a[k * 4 + r] * b[c * 4 + k];
                result[c * 4 + r] = sum;
            }
        return result;
    }

    public readonly void CopyTo(Span<float> target) => ((ReadOnlySpan<float>)this).CopyTo(target);
}

namespace AeroCrazy.Numerics;

/// <summary>Vetor 3D usado por todos os componentes.</summary>
public readonly record struct Vec3(float X, float Y, float Z)
{
    public static readonly Vec3 Up = new(0f, 1f, 0f);

    public static Vec3 operator +(Vec3 a, Vec3 b) => new(a.X + b.X, a.Y + b.Y, a.Z + b.Z);
    public static Vec3 operator -(Vec3 a, Vec3 b) => new(a.X - b.X, a.Y - b.Y, a.Z - b.Z);
    public static Vec3 operator *(Vec3 a, float k) => new(a.X * k, a.Y * k, a.Z * k);

    public float Dot(Vec3 b) => X * b.X + Y * b.Y + Z * b.Z;
    public Vec3 Cross(Vec3 b) => new(Y * b.Z - Z * b.Y, Z * b.X - X * b.Z, X * b.Y - Y * b.X);

    public Vec3 Normalized()
    {
        float length = MathF.Sqrt(Dot(this));
        return length < 0.000001f ? Up : this * (1f / length);
    }

    public void CopyTo(Span<float> target)
    {
        target[0] = X;
        target[1] = Y;
        target[2] = Z;
    }
}

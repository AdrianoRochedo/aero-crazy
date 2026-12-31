/** Código de luz, neblina e ruído compartilhado por todos os materiais. */
export const NOISE = `
float hash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.07 + 11.3; a *= .5; } return s / .9375; }
`;

export const LIGHT = `
uniform vec3 uEye, uSun, uSunColor, uSkyColor, uHorizon, uZenith, uHalo;
uniform float uFogDensity, uLevel, uGlowGain, uMist;
vec3 skyGradient(vec3 d) {
  float h = max(d.y, 0.), toward = max(dot(d, uSun), 0.);
  vec3 c = mix(uHorizon, uZenith, 1. - exp(-h * 3.6));
  c += uHalo * (.40 * pow(toward, 6.) + .55 * pow(toward, 60.));
  return c;
}
vec3 fog(vec3 color, vec3 p) {
  vec3 ray = p - uEye; float dist = length(ray); ray /= dist;
  float amount = 1. - exp(-pow(dist * uFogDensity, 1.55) * mix(1., mix(.55, .16, uMist), clamp(p.y / 110., 0., 1.)));
  return mix(color, skyGradient(normalize(vec3(ray.x, .03, ray.z))) * .92, amount);
}
vec3 tonemap(vec3 c) {
  c *= .72; c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  return pow(clamp(c, 0., 1.), vec3(1. / 2.2));
}
`;

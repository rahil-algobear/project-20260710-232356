// FogShader.glsl — volumetric ground fog / god-ray cone shader.
// Canonical copy; embedded as a JS string in src/shaders/ShaderLib.js.

// ---------------- VERTEX ----------------
varying vec3 vWorldPos;
varying vec2 vUv;

void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}

// ---------------- FRAGMENT ----------------
uniform vec3 uColor;       // fog / light shaft tint
uniform float uTime;
uniform float uDensity;    // overall opacity multiplier
uniform float uHeight;     // fade height for ground fog

varying vec3 vWorldPos;
varying vec2 vUv;

// Hash noise
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1, 0)), f.x),
    mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x),
    f.y
  );
}

void main() {
  // Scrolling layered noise = drifting mist
  vec2 p = vWorldPos.xz * 0.08;
  float n = noise(p + uTime * 0.05) * 0.6 + noise(p * 2.3 - uTime * 0.08) * 0.4;

  // Height falloff: dense at ground, fades up
  float heightFade = clamp(1.0 - vWorldPos.y / uHeight, 0.0, 1.0);

  // Soft edge on the quad/cone via uv distance from center
  float edge = smoothstep(0.5, 0.15, distance(vUv, vec2(0.5)));

  float a = n * heightFade * edge * uDensity;
  gl_FragColor = vec4(uColor, a);
}

// ShaderLib.js — runtime shader materials (JS-embedded copies of the .glsl
// files in this directory so no custom file loader is needed).
import * as THREE from 'three';

// ============ GLOW (Sunwalker veins / weak points) ============
export const GLOW_VERT = /* glsl */ `
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec2 vUv;
void main() {
  vUv = uv;
  vNormal = normalize(normalMatrix * normal);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const GLOW_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uTime;
uniform float uIntensity;
uniform float uPulseSpeed;
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec2 vUv;

float veins(vec3 p) {
  float a = sin(p.y * 9.0 + sin(p.x * 5.0) * 1.5);
  float b = sin(p.x * 7.0 + p.z * 6.0 + sin(p.y * 4.0));
  float v = smoothstep(0.75, 1.0, a * 0.5 + 0.5) + smoothstep(0.8, 1.0, b * 0.5 + 0.5);
  return clamp(v, 0.0, 1.0);
}

void main() {
  float pulse = 0.65 + 0.35 * sin(uTime * uPulseSpeed * 6.2831);
  float v = veins(vWorldPos * 1.2);
  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  float rim = pow(1.0 - max(dot(viewDir, normalize(vNormal)), 0.0), 2.0);
  float glow = (v * 0.8 + rim * 0.6) * pulse * uIntensity;
  gl_FragColor = vec4(uColor * glow, clamp(glow, 0.0, 1.0));
}
`;

export function createGlowMaterial(color = 0x44ff66, intensity = 1.2, pulseSpeed = 0.8) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uTime: { value: 0 },
      uIntensity: { value: intensity },
      uPulseSpeed: { value: pulseSpeed },
    },
    vertexShader: GLOW_VERT,
    fragmentShader: GLOW_FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
  });
}

// ============ VOLUMETRIC GROUND FOG / LIGHT SHAFTS ============
export const FOG_VERT = /* glsl */ `
varying vec3 vWorldPos;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const FOG_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uTime;
uniform float uDensity;
uniform float uHeight;
varying vec3 vWorldPos;
varying vec2 vUv;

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
  vec2 p = vWorldPos.xz * 0.08;
  float n = noise(p + uTime * 0.05) * 0.6 + noise(p * 2.3 - uTime * 0.08) * 0.4;
  float heightFade = clamp(1.0 - vWorldPos.y / uHeight, 0.0, 1.0);
  float edge = smoothstep(0.5, 0.15, distance(vUv, vec2(0.5)));
  float a = n * heightFade * edge * uDensity;
  gl_FragColor = vec4(uColor, a);
}
`;

export function createGroundFogMaterial(color = 0xcfe8ff, density = 0.4, height = 4) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uTime: { value: 0 },
      uDensity: { value: density },
      uHeight: { value: height },
    },
    vertexShader: FOG_VERT,
    fragmentShader: FOG_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

// ============ LIGHT SHAFT CONE (god rays through windows/glass) ============
export const SHAFT_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uTime;
uniform float uDensity;
varying vec3 vWorldPos;
varying vec2 vUv;
void main() {
  // Fade toward cone base (uv.y=0 top) and edges
  float axial = smoothstep(1.0, 0.1, vUv.y);
  float flicker = 0.85 + 0.15 * sin(uTime * 0.7 + vWorldPos.x);
  float a = axial * uDensity * flicker * 0.35;
  gl_FragColor = vec4(uColor, a);
}
`;

export function createLightShaftMaterial(color = 0xfff4d0, density = 1.0) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uTime: { value: 0 },
      uDensity: { value: density },
    },
    vertexShader: FOG_VERT,
    fragmentShader: SHAFT_FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/** Collect all time-uniform materials so levels can tick them. */
export function tickShaderTime(materials, elapsed) {
  for (const m of materials) {
    if (m.uniforms && m.uniforms.uTime) m.uniforms.uTime.value = elapsed;
  }
}

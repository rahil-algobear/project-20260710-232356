// GlowShader.glsl — pulsing emissive vein glow for Sunwalkers & weak points.
// Canonical copy; embedded as a JS string in src/shaders/ShaderLib.js so the
// game runs without a GLSL file loader.

// ---------------- VERTEX ----------------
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

// ---------------- FRAGMENT ----------------
uniform vec3 uColor;        // glow color (e.g. 0x44ff66 chlorophyll)
uniform float uTime;        // seconds
uniform float uIntensity;   // 0..3, driven by sunlight exposure
uniform float uPulseSpeed;  // pulses per second-ish

varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec2 vUv;

// Cheap vein pattern: layered sine bands warped by position
float veins(vec3 p) {
  float a = sin(p.y * 9.0 + sin(p.x * 5.0) * 1.5);
  float b = sin(p.x * 7.0 + p.z * 6.0 + sin(p.y * 4.0));
  float v = smoothstep(0.75, 1.0, a * 0.5 + 0.5) + smoothstep(0.8, 1.0, b * 0.5 + 0.5);
  return clamp(v, 0.0, 1.0);
}

void main() {
  float pulse = 0.65 + 0.35 * sin(uTime * uPulseSpeed * 6.2831);
  float v = veins(vWorldPos * 1.2);
  // Fresnel rim so silhouettes glow
  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  float rim = pow(1.0 - max(dot(viewDir, normalize(vNormal)), 0.0), 2.0);
  float glow = (v * 0.8 + rim * 0.6) * pulse * uIntensity;
  gl_FragColor = vec4(uColor * glow, clamp(glow, 0.0, 1.0));
}

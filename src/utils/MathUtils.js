// MathUtils.js — game math helpers for Shadow Realm
import * as THREE from 'three';

export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export const lerp = (a, b, t) => a + (b - a) * t;

/** Framerate-independent damping factor. */
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));

export const randRange = (min, max) => min + Math.random() * (max - min);
export const randInt = (min, max) => Math.floor(randRange(min, max + 1));
export const randSign = () => (Math.random() < 0.5 ? -1 : 1);

export function randPointInRing(center, minR, maxR, out = new THREE.Vector3()) {
  const a = Math.random() * Math.PI * 2;
  const r = randRange(minR, maxR);
  out.set(center.x + Math.cos(a) * r, center.y, center.z + Math.sin(a) * r);
  return out;
}

/** Shortest-arc angle lerp (radians). */
export function dampAngle(a, b, lambda, dt) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * (1 - Math.exp(-lambda * dt));
}

export function flatDistance(a, b) {
  const dx = a.x - b.x, dz = a.z - b.z;
  return Math.sqrt(dx * dx + dz * dz);
}

export function flatDirection(from, to, out = new THREE.Vector3()) {
  out.set(to.x - from.x, 0, to.z - from.z);
  const len = out.length();
  if (len > 1e-5) out.divideScalar(len);
  return out;
}

/** Yaw angle (radians) of a flat direction vector. */
export const yawOf = (dir) => Math.atan2(dir.x, dir.z);

/** Rotate a flat direction by angle radians around Y. */
export function rotateFlat(dir, angle, out = new THREE.Vector3()) {
  const c = Math.cos(angle), s = Math.sin(angle);
  out.set(dir.x * c + dir.z * s, 0, -dir.x * s + dir.z * c);
  return out;
}

/** Is world position inside any Box3 in list? */
export function insideAnyBox(pos, boxes) {
  for (let i = 0; i < boxes.length; i++) {
    if (boxes[i].containsPoint(pos)) return true;
  }
  return false;
}

/** Simple seeded PRNG (mulberry32) for deterministic layouts. */
export function seededRandom(seed) {
  let s = seed >>> 0;
  return function () {
    s |= 0; s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

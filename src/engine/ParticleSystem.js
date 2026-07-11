// ParticleSystem.js — pooled Points-based particle emitters:
// ambient (dust/pollen/mist loops) and bursts (blood, sparks, glass, spores).
import * as THREE from 'three';
import { randRange } from '../utils/MathUtils.js';

export class AmbientParticles {
  /**
   * Looping ambient particle field (dust motes, pollen, sea mist).
   * opts: { count, color, size, area:{x,y,z}, center, drift:{x,y,z}, texture, opacity }
   */
  constructor(opts = {}) {
    this.count = opts.count ?? 300;
    this.area = opts.area ?? { x: 60, y: 12, z: 60 };
    this.center = opts.center ?? new THREE.Vector3(0, 6, 0);
    this.drift = opts.drift ?? { x: 0.3, y: -0.1, z: 0.15 };

    const positions = new Float32Array(this.count * 3);
    this.velocities = new Float32Array(this.count * 3);
    for (let i = 0; i < this.count; i++) {
      this._respawn(positions, i);
      this.velocities[i * 3] = this.drift.x * randRange(0.4, 1.6);
      this.velocities[i * 3 + 1] = this.drift.y * randRange(0.4, 1.6);
      this.velocities[i * 3 + 2] = this.drift.z * randRange(0.4, 1.6);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: opts.color ?? 0xfff2cc,
      size: opts.size ?? 0.08,
      map: opts.texture ?? null,
      transparent: true,
      opacity: opts.opacity ?? 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
  }

  _respawn(positions, i) {
    positions[i * 3] = this.center.x + (Math.random() - 0.5) * this.area.x;
    positions[i * 3 + 1] = this.center.y + (Math.random() - 0.5) * this.area.y;
    positions[i * 3 + 2] = this.center.z + (Math.random() - 0.5) * this.area.z;
  }

  update(dt) {
    const pos = this.points.geometry.attributes.position;
    const arr = pos.array;
    const minY = this.center.y - this.area.y / 2;
    const maxY = this.center.y + this.area.y / 2;
    for (let i = 0; i < this.count; i++) {
      arr[i * 3] += this.velocities[i * 3] * dt;
      arr[i * 3 + 1] += this.velocities[i * 3 + 1] * dt;
      arr[i * 3 + 2] += this.velocities[i * 3 + 2] * dt;
      // wrap
      if (arr[i * 3 + 1] < minY) arr[i * 3 + 1] = maxY;
      if (arr[i * 3 + 1] > maxY) arr[i * 3 + 1] = minY;
      if (Math.abs(arr[i * 3] - this.center.x) > this.area.x / 2) this._respawnAt(arr, i);
      if (Math.abs(arr[i * 3 + 2] - this.center.z) > this.area.z / 2) this._respawnAt(arr, i);
    }
    pos.needsUpdate = true;
  }

  _respawnAt(arr, i) {
    arr[i * 3] = this.center.x + (Math.random() - 0.5) * this.area.x;
    arr[i * 3 + 2] = this.center.z + (Math.random() - 0.5) * this.area.z;
  }
}

export class BurstPool {
  /** Pool of one-shot particle bursts (blood, sparks, glass shards, spores). */
  constructor(scene, texture, maxBursts = 24, particlesPerBurst = 24) {
    this.scene = scene;
    this.bursts = [];
    for (let i = 0; i < maxBursts; i++) {
      const geo = new THREE.BufferGeometry();
      const positions = new Float32Array(particlesPerBurst * 3);
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.12,
        map: texture,
        transparent: true,
        opacity: 1,
        depthWrite: false,
        blending: THREE.NormalBlending,
        sizeAttenuation: true,
      });
      const points = new THREE.Points(geo, mat);
      points.visible = false;
      points.frustumCulled = false;
      scene.add(points);
      this.bursts.push({
        points,
        velocities: new Float32Array(particlesPerBurst * 3),
        life: 0,
        maxLife: 1,
        gravity: -9,
        active: false,
        n: particlesPerBurst,
      });
    }
  }

  /** spawn(position, color, opts { speed, life, size, gravity, additive }) */
  spawn(position, color = 0xaa1111, opts = {}) {
    const b = this.bursts.find((x) => !x.active) || this.bursts[0];
    b.active = true;
    b.life = 0;
    b.maxLife = opts.life ?? 0.7;
    b.gravity = opts.gravity ?? -9;
    const speed = opts.speed ?? 4;
    const mat = b.points.material;
    mat.color.setHex(color);
    mat.size = opts.size ?? 0.12;
    mat.opacity = 1;
    mat.blending = opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending;
    const pos = b.points.geometry.attributes.position.array;
    for (let i = 0; i < b.n; i++) {
      pos[i * 3] = position.x;
      pos[i * 3 + 1] = position.y;
      pos[i * 3 + 2] = position.z;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const s = speed * (0.4 + Math.random() * 0.8);
      b.velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * s;
      b.velocities[i * 3 + 1] = Math.abs(Math.cos(phi)) * s * 0.9 + 1;
      b.velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * s;
    }
    b.points.geometry.attributes.position.needsUpdate = true;
    b.points.visible = true;
  }

  update(dt) {
    for (const b of this.bursts) {
      if (!b.active) continue;
      b.life += dt;
      if (b.life >= b.maxLife) {
        b.active = false;
        b.points.visible = false;
        continue;
      }
      const pos = b.points.geometry.attributes.position.array;
      for (let i = 0; i < b.n; i++) {
        b.velocities[i * 3 + 1] += b.gravity * dt;
        pos[i * 3] += b.velocities[i * 3] * dt;
        pos[i * 3 + 1] += b.velocities[i * 3 + 1] * dt;
        pos[i * 3 + 2] += b.velocities[i * 3 + 2] * dt;
        if (pos[i * 3 + 1] < 0.02) pos[i * 3 + 1] = 0.02;
      }
      b.points.material.opacity = 1 - b.life / b.maxLife;
      b.points.geometry.attributes.position.needsUpdate = true;
    }
  }

  dispose() {
    for (const b of this.bursts) {
      this.scene.remove(b.points);
      b.points.geometry.dispose();
      b.points.material.dispose();
    }
    this.bursts.length = 0;
  }
}

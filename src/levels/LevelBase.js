// LevelBase.js — shared level scaffolding: enemies, shadow volumes, effects.
import * as THREE from 'three';
import { AmbientParticles, BurstPool } from '../engine/ParticleSystem.js';
import { tickShaderTime } from '../shaders/ShaderLib.js';

export class LevelBase {
  constructor(game) {
    this.game = game;
    this.engine = game.engine;
    this.scene = game.engine.scene;
    this.physics = game.physics;
    this.loader = game.loader;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.enemies = [];
    this.pickups = [];
    this.interactables = [];
    this.shadowBoxes = [];      // THREE.Box3 list = shadowed regions
    this.timeMaterials = [];    // materials with uTime uniform
    this.ambient = [];          // AmbientParticles
    this.staticBodies = [];
    this._listeners = [];       // { target, type, fn } for cleanup
    this.complete = false;
    this.name = 'LEVEL';
    this.objective = '';
  }

  /** Register an event listener for automatic cleanup on teardown. */
  addListener(target, type, fn) {
    target.addEventListener(type, fn);
    this._listeners.push({ target, type, fn });
  }

  /** Is a world position inside a shadow volume? */
  isInShadow(pos) {
    for (let i = 0; i < this.shadowBoxes.length; i++) {
      if (this.shadowBoxes[i].containsPoint(pos)) return true;
    }
    return false;
  }

  addShadowVolume(center, size) {
    const box = new THREE.Box3(
      new THREE.Vector3(center.x - size.x / 2, center.y - size.y / 2, center.z - size.z / 2),
      new THREE.Vector3(center.x + size.x / 2, center.y + size.y / 2, center.z + size.z / 2)
    );
    this.shadowBoxes.push(box);
    return box;
  }

  spawnEnemy(TypeClass, pos) {
    const e = new TypeClass(this.game);
    e.level = this;
    e.spawn(pos);
    this.enemies.push(e);
    return e;
  }

  setObjective(text) {
    this.objective = text;
    this.game.hud?.setObjective(text);
  }

  initEffects() {
    this.effects = new BurstPool(this.scene, this.loader.makeParticleTexture('#ffffff'));
    this.game.effects = this.effects;
  }

  update(dt, elapsed) {
    // enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.update(dt);
      if (e.shouldRemove()) {
        e.dispose();
        this.enemies.splice(i, 1);
      }
    }
    // effects + ambient + shaders
    this.effects?.update(dt);
    for (const a of this.ambient) a.update(dt);
    tickShaderTime(this.timeMaterials, elapsed);
  }

  dispose() {
    // remove all listeners
    for (const { target, type, fn } of this._listeners) {
      target.removeEventListener(type, fn);
    }
    this._listeners.length = 0;

    for (const e of this.enemies) e.dispose();
    this.enemies.length = 0;

    for (const a of this.ambient) {
      if (a.points.parent) a.points.parent.remove(a.points);
      a.points.geometry.dispose();
      a.points.material.dispose();
    }
    this.ambient.length = 0;

    this.effects?.dispose();
    this.game.effects = null;

    this.engine.disposeObject(this.root);
    this.physics.clear();
    this.game.hud?.hideBoss();
  }
}

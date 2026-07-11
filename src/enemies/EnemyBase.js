// EnemyBase.js — Sunwalker AI FSM with shadow-speed modifier.
import * as THREE from 'three';
import { createGlowMaterial } from '../shaders/ShaderLib.js';
import { flatDistance, flatDirection, damp, dampAngle, yawOf } from '../utils/MathUtils.js';

export const STATE = {
  IDLE: 'IDLE',
  WANDER: 'WANDER',
  CHASE: 'CHASE',
  ATTACK: 'ATTACK',
  STAGGER: 'STAGGER',
  DEAD: 'DEAD',
};

export class EnemyBase {
  constructor(game, opts = {}) {
    this.game = game;
    this.level = game.levels.current;

    this.maxHealth = opts.health ?? 100;
    this.health = this.maxHealth;
    this.baseSpeed = opts.speed ?? 2.2;
    this.shadowSpeedMul = opts.shadowSpeedMul ?? 0.35; // slow in shadow
    this.attackRange = opts.attackRange ?? 1.6;
    this.attackDamage = opts.attackDamage ?? 12;
    this.attackCooldown = opts.attackCooldown ?? 1.2;
    this.detectRange = opts.detectRange ?? 40;
    this.scoreValue = opts.scoreValue ?? 1;
    this.hitRadius = opts.hitRadius ?? 0.6;
    this.hitHeight = opts.hitHeight ?? 1.0;

    this.state = STATE.IDLE;
    this.dead = false;
    this._attackTimer = 0;
    this._staggerTimer = 0;
    this._wanderTarget = null;
    this._wanderTimer = 0;
    this._growlTimer = Math.random() * 5;

    this.object = new THREE.Group();
    this._buildMesh(opts);
    this.game.engine.scene.add(this.object);

    this._tmpDir = new THREE.Vector3();
    this._glowMats = [];
  }

  /** Override / extend for custom look. Base = capsule with glowing veins. */
  _buildMesh(opts) {
    const color = opts.bodyColor ?? 0x2a3b2a;
    const scale = opts.scale ?? 1;
    const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0.0 });
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.35 * scale, 1.0 * scale, 4, 10),
      bodyMat
    );
    body.position.y = 0.9 * scale;
    body.castShadow = true;
    this.object.add(body);

    // glowing vein shell
    const glow = createGlowMaterial(opts.glowColor ?? 0x44ff66, 1.1, 0.7);
    const shell = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.37 * scale, 1.0 * scale, 4, 10),
      glow
    );
    shell.position.y = 0.9 * scale;
    this.object.add(shell);
    this._glowMat = glow;

    // head
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.28 * scale, 12, 10),
      bodyMat
    );
    head.position.y = 1.7 * scale;
    head.castShadow = true;
    this.object.add(head);

    this.hitHeight = 0.9 * scale;
    this.hitRadius = 0.55 * scale;
  }

  spawn(pos) {
    this.object.position.set(pos.x, pos.y, pos.z);
    this.state = STATE.WANDER;
    this._pickWanderTarget();
  }

  _pickWanderTarget() {
    const p = this.object.position;
    this._wanderTarget = new THREE.Vector3(
      p.x + (Math.random() - 0.5) * 12,
      p.y,
      p.z + (Math.random() - 0.5) * 12
    );
    this._wanderTimer = 2 + Math.random() * 3;
  }

  takeDamage(amount, fromDir = null) {
    if (this.dead) return;
    this.health -= amount;
    this.game.effects?.spawn(
      this.object.position.clone().setY(this.object.position.y + this.hitHeight),
      0x88ff88,
      { speed: 3, life: 0.4, size: 0.08, additive: true }
    );
    if (this.health <= 0) {
      this.die();
      return;
    }
    // small stagger chance
    if (Math.random() < 0.3) {
      this.state = STATE.STAGGER;
      this._staggerTimer = 0.35;
    }
  }

  die() {
    if (this.dead) return;
    this.dead = true;
    this.state = STATE.DEAD;
    this.game.effects?.spawn(
      this.object.position.clone().setY(this.object.position.y + 0.8),
      0x3a5a2a, { speed: 5, life: 0.8, size: 0.14 }
    );
    this.game.stats.addKill();
    this.game.hud?.updateBars();
    this._deathTimer = 1.0;
    this.onDeath?.();
  }

  _speedNow() {
    const inShadow = this.level && this.level.isInShadow(this.object.position);
    return this.baseSpeed * (inShadow ? this.shadowSpeedMul : 1.0);
  }

  update(dt) {
    if (this.dead) {
      // sink and fade
      this._deathTimer -= dt;
      this.object.position.y -= dt * 0.6;
      const s = Math.max(0.01, this.object.scale.x - dt * 1.2);
      this.object.scale.setScalar(s);
      return;
    }

    if (this._glowMat) this._glowMat.uniforms.uTime.value = this.game.engine.elapsed;

    const player = this.game.player;
    if (!player || !player.alive) { this.state = STATE.WANDER; }

    const pPos = player ? player.body.position : null;
    const dist = pPos ? flatDistance(this.object.position, pPos) : Infinity;

    this._growlTimer -= dt;
    if (this._growlTimer <= 0 && dist < 25) {
      this.game.audio.growl(0.8 + Math.random() * 0.4);
      this._growlTimer = 4 + Math.random() * 6;
    }

    if (this._attackTimer > 0) this._attackTimer -= dt;

    switch (this.state) {
      case STATE.IDLE:
      case STATE.WANDER: {
        this._wanderTimer -= dt;
        if (this._wanderTimer <= 0 || !this._wanderTarget) this._pickWanderTarget();
        this._moveToward(this._wanderTarget, dt, 0.5);
        if (dist < this.detectRange && player && player.alive) this.state = STATE.CHASE;
        break;
      }
      case STATE.CHASE: {
        if (!player || !player.alive) { this.state = STATE.WANDER; break; }
        this._moveToward(pPos, dt, 1.0);
        if (dist <= this.attackRange) this.state = STATE.ATTACK;
        else if (dist > this.detectRange * 1.4) this.state = STATE.WANDER;
        break;
      }
      case STATE.ATTACK: {
        if (!player || !player.alive) { this.state = STATE.WANDER; break; }
        this._faceToward(pPos, dt);
        if (dist > this.attackRange * 1.3) { this.state = STATE.CHASE; break; }
        if (this._attackTimer <= 0) {
          this._attackTimer = this.attackCooldown;
          player.hurt(this.attackDamage);
        }
        break;
      }
      case STATE.STAGGER: {
        this._staggerTimer -= dt;
        if (this._staggerTimer <= 0) this.state = STATE.CHASE;
        break;
      }
    }
  }

  _moveToward(target, dt, speedMul = 1) {
    if (!target) return;
    flatDirection(this.object.position, target, this._tmpDir);
    const speed = this._speedNow() * speedMul;
    this.object.position.x += this._tmpDir.x * speed * dt;
    this.object.position.z += this._tmpDir.z * speed * dt;
    // face movement direction
    const targetYaw = yawOf(this._tmpDir);
    this.object.rotation.y = dampAngle(this.object.rotation.y, targetYaw, 8, dt);
  }

  _faceToward(target, dt) {
    if (!target) return;
    flatDirection(this.object.position, target, this._tmpDir);
    const targetYaw = yawOf(this._tmpDir);
    this.object.rotation.y = dampAngle(this.object.rotation.y, targetYaw, 10, dt);
  }

  shouldRemove() {
    return this.dead && this._deathTimer <= 0;
  }

  dispose() {
    this.game.engine.disposeObject(this.object);
  }
}

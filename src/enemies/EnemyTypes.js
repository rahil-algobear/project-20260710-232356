// EnemyTypes.js — concrete Sunwalker variants + Verdant Patriarch boss.
import * as THREE from 'three';
import { EnemyBase, STATE } from './EnemyBase.js';
import { flatDistance } from '../utils/MathUtils.js';

export class Shambler extends EnemyBase {
  constructor(game) {
    super(game, {
      health: 60, speed: 1.8, attackDamage: 10, attackRange: 1.7,
      detectRange: 38, scoreValue: 1, bodyColor: 0x394a2e, glowColor: 0x55ff55,
    });
  }
}

export class Sprinter extends EnemyBase {
  constructor(game) {
    super(game, {
      health: 40, speed: 4.6, attackDamage: 8, attackRange: 1.6,
      attackCooldown: 0.9, detectRange: 45, scoreValue: 2,
      bodyColor: 0x4a3a2a, glowColor: 0xffaa33, scale: 0.9,
    });
  }
}

export class Bloater extends EnemyBase {
  constructor(game) {
    super(game, {
      health: 90, speed: 1.4, attackDamage: 6, attackRange: 1.8,
      detectRange: 34, scoreValue: 3, bodyColor: 0x3a4a2a,
      glowColor: 0x88ff44, scale: 1.25,
    });
    this.explodeRadius = 4.5;
    this.explodeDamage = 45;
  }

  _buildMesh(opts) {
    super._buildMesh(opts);
    // glowing gas sac
    const sac = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 14, 12),
      new THREE.MeshStandardMaterial({
        color: 0x99ff33, emissive: 0x66ff22, emissiveIntensity: 1.5,
        roughness: 0.4, transparent: true, opacity: 0.85,
      })
    );
    sac.position.set(0, 1.1, 0.3);
    this.object.add(sac);
    this._sac = sac;
  }

  die() {
    if (this.dead) return;
    // explode: damage player if close, spore burst
    const p = this.game.player;
    if (p && p.alive) {
      const d = flatDistance(this.object.position, p.body.position);
      if (d < this.explodeRadius) {
        p.hurt(this.explodeDamage * (1 - d / this.explodeRadius));
      }
    }
    this.game.audio.explosion();
    this.game.engine.shake(0.25, 6);
    this.game.effects?.spawn(
      this.object.position.clone().setY(1.2),
      0x99ff33, { speed: 8, life: 1.0, size: 0.2, additive: true }
    );
    super.die();
  }
}

export class Crawler extends EnemyBase {
  constructor(game) {
    super(game, {
      health: 30, speed: 3.2, attackDamage: 7, attackRange: 1.4,
      detectRange: 40, scoreValue: 2, bodyColor: 0x2a3a2a,
      glowColor: 0x44ffaa, scale: 0.7,
    });
  }
  _buildMesh(opts) {
    super._buildMesh(opts);
    this.object.scale.setScalar(0.7);
    this.object.position.y = 0; // stays low
  }
}

export class PollenScreamer extends EnemyBase {
  constructor(game) {
    super(game, {
      health: 50, speed: 2.4, attackDamage: 5, attackRange: 1.6,
      detectRange: 42, scoreValue: 3, bodyColor: 0x5a4a2a,
      glowColor: 0xffee44, scale: 1.0,
    });
    this._screamTimer = 3 + Math.random() * 4;
  }

  update(dt) {
    super.update(dt);
    if (this.dead) return;
    this._screamTimer -= dt;
    const p = this.game.player;
    if (this._screamTimer <= 0 && p && p.alive) {
      const d = flatDistance(this.object.position, p.body.position);
      if (d < 18) {
        this.game.audio.scream();
        // summon nearby wanderers to chase (aggro pulse)
        for (const e of this.level.enemies) {
          if (!e.dead && e.state === STATE.WANDER) e.state = STATE.CHASE;
        }
      }
      this._screamTimer = 8 + Math.random() * 6;
    }
  }
}

// ---------------- BOSS: Verdant Patriarch (3 phases) ----------------
export class VerdantPatriarch extends EnemyBase {
  constructor(game) {
    super(game, {
      health: 2500, speed: 2.0, attackDamage: 22, attackRange: 3.2,
      attackCooldown: 1.6, detectRange: 200, scoreValue: 100,
      bodyColor: 0x2a3a1a, glowColor: 0x66ff33, scale: 2.6,
      shadowSpeedMul: 0.6,
    });
    this.isBoss = true;
    this.phase = 1;
    this._slamTimer = 5;
    this._summonTimer = 12;
  }

  _buildMesh(opts) {
    super._buildMesh(opts);
    const s = opts.scale ?? 2.6;
    // crown of thorns
    const crown = new THREE.Mesh(
      new THREE.TorusGeometry(0.45 * s * 0.4, 0.06 * s, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0x1a2a10, emissive: 0x44ff22, emissiveIntensity: 0.8, roughness: 0.7 })
    );
    crown.position.y = 1.7 * s;
    crown.rotation.x = Math.PI / 2;
    this.object.add(crown);
    this.hitHeight = 1.3 * s;
    this.hitRadius = 1.0 * s;
  }

  takeDamage(amount, fromDir) {
    if (this.dead) return;
    super.takeDamage(amount, fromDir);
    if (this.dead) return;
    // phase transitions
    const frac = this.health / this.maxHealth;
    if (this.phase === 1 && frac <= 0.66) { this.phase = 2; this.baseSpeed = 2.8; this._onPhaseChange(); }
    else if (this.phase === 2 && frac <= 0.33) { this.phase = 3; this.baseSpeed = 3.6; this.attackCooldown = 1.1; this._onPhaseChange(); }
    this.game.hud?.updateBoss(this);
  }

  _onPhaseChange() {
    this.game.audio.scream();
    this.game.engine.shake(0.4, 4);
    this.game.hud?.announce(`PATRIARCH — PHASE ${this.phase}`, 1.8);
    // stagger briefly to telegraph
    this.state = STATE.STAGGER;
    this._staggerTimer = 0.8;
  }

  update(dt) {
    super.update(dt);
    if (this.dead) return;
    const p = this.game.player;
    if (!p || !p.alive) return;

    // ground slam AoE
    this._slamTimer -= dt;
    if (this._slamTimer <= 0) {
      this._slamTimer = this.phase >= 3 ? 4 : 7;
      const d = flatDistance(this.object.position, p.body.position);
      if (d < 6) {
        p.hurt(18);
        this.game.engine.shake(0.3, 5);
        this.game.effects?.spawn(this.object.position.clone().setY(0.2), 0x66ff33, { speed: 7, life: 0.7, size: 0.2, additive: true });
      }
    }

    // summon adds in phase 2+
    this._summonTimer -= dt;
    if (this._summonTimer <= 0 && this.phase >= 2) {
      this._summonTimer = 15;
      this.level.spawnEnemy?.(Crawler, this.object.position);
      this.level.spawnEnemy?.(Crawler, this.object.position);
    }
  }

  die() {
    if (this.dead) return;
    this.game.audio.explosion();
    this.game.engine.shake(0.6, 3);
    super.die();
    this.game.hud?.hideBoss();
    this.level?.onBossDefeated?.();
  }
}

export const ENEMY_TYPES = { Shambler, Sprinter, Bloater, Crawler, PollenScreamer, VerdantPatriarch };

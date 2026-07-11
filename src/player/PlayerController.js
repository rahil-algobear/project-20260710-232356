// PlayerController.js — FPS movement, look, weapons.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { GROUP_PLAYER, GROUP_STATIC } from '../engine/PhysicsWorld.js';
import { clamp, damp } from '../utils/MathUtils.js';

const WEAPONS = {
  pistol:  { name: '9MM PISTOL',   mag: 12, magMax: 12, rpm: 320,  damage: 26, spread: 0.006, pellets: 1, auto: false, recoil: 0.9,  reload: 1.1 },
  rifle:   { name: 'M4 CARBINE',   mag: 30, magMax: 30, rpm: 720,  damage: 20, spread: 0.012, pellets: 1, auto: true,  recoil: 0.55, reload: 1.6 },
  shotgun: { name: 'COMBAT SHOTGUN', mag: 6, magMax: 6, rpm: 90,   damage: 13, spread: 0.06,  pellets: 9, auto: false, recoil: 2.2,  reload: 2.2 },
};

export class PlayerController {
  constructor(game) {
    this.game = game;
    this.engine = game.engine;
    this.input = game.input;
    this.physics = game.physics;
    this.stats = game.stats;
    this.audio = game.audio;

    // Movement tuning
    this.walkSpeed = 4.2;
    this.sprintSpeed = 7.0;
    this.crouchSpeed = 2.2;
    this.jumpSpeed = 7.5;
    this.standHeight = 1.8;
    this.crouchHeight = 1.1;
    this.radius = 0.35;

    // State
    this.yaw = 0;
    this.pitch = 0;
    this.sensitivity = 0.0022;
    this.canJump = false;
    this.crouching = false;
    this.coyote = 0;
    this._bob = 0;
    this._recoilKick = 0;
    this.currentWeapon = 'pistol';
    this._fireCooldown = 0;
    this._reloading = 0;
    this.mags = { pistol: 12, rifle: 30, shotgun: 6 };
    this.alive = true;

    // Physics body: capsule approximated by a sphere at feet + cylinder — use
    // a single sphere for reliable ground contact + we manually control it.
    const shape = new CANNON.Sphere(this.radius);
    this.body = new CANNON.Body({
      mass: 75,
      material: this.physics.playerMaterial,
      fixedRotation: true,
      linearDamping: 0.0,
      collisionFilterGroup: GROUP_PLAYER,
      collisionFilterMask: GROUP_STATIC,
    });
    // stacked spheres to approximate a capsule
    this.body.addShape(shape, new CANNON.Vec3(0, 0, 0));
    this.body.addShape(shape, new CANNON.Vec3(0, 0.55, 0));
    this.body.addShape(shape, new CANNON.Vec3(0, 1.1, 0));
    this.body.position.set(0, 2, 0);
    this.body.allowSleep = false;
    this.physics.world.addBody(this.body);

    // A dummy object we keep in sync for other systems (level.isInShadow etc.)
    this.object = new THREE.Object3D();
    this.engine.scene.add(this.object);

    // ground contact detection
    this.body.addEventListener('collide', (e) => {
      const contact = e.contact;
      // contact normal pointing up-ish means we landed on something
      let ny;
      if (contact.bi === this.body) ny = contact.ni.y;
      else ny = -contact.ni.y;
      if (ny > 0.5) { this.canJump = true; this.coyote = 0.15; }
    });

    this._forward = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._muzzle = new THREE.Vector3();
    this._ray = new THREE.Vector3();
  }

  spawn(pos, yaw = 0) {
    this.body.position.set(pos.x, pos.y, pos.z);
    this.body.velocity.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = 0;
    this.alive = true;
  }

  get position() { return this.body.position; }

  currentWeaponDef() { return WEAPONS[this.currentWeapon]; }

  switchWeapon(name) {
    if (!WEAPONS[name]) return;
    if (!this.stats.weapons[name] || !this.stats.weapons[name].owned) return;
    if (this.currentWeapon === name) return;
    this.currentWeapon = name;
    this._reloading = 0;
    this.game.hud?.updateWeapon();
  }

  reload() {
    const w = WEAPONS[this.currentWeapon];
    const inv = this.stats.weapons[this.currentWeapon];
    if (this._reloading > 0) return;
    if (this.mags[this.currentWeapon] >= w.mag) return;
    if (inv.reserve <= 0) return;
    this._reloading = w.reload;
    this.audio.reload();
  }

  _finishReload() {
    const w = WEAPONS[this.currentWeapon];
    const inv = this.stats.weapons[this.currentWeapon];
    const need = w.mag - this.mags[this.currentWeapon];
    if (inv.reserve === Infinity) {
      this.mags[this.currentWeapon] = w.mag;
    } else {
      const take = Math.min(need, inv.reserve);
      this.mags[this.currentWeapon] += take;
      inv.reserve -= take;
    }
    this.game.hud?.updateWeapon();
  }

  _fire() {
    const w = WEAPONS[this.currentWeapon];
    if (this._reloading > 0) return;
    if (this.mags[this.currentWeapon] <= 0) { this.reload(); return; }
    this.mags[this.currentWeapon]--;
    this._fireCooldown = 60 / w.rpm;
    this.audio.gunshot(this.currentWeapon === 'shotgun' ? 1.4 : 1);
    this._recoilKick = Math.min(this._recoilKick + w.recoil * 0.02, 0.14);
    this.engine.shake(0.04 * w.recoil, 12);

    const cam = this.engine.camera;
    const origin = cam.getWorldPosition(new THREE.Vector3());
    const baseDir = cam.getWorldDirection(new THREE.Vector3());

    for (let p = 0; p < w.pellets; p++) {
      const dir = baseDir.clone();
      dir.x += (Math.random() - 0.5) * w.spread * 2;
      dir.y += (Math.random() - 0.5) * w.spread * 2;
      dir.z += (Math.random() - 0.5) * w.spread * 2;
      dir.normalize();
      this._shootRay(origin, dir, w.damage);
    }
    this.game.hud?.updateWeapon();
  }

  _shootRay(origin, dir, damage) {
    const level = this.game.levels?.current;
    const maxDist = 120;
    let closestEnemy = null;
    let closestDist = Infinity;
    let hitPoint = null;

    // Enemy hits (sphere-cast against enemy positions)
    if (level && level.enemies) {
      const ray = new THREE.Ray(origin, dir);
      for (const enemy of level.enemies) {
        if (enemy.dead || !enemy.object) continue;
        const center = enemy.object.position.clone();
        center.y += enemy.hitHeight ?? 1.0;
        const r = enemy.hitRadius ?? 0.6;
        const sphere = new THREE.Sphere(center, r);
        const pt = ray.intersectSphere(sphere, new THREE.Vector3());
        if (pt) {
          const d = pt.distanceTo(origin);
          if (d < closestDist) { closestDist = d; closestEnemy = enemy; hitPoint = pt; }
        }
      }
    }

    // World geometry hit (blocks bullets)
    const to = origin.clone().add(dir.clone().multiplyScalar(maxDist));
    const worldHit = this.physics.raycast(origin, to);
    if (worldHit && worldHit.distance < closestDist) {
      closestEnemy = null;
      hitPoint = worldHit.point;
      // spark burst on wall
      this.game.effects?.spawn(hitPoint, 0xffcc66, { speed: 3, life: 0.3, size: 0.06, additive: true });
    }

    if (closestEnemy) {
      // headshot bonus if hit point high on the body
      const headY = closestEnemy.object.position.y + (closestEnemy.hitHeight ?? 1.0) + (closestEnemy.hitRadius ?? 0.6) * 0.4;
      const isHead = hitPoint.y > headY;
      const dmg = damage * (isHead ? 2.0 : 1.0);
      closestEnemy.takeDamage(dmg, dir);
      this.game.effects?.spawn(hitPoint, 0x66ff88, { speed: 4, life: 0.5, size: 0.09, additive: true });
      this.game.hud?.showHitmarker(isHead);
    }
  }

  hurt(amount) {
    if (!this.alive) return;
    const dead = this.stats.damage(amount);
    this.audio.hurt();
    this.engine.shake(0.12, 8);
    this.game.hud?.flashDamage();
    this.game.hud?.updateBars();
    if (dead) { this.alive = false; this.game.onPlayerDeath(); }
  }

  update(dt) {
    if (!this.alive) return;

    // ---- Look ----
    if (this.input.pointerLocked) {
      const d = this.input.consumeMouseDelta();
      this.yaw -= d.x * this.sensitivity;
      this.pitch -= d.y * this.sensitivity;
      this.pitch = clamp(this.pitch, -Math.PI / 2 + 0.05, Math.PI / 2 - 0.05);
    }

    // ---- Crouch ----
    const wantCrouch = this.input.isDown('KeyC');
    this.crouching = wantCrouch;

    // ---- Movement ----
    this._forward.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)).multiplyScalar(-1);
    this._right.set(this._forward.z, 0, -this._forward.x);

    let mx = 0, mz = 0;
    if (this.input.isDown('KeyW')) mz += 1;
    if (this.input.isDown('KeyS')) mz -= 1;
    if (this.input.isDown('KeyD')) mx += 1;
    if (this.input.isDown('KeyA')) mx -= 1;

    const moving = mx !== 0 || mz !== 0;
    const wantSprint = this.input.isDown('ShiftLeft') && mz > 0 && !this.crouching && this.stats.stamina > 0;

    // stamina
    if (wantSprint && moving) {
      this.stats.stamina = Math.max(0, this.stats.stamina - dt);
    } else {
      this.stats.stamina = Math.min(this.stats.maxStamina, this.stats.stamina + dt * 0.6);
    }

    let speed = this.crouching ? this.crouchSpeed : (wantSprint ? this.sprintSpeed : this.walkSpeed);

    const dir = new THREE.Vector3();
    if (moving) {
      dir.addScaledVector(this._forward, mz);
      dir.addScaledVector(this._right, mx);
      dir.normalize();
    }

    // Apply horizontal velocity directly (keep gravity's y)
    const targetVX = dir.x * speed;
    const targetVZ = dir.z * speed;
    this.body.velocity.x = damp(this.body.velocity.x, targetVX, 12, dt);
    this.body.velocity.z = damp(this.body.velocity.z, targetVZ, 12, dt);

    // coyote timer
    if (this.coyote > 0) this.coyote -= dt;

    // Jump
    if (this.input.wasPressed('Space') && (this.canJump || this.coyote > 0) && !this.crouching) {
      this.body.velocity.y = this.jumpSpeed;
      this.canJump = false;
      this.coyote = 0;
    }
    // reset ground flag each frame (collide event re-sets it)
    this.canJump = false;

    // ---- Weapons ----
    if (this.input.wasPressed('Digit1')) this.switchWeapon('pistol');
    if (this.input.wasPressed('Digit2')) this.switchWeapon('rifle');
    if (this.input.wasPressed('Digit3')) this.switchWeapon('shotgun');
    if (this.input.wasPressed('KeyR')) this.reload();

    if (this._fireCooldown > 0) this._fireCooldown -= dt;
    if (this._reloading > 0) {
      this._reloading -= dt;
      if (this._reloading <= 0) this._finishReload();
    }

    const w = WEAPONS[this.currentWeapon];
    const wantFire = w.auto ? this.input.isMouseDown(0) : this.input.wasMousePressed(0);
    if (wantFire && this._fireCooldown <= 0) this._fire();

    // ---- Camera ----
    const eyeHeight = this.crouching ? this.crouchHeight : this.standHeight;
    const cam = this.engine.camera;
    cam.position.set(
      this.body.position.x,
      this.body.position.y + (eyeHeight - this.radius),
      this.body.position.z
    );

    // head bob
    if (moving && this.coyote <= 0 === false) { /* noop */ }
    const bobSpeed = wantSprint ? 14 : 9;
    if (moving) this._bob += dt * bobSpeed;
    const bobAmt = moving ? (this.crouching ? 0.015 : 0.03) : 0;
    cam.position.y += Math.sin(this._bob) * bobAmt;
    cam.position.x += Math.cos(this._bob * 0.5) * bobAmt * 0.5;

    // recoil decays
    this._recoilKick = damp(this._recoilKick, 0, 10, dt);

    cam.rotation.order = 'YXZ';
    cam.rotation.y = this.yaw;
    cam.rotation.x = this.pitch + this._recoilKick;

    // keep tracking object synced (for shadow checks / minimap)
    this.object.position.copy(this.body.position);
    this.object.rotation.y = this.yaw;

    // camera shake applied last so it isn't overwritten
    this.engine.updateShake(dt);
  }

  dispose() {
    this.physics.world.removeBody(this.body);
    if (this.object.parent) this.object.parent.remove(this.object);
  }
}

// Level2.js — Solaris Greenhouse Campus: canisters, defense, boss.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { LevelBase } from './LevelBase.js';
import { AmbientParticles } from '../engine/ParticleSystem.js';
import { createGroundFogMaterial, createLightShaftMaterial } from '../shaders/ShaderLib.js';
import { PollenScreamer, Crawler, Bloater, VerdantPatriarch } from '../enemies/EnemyTypes.js';
import { randRange } from '../utils/MathUtils.js';

export class Level2 extends LevelBase {
  constructor(game) {
    super(game);
    this.name = 'SOLARIS GREENHOUSE';
    this.index = 2;
    this.canistersFound = 0;
    this.totalCanisters = 3;
    this.phase = 'collect'; // collect -> defense -> boss -> done
    this.defenseTimer = 0;
    this.synthHealth = 100;
    this._interactState = null;
    this.boss = null;
  }

  async build() {
    this.initEffects();
    this.game.audio.startMusic(2);

    // unlock shotgun on arriving here
    this.game.stats.unlockWeapon('shotgun', 24);

    this.scene.background = new THREE.Color(0xe8f5e0);
    this.scene.fog = new THREE.FogExp2(0xe8f5e0, 0.008);

    const sun = new THREE.DirectionalLight(0xf0ffe0, 2.4);
    sun.position.set(30, 70, -20);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 220;
    sun.shadow.camera.left = -90;
    sun.shadow.camera.right = 90;
    sun.shadow.camera.top = 90;
    sun.shadow.camera.bottom = -90;
    this.root.add(sun);
    this.root.add(new THREE.HemisphereLight(0xd8ffd0, 0x2a3a2a, 0.7));

    // greenhouse floor
    const floorTex = this.loader.makeNoiseTexture('#4a5a3a', '#3a4a2a', 256, 1000);
    floorTex.repeat.set(24, 24);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.root.add(floor);
    this.staticBodies.push(this.physics.addGroundPlane(0));

    this._buildGreenhouse();
    this._buildFoliage();

    // pollen ambient
    const pollen = new AmbientParticles({
      count: 340, color: 0xccff88, size: 0.09,
      area: { x: 120, y: 20, z: 120 }, center: new THREE.Vector3(0, 9, 0),
      drift: { x: 0.2, y: 0.05, z: 0.15 },
      texture: this.loader.makeParticleTexture('#ccff88'), opacity: 0.5,
    });
    this.root.add(pollen.points);
    this.ambient.push(pollen);

    this._addFogPatch(new THREE.Vector3(0, 0.05, 0), 60);
    this._addLightShafts();

    // synthesizer (defense objective, center)
    this._addSynthesizer(new THREE.Vector3(0, 0, 0));

    // 3 canisters scattered
    this._canPositions = [
      new THREE.Vector3(-40, 0, -30),
      new THREE.Vector3(38, 0, -18),
      new THREE.Vector3(10, 0, 42),
    ];
    for (const cp of this._canPositions) this._addCanister(cp);

    // wandering screamers/crawlers
    for (let i = 0; i < 6; i++) {
      const pos = new THREE.Vector3(randRange(-50, 50), 0, randRange(-50, 50));
      this.spawnEnemy(Math.random() < 0.5 ? PollenScreamer : Crawler, pos);
    }

    this.setObjective(`Recover synthesizer canisters (0/${this.totalCanisters})`);
    this.game.hud?.announce('SOLARIS GREENHOUSE — Rebuild the cure', 2.5);
  }

  _buildGreenhouse() {
    // glass wall ring (transparent boxes)
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xaaffcc, roughness: 0.1, metalness: 0.1,
      transparent: true, opacity: 0.18, side: THREE.DoubleSide,
    });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x445544, roughness: 0.7, metalness: 0.4 });
    const R = 70, wallH = 24;
    const segs = 8;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const x = Math.cos(a) * R, z = Math.sin(a) * R;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(1, wallH, 55), glassMat);
      wall.position.set(x, wallH / 2, z);
      wall.rotation.y = -a;
      this.root.add(wall);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.2, wallH, 2), frameMat);
      frame.position.set(x, wallH / 2, z);
      frame.rotation.y = -a;
      frame.castShadow = true;
      this.root.add(frame);
      const wallQuat = new CANNON.Quaternion().setFromEuler(0, -a, 0);
      this.staticBodies.push(
        this.physics.addStaticBox(
          { x, y: wallH / 2, z },
          { x: 0.5, y: wallH / 2, z: 27 },
          wallQuat
        )
      );
    }
    // shadow volume under central canopy foliage
    this.addShadowVolume(new THREE.Vector3(0, 3, 0), new THREE.Vector3(30, 8, 30));
  }

  _buildFoliage() {
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f6a2a, roughness: 0.9 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 1 });
    for (let i = 0; i < 30; i++) {
      const x = randRange(-58, 58), z = randRange(-58, 58);
      if (Math.sqrt(x * x + z * z) < 12) continue; // keep synth clear
      const h = randRange(3, 8);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, h, 6), trunkMat);
      trunk.position.set(x, h / 2, z);
      trunk.castShadow = true;
      this.root.add(trunk);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(randRange(2, 4), randRange(4, 7), 7), leafMat);
      canopy.position.set(x, h + 2, z);
      canopy.castShadow = true;
      this.root.add(canopy);
      this.staticBodies.push(this.physics.addStaticCylinder({ x, y: h / 2, z }, 0.4, h));
      this.addShadowVolume(new THREE.Vector3(x, 2, z), new THREE.Vector3(5, 6, 5));
    }
  }

  _addFogPatch(center, size) {
    const mat = createGroundFogMaterial(0xe8f5e0, 0.45, 5);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.copy(center);
    this.root.add(mesh);
    this.timeMaterials.push(mat);
  }

  _addLightShafts() {
    for (let i = 0; i < 5; i++) {
      const mat = createLightShaftMaterial(0xfff4d0, 1.0);
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 5, 24, 12, 1, true), mat);
      cone.position.set(randRange(-50, 50), 12, randRange(-50, 50));
      this.root.add(cone);
      this.timeMaterials.push(mat);
    }
  }

  _addSynthesizer(pos) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x223344, roughness: 0.4, metalness: 0.6 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 1.2, 16), mat);
    base.position.set(pos.x, 0.6, pos.z);
    base.castShadow = true; base.receiveShadow = true;
    this.root.add(base);
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(1.2, 20, 16),
      new THREE.MeshStandardMaterial({ color: 0x44ffcc, emissive: 0x22ccaa, emissiveIntensity: 1.5 })
    );
    core.position.set(pos.x, 2.4, pos.z);
    this.root.add(core);
    this.staticBodies.push(this.physics.addStaticCylinder({ x: pos.x, y: 0.6, z: pos.z }, 2.4, 1.2));
    this.synthCore = core;
    this.synthPos = new THREE.Vector3(pos.x, 1, pos.z);
  }

  _addCanister(pos) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x33aa66, emissive: 0x116633, emissiveIntensity: 0.8, roughness: 0.5 });
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.0, 12), mat);
    can.position.set(pos.x, 0.5, pos.z);
    can.castShadow = true;
    this.root.add(can);
    this.interactables.push({
      pos: new THREE.Vector3(pos.x, 1, pos.z),
      radius: 2.5,
      prompt: 'Hold [E] — Recover Canister',
      duration: 2.0,
      done: false,
      mesh: can,
      onComplete: () => this._onCanister(can),
    });
  }

  _onCanister(can) {
    this.root.remove(can);
    can.geometry.dispose();
    can.material.dispose();
    this.canistersFound++;
    this.game.audio.pickup();
    this.setObjective(`Recover synthesizer canisters (${this.canistersFound}/${this.totalCanisters})`);
    if (this.canistersFound >= this.totalCanisters) this._startDefense();
  }

  _startDefense() {
    this.phase = 'defense';
    this.defenseTimer = 45;
    this.game.hud?.announce('DEFEND THE SYNTHESIZER', 3);
    this.setObjective('Defend the synthesizer!');
    this.game.hud?.showWaveTimer();
    this._defenseSpawnTimer = 0;
  }

  _startBoss() {
    this.phase = 'boss';
    this.game.hud?.hideWaveTimer();
    this.game.hud?.announce('THE VERDANT PATRIARCH AWAKENS', 3);
    this.setObjective('Defeat the Verdant Patriarch');
    this.boss = this.spawnEnemy(VerdantPatriarch, new THREE.Vector3(0, 0, -30));
    this.game.hud?.showBoss(this.boss);
  }

  onBossDefeated() {
    this.phase = 'done';
    this.complete = true;
    this.game.hud?.announce('THE OUTBREAK ENDS', 3);
    this.game.onLevelComplete();
  }

  update(dt, elapsed) {
    super.update(dt, elapsed);
    this._updateInteract(dt);

    if (this.synthCore) this.synthCore.rotation.y += dt * 0.5;

    if (this.phase === 'defense') {
      this.defenseTimer -= dt;
      this.game.hud?.setWaveTimer(this.defenseTimer);
      this._defenseSpawnTimer -= dt;
      if (this._defenseSpawnTimer <= 0) {
        this._defenseSpawnTimer = 4;
        const a = Math.random() * Math.PI * 2;
        const r = randRange(35, 60);
        const pos = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
        const roll = Math.random();
        this.spawnEnemy(roll > 0.7 ? Bloater : (roll > 0.4 ? PollenScreamer : Crawler), pos);
      }
      if (this.defenseTimer <= 0) this._startBoss();
    }
  }

  _updateInteract(dt) {
    const p = this.game.player;
    if (!p || !p.alive) { this.game.hud?.hideInteract(); return; }
    const ppos = p.body.position;
    let active = null;
    for (const it of this.interactables) {
      if (it.done) continue;
      const dx = it.pos.x - ppos.x, dz = it.pos.z - ppos.z;
      if (Math.sqrt(dx * dx + dz * dz) < it.radius) { active = it; break; }
    }
    if (!active) { this._interactState = null; this.game.hud?.hideInteract(); return; }
    if (this.game.input.isDown('KeyE')) {
      if (this._interactState !== active) { this._interactState = active; active._progress = 0; }
      active._progress = (active._progress || 0) + dt;
      this.game.hud?.showInteract(active.prompt, active._progress / active.duration);
      if (active._progress >= active.duration) {
        active.done = true;
        active.onComplete();
        this._interactState = null;
        this.game.hud?.hideInteract();
      }
    } else {
      if (active._progress) active._progress = 0;
      this.game.hud?.showInteract(active.prompt, 0);
    }
  }

  getSpawnPoint() { return { pos: new THREE.Vector3(0, 2, 55), yaw: Math.PI }; }
}

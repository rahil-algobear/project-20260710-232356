// Level1.js — Marisol Bay: Sunlit Streets.
import * as THREE from 'three';
import { LevelBase } from './LevelBase.js';
import { AmbientParticles } from '../engine/ParticleSystem.js';
import { createGroundFogMaterial } from '../shaders/ShaderLib.js';
import { Shambler, Sprinter, Bloater } from '../enemies/EnemyTypes.js';
import { randRange } from '../utils/MathUtils.js';

export class Level1 extends LevelBase {
  constructor(game) {
    super(game);
    this.name = 'MARISOL BAY';
    this.index = 1;
    this.generatorsActivated = 0;
    this.totalGenerators = 3;
    this.waveActive = false;
    this.waveTimer = 0;
    this._interactState = null;
  }

  async build() {
    this.initEffects();
    this.game.audio.startMusic(1);

    // sky + fog
    this.scene.background = new THREE.Color(0xcfe8ff);
    this.scene.fog = new THREE.Fog(0xcfe8ff, 60, 220);

    // lights: warm sun
    const sun = new THREE.DirectionalLight(0xfff4e0, 3.2);
    sun.position.set(40, 60, 20);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 200;
    sun.shadow.camera.left = -80;
    sun.shadow.camera.right = 80;
    sun.shadow.camera.top = 80;
    sun.shadow.camera.bottom = -80;
    this.root.add(sun);
    this.root.add(new THREE.HemisphereLight(0xbfe0ff, 0x3a4a3a, 0.6));

    // ground
    const groundTex = this.loader.makeNoiseTexture('#8a8574', '#6b6656', 256, 1200);
    groundTex.repeat.set(30, 30);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(300, 300),
      new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.root.add(ground);
    this.staticBodies.push(this.physics.addGroundPlane(0));

    // buildings lining a street; shadow between them
    this._buildStreet();

    // ambient sea-dust
    const dust = new AmbientParticles({
      count: 260, color: 0xfff2cc, size: 0.07,
      area: { x: 120, y: 16, z: 120 }, center: new THREE.Vector3(0, 8, 0),
      drift: { x: 0.4, y: -0.05, z: 0.2 },
      texture: this.loader.makeParticleTexture('#fff2cc'), opacity: 0.4,
    });
    this.root.add(dust.points);
    this.ambient.push(dust);

    // ground fog patches (in shadow lanes)
    this._addFogPatch(new THREE.Vector3(0, 0.05, -20), 30, 12);
    this._addFogPatch(new THREE.Vector3(-18, 0.05, 15), 24, 10);

    // 3 generators (interactables)
    this._genPositions = [
      new THREE.Vector3(-22, 0, -30),
      new THREE.Vector3(24, 0, 8),
      new THREE.Vector3(-6, 0, 40),
    ];
    for (const gp of this._genPositions) this._addGenerator(gp);

    // church (wave trigger point / bell)
    this._addChurch(new THREE.Vector3(0, 0, -55));

    // initial roaming enemies
    for (let i = 0; i < 8; i++) {
      const pos = new THREE.Vector3(randRange(-40, 40), 0, randRange(-45, 45));
      this.spawnEnemy(Math.random() < 0.7 ? Shambler : Sprinter, pos);
    }

    this.setObjective(`Activate generators (0/${this.totalGenerators})`);
    this.game.hud?.announce('MARISOL BAY — Restore the grid', 2.5);
  }

  _buildStreet() {
    const buildingMat = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.95 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xb05a3a, roughness: 0.9 });
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 6; i++) {
        const z = -50 + i * 20;
        const x = side * 14;
        const h = randRange(6, 11);
        const w = 8, d = 12;
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), buildingMat);
        b.position.set(x, h / 2, z);
        b.castShadow = true; b.receiveShadow = true;
        this.root.add(b);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.75, 3, 4), roofMat);
        roof.position.set(x, h + 1.5, z);
        roof.rotation.y = Math.PI / 4;
        roof.castShadow = true;
        this.root.add(roof);
        this.staticBodies.push(
          this.physics.addStaticBox({ x, y: h / 2, z }, { x: w / 2, y: h / 2, z: d / 2 })
        );
        // shadow volume on the shaded side of each building
        this.addShadowVolume(
          new THREE.Vector3(x - side * 8, 2, z),
          new THREE.Vector3(10, 6, 14)
        );
      }
    }
    // central street shadow lane (tall buildings cast long shadow)
    this.addShadowVolume(new THREE.Vector3(0, 2, -20), new THREE.Vector3(16, 6, 40));
  }

  _addFogPatch(center, size, radius) {
    const mat = createGroundFogMaterial(0xcfe8ff, 0.5, 4);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size, 1, 1), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.copy(center);
    this.root.add(mesh);
    this.timeMaterials.push(mat);
  }

  _addGenerator(pos) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x33352f, roughness: 0.6, metalness: 0.5 });
    const gen = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 2.4), mat);
    gen.position.set(pos.x, 0.6, pos.z);
    gen.castShadow = true; gen.receiveShadow = true;
    this.root.add(gen);
    // indicator light
    const light = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xff3333, emissive: 0xff2222, emissiveIntensity: 2 })
    );
    light.position.set(pos.x, 1.35, pos.z);
    this.root.add(light);
    this.staticBodies.push(this.physics.addStaticBox({ x: pos.x, y: 0.6, z: pos.z }, { x: 0.8, y: 0.6, z: 1.2 }));

    this.interactables.push({
      pos: new THREE.Vector3(pos.x, 1, pos.z),
      radius: 3,
      prompt: 'Hold [E] — Power Generator',
      duration: 2.5,
      done: false,
      light,
      onComplete: () => this._onGeneratorDone(light),
    });
  }

  _onGeneratorDone(light) {
    light.material.color.setHex(0x33ff44);
    light.material.emissive.setHex(0x22ff33);
    this.generatorsActivated++;
    this.game.audio.pickup();
    this.setObjective(`Activate generators (${this.generatorsActivated}/${this.totalGenerators})`);
    if (this.generatorsActivated >= this.totalGenerators) this._startWave();
  }

  _addChurch(pos) {
    const mat = new THREE.MeshStandardMaterial({ color: 0xd8cfc0, roughness: 0.95 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(16, 12, 22), mat);
    body.position.set(pos.x, 6, pos.z);
    body.castShadow = true; body.receiveShadow = true;
    this.root.add(body);
    const tower = new THREE.Mesh(new THREE.BoxGeometry(5, 20, 5), mat);
    tower.position.set(pos.x - 5, 10, pos.z + 8);
    tower.castShadow = true;
    this.root.add(tower);
    this.staticBodies.push(this.physics.addStaticBox({ x: pos.x, y: 6, z: pos.z }, { x: 8, y: 6, z: 11 }));
    this.addShadowVolume(new THREE.Vector3(pos.x, 3, pos.z + 16), new THREE.Vector3(20, 8, 14));
  }

  _startWave() {
    this.waveActive = true;
    this.waveTimer = 60;
    this.game.audio.bell();
    this.game.hud?.announce('THE BELL TOLLS — SURVIVE THE HORDE', 3);
    this.setObjective('Survive the horde!');
    this.game.hud?.showWaveTimer();
    // spawn a horde in rings
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const r = randRange(30, 55);
      const pos = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
      let T = Shambler;
      const roll = Math.random();
      if (roll > 0.8) T = Bloater; else if (roll > 0.5) T = Sprinter;
      this.spawnEnemy(T, pos);
    }
  }

  update(dt, elapsed) {
    super.update(dt, elapsed);
    this._updateInteract(dt);

    if (this.waveActive) {
      this.waveTimer -= dt;
      this.game.hud?.setWaveTimer(this.waveTimer);
      if (this.waveTimer <= 0) {
        this.waveActive = false;
        this.game.hud?.hideWaveTimer();
        this.complete = true;
        this.game.onLevelComplete();
      }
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

    if (!active) {
      this._interactState = null;
      this.game.hud?.hideInteract();
      return;
    }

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

  getSpawnPoint() { return { pos: new THREE.Vector3(0, 2, 45), yaw: Math.PI }; }
}

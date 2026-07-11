// GameEngine.js — core engine: scene, camera, renderer, clock, render loop
import * as THREE from 'three';

export class GameEngine {
  constructor(container) {
    this.container = container;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a1420);

    this.camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      400
    );
    this.camera.position.set(0, 1.7, 0);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this._updateCallbacks = [];
    this._running = false;

    // Camera shake state
    this._shakeAmp = 0;
    this._shakeDecay = 4;
    this._shakeOffset = new THREE.Vector3();

    window.addEventListener('resize', () => this._onResize());
  }

  _onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  onUpdate(fn) {
    this._updateCallbacks.push(fn);
  }

  /** Trigger camera shake (amp in world units). */
  shake(amp = 0.15, decay = 4) {
    this._shakeAmp = Math.max(this._shakeAmp, amp);
    this._shakeDecay = decay;
  }

  updateShake(dt) {
    if (this._shakeAmp > 0.001) {
      this._shakeOffset.set(
        (Math.random() - 0.5) * 2 * this._shakeAmp,
        (Math.random() - 0.5) * 2 * this._shakeAmp,
        (Math.random() - 0.5) * 2 * this._shakeAmp
      );
      this.camera.position.add(this._shakeOffset);
      this._shakeAmp *= Math.exp(-this._shakeDecay * dt);
    } else {
      this._shakeAmp = 0;
    }
  }

  start() {
    if (this._running) return;
    this._running = true;
    this.clock.start();
    this.renderer.setAnimationLoop(() => this._tick());
  }

  stop() {
    this._running = false;
    this.renderer.setAnimationLoop(null);
  }

  _tick() {
    const dt = Math.min(this.clock.getDelta(), 0.05); // clamp for tab-switch spikes
    this.elapsed += dt;
    for (const fn of this._updateCallbacks) fn(dt, this.elapsed);
    this.renderer.render(this.scene, this.camera);
  }

  /** Recursively dispose an object3D's geometry/materials and remove from parent. */
  disposeObject(obj) {
    obj.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          for (const key of Object.keys(m)) {
            if (m[key] && m[key].isTexture) m[key].dispose();
          }
          m.dispose();
        }
      }
    });
    if (obj.parent) obj.parent.remove(obj);
  }
}

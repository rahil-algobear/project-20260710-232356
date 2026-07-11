// AssetLoader.js — GLTF/texture loading with graceful procedural fallbacks.
// Per the asset manifest, no Sketchfab downloads succeeded (API instability),
// so every load path falls back to stylized procedural geometry that matches
// the manifest's fallback_geometry hints.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

export class AssetLoader {
  constructor() {
    this.manager = new THREE.LoadingManager();
    this.gltfLoader = new GLTFLoader(this.manager);
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://unpkg.com/three@0.160.0/examples/jsm/libs/draco/');
    this.gltfLoader.setDRACOLoader(draco);
    this.textureLoader = new THREE.TextureLoader(this.manager);
    this.cache = new Map();
    this.manifest = null;
  }

  async loadManifest(url = '../assets/manifest.json') {
    try {
      const res = await fetch(url);
      this.manifest = await res.json();
    } catch (e) {
      console.warn('[AssetLoader] manifest unavailable, using fallbacks only', e);
      this.manifest = { assets: [] };
    }
    return this.manifest;
  }

  findAsset(level, role, queryFragment = '') {
    if (!this.manifest) return null;
    return this.manifest.assets.find(
      (a) => a.level === level && a.role === role &&
        (!queryFragment || (a.query || '').includes(queryFragment))
    ) || null;
  }

  /**
   * Load a GLB with fallback. `makeFallback` is a fn returning THREE.Object3D.
   * Manifest entries have downloaded:false / file:null, so this nearly always
   * resolves to the fallback — but the pipeline supports real models if
   * fetch_assets.py succeeds later.
   */
  async loadModel(entryOrUrl, makeFallback) {
    let url = null;
    if (typeof entryOrUrl === 'string') url = entryOrUrl;
    else if (entryOrUrl && entryOrUrl.downloaded && entryOrUrl.file) {
      url = `../assets/${entryOrUrl.file}`;
    }
    if (!url) return { object: makeFallback(), animations: [], isFallback: true };

    if (this.cache.has(url)) {
      const cached = this.cache.get(url);
      return { object: cached.scene.clone(true), animations: cached.animations, isFallback: false };
    }
    try {
      const gltf = await this._loadGLTF(url);
      // reject empty/corrupt files (0-byte placeholders exist in assets/)
      let hasMesh = false;
      gltf.scene.traverse((o) => { if (o.isMesh) hasMesh = true; });
      if (!hasMesh) throw new Error('empty model');
      this.cache.set(url, gltf);
      gltf.scene.traverse((o) => {
        if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
      });
      return { object: gltf.scene, animations: gltf.animations, isFallback: false };
    } catch (e) {
      console.warn(`[AssetLoader] model failed (${url}) — using fallback`, e.message || e);
      return { object: makeFallback(), animations: [], isFallback: true };
    }
  }

  _loadGLTF(url) {
    return new Promise((resolve, reject) => {
      this.gltfLoader.load(url, resolve, undefined, reject);
    });
  }

  // ---------- Procedural texture helpers ----------

  /** Generate a canvas texture with noise — used for ground/walls. */
  makeNoiseTexture(baseColor, noiseColor, size = 256, density = 900) {
    const key = `noise:${baseColor}:${noiseColor}:${size}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = noiseColor;
    for (let i = 0; i < density; i++) {
      ctx.globalAlpha = Math.random() * 0.25;
      const s = 1 + Math.random() * 3;
      ctx.fillRect(Math.random() * size, Math.random() * size, s, s);
    }
    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    this.cache.set(key, tex);
    return tex;
  }

  /** Radial soft particle sprite texture. */
  makeParticleTexture(color = '#ffffff') {
    const key = `particle:${color}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, color);
    g.addColorStop(0.4, color + 'aa');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    this.cache.set(key, tex);
    return tex;
  }

  /** Procedural gradient sky as CanvasTexture (equirect-ish vertical gradient). */
  makeSkyTexture(topColor, horizonColor, bottomColor, sunPos = null) {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, topColor);
    g.addColorStop(0.55, horizonColor);
    g.addColorStop(1, bottomColor);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 512);
    if (sunPos) {
      const sg = ctx.createRadialGradient(sunPos.x, sunPos.y, 4, sunPos.x, sunPos.y, 120);
      sg.addColorStop(0, 'rgba(255,252,230,1)');
      sg.addColorStop(0.15, 'rgba(255,240,190,0.9)');
      sg.addColorStop(1, 'rgba(255,240,190,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, 1024, 512);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
}

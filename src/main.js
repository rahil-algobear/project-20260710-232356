// main.js — entry point: boots the engine, owns the Game orchestrator + HUD,
// manages level flow, and wires the DOM menu buttons.
import * as THREE from 'three';

import { GameEngine } from './engine/GameEngine.js';
import { PhysicsWorld } from './engine/PhysicsWorld.js';
import { InputManager } from './engine/InputManager.js';
import { AudioManager } from './engine/AudioManager.js';
import { AssetLoader } from './engine/AssetLoader.js';
import { PlayerController } from './player/PlayerController.js';
import { PlayerStats } from './player/PlayerStats.js';
import { Level1 } from './levels/Level1.js';
import { Level2 } from './levels/Level2.js';
import { DebugHelper } from './utils/DebugHelper.js';
import { clamp, formatTime } from './utils/MathUtils.js';

const $ = (id) => document.getElementById(id);

// ---------------------------------------------------------------------------
// HUD — thin wrapper over the static markup in index.html.
// ---------------------------------------------------------------------------
class HUD {
  constructor(game) {
    this.game = game;
    this.root = $('hud');
    this.el = {
      health: $('health-fill'),
      stamina: $('stamina-fill'),
      weaponName: $('weapon-name'),
      ammoMag: $('ammo-mag'),
      ammoReserve: $('ammo-reserve'),
      levelName: $('level-name'),
      objective: $('objective'),
      waveTimer: $('wave-timer'),
      score: $('score'),
      kills: $('kills'),
      hitmarker: $('hitmarker'),
      vignette: $('damage-vignette'),
      interact: $('interact-prompt'),
      interactText: $('interact-text'),
      interactFill: $('interact-fill'),
      bossBar: $('boss-bar'),
      bossName: $('boss-name'),
      bossFill: $('boss-fill'),
      announce: $('announce'),
    };
    this.minimap = $('minimap');
    this.mmCtx = this.minimap.getContext('2d');

    this._announceTimer = 0;
    this._hitTimer = 0;
    this._dmgTimer = 0;
  }

  show() { this.root.classList.remove('hidden'); }
  hide() { this.root.classList.add('hidden'); }

  setLevelName(name) { this.el.levelName.textContent = name; }
  setObjective(text) { this.el.objective.textContent = `Objective: ${text}`; }

  announce(text, dur = 2, sticky = false) {
    this.el.announce.textContent = text;
    this.el.announce.classList.remove('hidden');
    this._announceTimer = sticky ? Infinity : dur;
  }
  hideAnnounce() {
    this._announceTimer = 0;
    this.el.announce.classList.add('hidden');
  }

  showWaveTimer() { this.el.waveTimer.classList.remove('hidden'); }
  hideWaveTimer() { this.el.waveTimer.classList.add('hidden'); }
  setWaveTimer(t) { this.el.waveTimer.textContent = `HORDE  ${formatTime(t)}`; }

  showInteract(prompt, frac) {
    this.el.interact.classList.remove('hidden');
    this.el.interactText.textContent = prompt;
    this.el.interactFill.style.width = `${clamp(frac, 0, 1) * 100}%`;
  }
  hideInteract() { this.el.interact.classList.add('hidden'); }

  showHitmarker(isHead) {
    this.el.hitmarker.classList.add('show');
    this.el.hitmarker.style.borderColor = isHead ? '#ffe14d' : '#ff4444';
    this._hitTimer = 0.12;
  }
  flashDamage() {
    this.el.vignette.style.opacity = '1';
    this._dmgTimer = 0.3;
  }

  updateBars() {
    const s = this.game.stats;
    this.el.health.style.width = `${clamp(s.health / s.maxHealth, 0, 1) * 100}%`;
    this.el.stamina.style.width = `${clamp(s.stamina / s.maxStamina, 0, 1) * 100}%`;
    this.el.score.textContent = `SCORE ${s.score}`;
    this.el.kills.textContent = `KILLS ${s.kills}`;
  }

  updateWeapon() {
    const p = this.game.player;
    if (!p) return;
    const def = p.currentWeaponDef();
    const inv = this.game.stats.weapons[p.currentWeapon];
    this.el.weaponName.textContent = def.name;
    this.el.ammoMag.textContent = p.mags[p.currentWeapon];
    this.el.ammoReserve.textContent = inv.reserve === Infinity ? '∞' : inv.reserve;
  }

  showBoss(enemy) {
    this.boss = enemy;
    this.el.bossBar.classList.remove('hidden');
    this.updateBoss(enemy);
  }
  updateBoss(enemy) {
    if (!enemy) return;
    this.el.bossName.textContent = `VERDANT PATRIARCH — PHASE ${enemy.phase}`;
    this.el.bossFill.style.width = `${clamp(enemy.health / enemy.maxHealth, 0, 1) * 100}%`;
  }
  hideBoss() {
    this.boss = null;
    this.el.bossBar.classList.add('hidden');
  }

  update(dt) {
    if (this._announceTimer !== Infinity && this._announceTimer > 0) {
      this._announceTimer -= dt;
      if (this._announceTimer <= 0) this.el.announce.classList.add('hidden');
    }
    if (this._hitTimer > 0) {
      this._hitTimer -= dt;
      if (this._hitTimer <= 0) this.el.hitmarker.classList.remove('show');
    }
    if (this._dmgTimer > 0) {
      this._dmgTimer -= dt;
      if (this._dmgTimer <= 0) this.el.vignette.style.opacity = '0';
    }
    this.updateBars();
    if (this.boss) this.updateBoss(this.boss);
    this._drawMinimap();
  }

  _drawMinimap() {
    const ctx = this.mmCtx;
    const W = this.minimap.width, H = this.minimap.height;
    const cx = W / 2, cy = H / 2;
    const range = 70;
    const scale = (W / 2) / range;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(8,16,24,0.55)';
    ctx.beginPath();
    ctx.arc(cx, cy, W / 2 - 1, 0, Math.PI * 2);
    ctx.fill();

    const p = this.game.player;
    const level = this.game.levels.current;
    if (!p || !level) return;
    const px = p.body.position.x, pz = p.body.position.z;

    // enemies
    for (const e of level.enemies) {
      if (e.dead || !e.object) continue;
      const dx = (e.object.position.x - px) * scale;
      const dz = (e.object.position.z - pz) * scale;
      if (dx * dx + dz * dz > (W / 2 - 3) * (W / 2 - 3)) continue;
      ctx.fillStyle = e.isBoss ? '#ff5aa0' : '#6bff7a';
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dz, e.isBoss ? 4 : 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // player arrow (points along yaw)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-p.yaw);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4, 5);
    ctx.lineTo(-4, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// Game — top-level orchestrator that every subsystem hangs off of.
// ---------------------------------------------------------------------------
class Game {
  constructor(container) {
    this.engine = new GameEngine(container);
    this.physics = new PhysicsWorld();
    this.input = new InputManager(this.engine.renderer.domElement);
    this.audio = new AudioManager();
    this.loader = new AssetLoader();
    this.stats = new PlayerStats();
    this.hud = new HUD(this);
    this.debug = new DebugHelper(this);

    this.player = null;
    this.effects = null;
    this.levels = { current: null, state: 'menu' };

    this.state = 'menu';       // 'menu' | 'playing' | 'gameover'
    this._currentLevelClass = Level1;
    this._loading = false;

    this.input.onLockChange = (locked) => this._onLockChange(locked);

    this.engine.onUpdate((dt, elapsed) => this._tick(dt, elapsed));
    this.engine.start();
  }

  _onLockChange(locked) {
    if (this.state !== 'playing') return;
    if (locked) {
      this.hud.hideAnnounce();
      this.input.lateUpdate(); // drop any input buffered while unlocked
    } else if (!this._loading) {
      this.hud.announce('PAUSED — CLICK TO RESUME', 0, true);
    }
  }

  _tick(dt, elapsed) {
    this.debug.update(dt);
    // Gameplay only advances while the player actually holds pointer-lock
    // control; otherwise the world freezes (menus, pause, "click to engage").
    if (this.state !== 'playing' || this._loading) return;
    if (!this.input.pointerLocked) return;
    if (!this.player || !this.levels.current) return;

    this.physics.step(dt);
    this.player.update(dt);
    this.levels.current.update(dt, elapsed);
    this.hud.update(dt);
    this.input.lateUpdate();
  }

  async loadLevel(LevelClass) {
    this._loading = true;
    this._currentLevelClass = LevelClass;

    if (this.player) { this.player.dispose(); this.player = null; }
    if (this.levels.current) { this.levels.current.dispose(); this.levels.current = null; }

    const level = new LevelClass(this);
    this.levels.current = level;
    this.levels.state = level.name;
    this.hud.setLevelName(level.name);

    await level.build();

    this.player = new PlayerController(this);
    const sp = level.getSpawnPoint();
    this.player.spawn(sp.pos, sp.yaw);

    this.hud.updateWeapon();
    this.hud.updateBars();
    this._loading = false;
  }

  async startGame() {
    if (this.state === 'playing') return;
    this.audio.unlock();
    this.stats.reset();
    this.state = 'playing';

    $('main-menu').classList.add('hidden');
    $('game-over').classList.add('hidden');
    this.hud.show();

    await this.loadLevel(Level1);
    this.input.lateUpdate(); // clear the click that started the game
    if (!this.input.pointerLocked) this.hud.announce('CLICK TO ENGAGE', 0, true);
  }

  onLevelComplete() {
    const idx = this.levels.current?.index ?? 1;
    if (idx < 2) {
      this.hud.announce('SECTOR CLEARED', 2.5);
      this.loadLevel(Level2);
    } else {
      this._showEnd(true);
    }
  }

  onPlayerDeath() {
    this._showEnd(false);
  }

  _showEnd(victory) {
    this.state = 'gameover';
    this.input.exitPointerLock();
    this.audio.stopMusic();
    this.hud.hide();

    const panel = $('game-over');
    panel.classList.toggle('victory', victory);
    $('gameover-title').textContent = victory ? 'OUTBREAK CONTAINED' : 'YOU DIED';
    $('gameover-sub').textContent = victory
      ? 'The Solaris counter-agent is synthesized. Marisol Bay can heal.'
      : 'The sun keeps shining on the dead.';
    $('gameover-stats').textContent =
      `Kills ${this.stats.kills}   •   Score ${this.stats.score}`;
    panel.classList.remove('hidden');
  }

  retry() {
    $('game-over').classList.add('hidden');
    this.audio.unlock();
    this.stats.reset();
    this.state = 'playing';
    this.hud.show();
    this.loadLevel(this._currentLevelClass);
    this.input.lateUpdate();
  }

  toMenu() {
    if (this.player) { this.player.dispose(); this.player = null; }
    if (this.levels.current) { this.levels.current.dispose(); this.levels.current = null; }
    this.audio.stopMusic();
    this.state = 'menu';
    this.levels.state = 'menu';
    this.hud.hide();
    $('game-over').classList.add('hidden');
    $('main-menu').classList.remove('hidden');
  }
}

// ---------------------------------------------------------------------------
// Bootstrap
// ---------------------------------------------------------------------------
const game = new Game($('app'));
window.__SHADOW_REALM__ = game; // handy for debugging

$('btn-start').addEventListener('click', () => game.startGame());
$('btn-retry').addEventListener('click', () => game.retry());
$('btn-menu').addEventListener('click', () => game.toMenu());

$('btn-controls').addEventListener('click', () => {
  $('controls-panel').classList.toggle('hidden');
});

// A click anywhere in the play field (re)acquires pointer lock. Because the
// button handlers above run first and flip state to 'playing', the very click
// that starts the game also locks the pointer — one click to engage.
window.addEventListener('click', () => {
  if (game.state === 'playing' && !game.input.pointerLocked) {
    game.input.requestPointerLock();
  }
});

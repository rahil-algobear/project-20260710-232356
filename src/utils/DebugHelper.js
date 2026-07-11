// DebugHelper.js — F3 debug overlay: fps, entity counts, player state
export class DebugHelper {
  constructor(game) {
    this.game = game;
    this.visible = false;
    this.el = document.createElement('div');
    this.el.id = 'debug-overlay';
    this.el.style.display = 'none';
    document.body.appendChild(this.el);
    this.frames = 0;
    this.fps = 0;
    this.accum = 0;
    window.addEventListener('keydown', (e) => {
      if (e.code === 'F3') {
        e.preventDefault();
        this.visible = !this.visible;
        this.el.style.display = this.visible ? 'block' : 'none';
      }
    });
  }

  update(dt) {
    this.frames++;
    this.accum += dt;
    if (this.accum >= 0.5) {
      this.fps = Math.round(this.frames / this.accum);
      this.frames = 0;
      this.accum = 0;
    }
    if (!this.visible) return;
    const g = this.game;
    const level = g.levels?.current;
    const p = g.player;
    const pos = p ? p.body.position : { x: 0, y: 0, z: 0 };
    const enemies = level ? level.enemies.length : 0;
    const alive = level ? level.enemies.filter((e) => !e.dead).length : 0;
    const draw = g.engine.renderer.info.render;
    this.el.textContent =
      `FPS       ${this.fps}\n` +
      `POS       ${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}, ${pos.z.toFixed(1)}\n` +
      `ENEMIES   ${alive}/${enemies}\n` +
      `BODIES    ${g.physics.world.bodies.length}\n` +
      `DRAWCALLS ${draw.calls}  TRIS ${draw.triangles}\n` +
      `STATE     ${g.levels ? g.levels.state : '-'}\n` +
      `SHADOW    ${p && level && level.isInShadow(p.object.position) ? 'yes' : 'no'}`;
  }
}

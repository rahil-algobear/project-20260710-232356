// InputManager.js — keyboard, mouse, pointer lock
export class InputManager {
  constructor(domElement) {
    this.dom = domElement;
    this.keys = new Set();          // currently held codes
    this.pressed = new Set();       // pressed this frame
    this.released = new Set();      // released this frame
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.mouseButtons = new Set();  // held buttons
    this.mousePressed = new Set();  // pressed this frame
    this.pointerLocked = false;
    this.enabled = true;
    this.onLockChange = null;       // callback(locked)

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      this.pressed.add(e.code);
      if (['Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      this.released.add(e.code);
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.pointerLocked || !this.enabled) return;
      this.mouseDX += e.movementX;
      this.mouseDY += e.movementY;
    });
    window.addEventListener('mousedown', (e) => {
      if (!this.enabled) return;
      this.mouseButtons.add(e.button);
      this.mousePressed.add(e.button);
    });
    window.addEventListener('mouseup', (e) => {
      this.mouseButtons.delete(e.button);
    });

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.dom;
      if (this.onLockChange) this.onLockChange(this.pointerLocked);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseButtons.clear();
    });
  }

  requestPointerLock() {
    if (!this.pointerLocked) this.dom.requestPointerLock();
  }

  exitPointerLock() {
    if (this.pointerLocked) document.exitPointerLock();
  }

  isDown(code)     { return this.keys.has(code); }
  wasPressed(code) { return this.pressed.has(code); }
  wasReleased(code){ return this.released.has(code); }
  isMouseDown(btn = 0)    { return this.mouseButtons.has(btn); }
  wasMousePressed(btn = 0){ return this.mousePressed.has(btn); }

  /** Get and consume mouse delta this frame. */
  consumeMouseDelta() {
    const d = { x: this.mouseDX, y: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return d;
  }

  /** Call at END of frame to clear per-frame sets. */
  lateUpdate() {
    this.pressed.clear();
    this.released.clear();
    this.mousePressed.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
  }
}

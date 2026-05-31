/**
 * Input — unifies keyboard, mouse (pointer-lock for camera), gamepad and touch
 * into a small action API.
 *
 *   input.move        -> {x, y}  movement intent in [-1,1] (camera-relative)
 *   input.look        -> {x, y}  camera delta this frame (consumed each frame)
 *   input.down(a)     -> boolean (held)
 *   input.pressed(a)  -> boolean (edge: went down this frame)
 *   input.released(a) -> boolean (edge: went up this frame)
 *   input.holdTime(a) -> seconds the action has been held
 *
 * Actions: sprint, dodge, light, heavy, lockon, nextTarget, prevTarget, mantra, interact
 */
const KEY_MAP = {
  KeyW: 'up', KeyS: 'down_', KeyA: 'left', KeyD: 'right',
  ArrowUp: 'up', ArrowDown: 'down_', ArrowLeft: 'left', ArrowRight: 'right',
  Space: 'dodge',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
  KeyF: 'lockon',
  KeyQ: 'prevTarget', KeyE: 'interact',
  KeyR: 'mantra',
};

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this._state = new Set();      // currently down actions
    this._prev = new Set();       // down actions last frame
    this._holdStart = new Map();  // action -> timestamp
    this._look = { x: 0, y: 0 };
    this._wheel = 0;
    this.pointerLocked = false;
    this.sensitivity = 0.0024;
    this._vMove = { x: 0, y: 0 };       // virtual stick (touch)
    this._vActionsQueued = new Set();   // one-shot touch actions

    this._bind();
  }

  _bind() {
    addEventListener('keydown', (e) => {
      const a = KEY_MAP[e.code];
      if (a) { this._set(a, true); e.preventDefault(); }
    });
    addEventListener('keyup', (e) => {
      const a = KEY_MAP[e.code];
      if (a) this._set(a, false);
    });

    // Mouse buttons
    this.canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) this._set('light', true);
      else if (e.button === 2) this._set('heavy', true);
      else if (e.button === 1) { this._set('lockon', true); e.preventDefault(); }
    });
    addEventListener('mouseup', (e) => {
      if (e.button === 0) this._set('light', false);
      else if (e.button === 2) this._set('heavy', false);
      else if (e.button === 1) this._set('lockon', false);
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // Mouse look via pointer lock
    addEventListener('mousemove', (e) => {
      if (this.pointerLocked) {
        this._look.x += e.movementX * this.sensitivity;
        this._look.y += e.movementY * this.sensitivity;
      }
    });
    addEventListener('wheel', (e) => { this._wheel += Math.sign(e.deltaY); }, { passive: true });

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
    });
  }

  requestPointerLock() {
    this.canvas.requestPointerLock?.();
  }

  _set(action, on) {
    if (on) {
      if (!this._state.has(action)) this._holdStart.set(action, performance.now() / 1000);
      this._state.add(action);
    } else {
      this._state.delete(action);
      this._holdStart.delete(action);
    }
  }

  // ---- Touch / virtual API (called by HUD) ----
  setVirtualMove(x, y) { this._vMove.x = x; this._vMove.y = y; }
  triggerVirtual(action) { this._vActionsQueued.add(action); }
  setVirtualHeld(action, on) { this._set(action, on); }

  // ---- Queries ----
  down(a) { return this._state.has(a); }
  pressed(a) { return this._state.has(a) && !this._prev.has(a); }
  released(a) { return !this._state.has(a) && this._prev.has(a); }
  holdTime(a) {
    const t = this._holdStart.get(a);
    return t == null ? 0 : (performance.now() / 1000 - t);
  }

  get look() {
    const l = { x: this._look.x, y: this._look.y };
    this._look.x = 0; this._look.y = 0;
    return l;
  }

  get wheel() { const w = this._wheel; this._wheel = 0; return w; }

  /** Raw directional intent from keyboard or touch (camera-relative resolution happens in Player). */
  get move() {
    let x = (this.down('right') ? 1 : 0) - (this.down('left') ? 1 : 0);
    let y = (this.down('down_') ? 1 : 0) - (this.down('up') ? 1 : 0);
    // touch stick overrides if active
    if (this._vMove.x !== 0 || this._vMove.y !== 0) { x = this._vMove.x; y = this._vMove.y; }
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  }

  /** Poll gamepad each frame and fold it into the action state + look. */
  _pollGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads && pads[0];
    if (!gp) return;
    const dead = 0.18;
    const ax = (i) => { const v = gp.axes[i] || 0; return Math.abs(v) < dead ? 0 : v; };

    // Move (left stick) — only if no keyboard/touch input present
    if (!this._vMove.x && !this._vMove.y &&
        !this.down('up') && !this.down('down_') && !this.down('left') && !this.down('right')) {
      const mx = ax(0), my = ax(1);
      if (mx || my) this._gamepadMove = { x: mx, y: my };
      else this._gamepadMove = null;
    } else this._gamepadMove = null;

    // Look (right stick)
    this._look.x += ax(2) * 0.045;
    this._look.y += ax(3) * 0.045;

    const btn = (i) => gp.buttons[i] && gp.buttons[i].pressed;
    this._gp('dodge', btn(0));
    this._gp('mantra', btn(1));
    this._gp('light', btn(2));
    this._gp('heavy', btn(3));
    this._gp('sprint', btn(10));      // L3
    this._gp('lockon', btn(11));      // R3
    this._gp('interact', btn(9) || btn(8));
    this._gp('nextTarget', btn(5));   // RB
    this._gp('prevTarget', btn(4));   // LB
  }

  _gp(action, on) {
    if (on) this._set(action, true);
    else if (this._gpHeld && this._gpHeld.has(action)) this._set(action, false);
    if (!this._gpHeld) this._gpHeld = new Set();
    if (on) this._gpHeld.add(action); else this._gpHeld.delete(action);
  }

  /** Called at the very start of each frame, before gameplay reads input. */
  beginFrame() {
    this._pollGamepad();
    // Fold queued one-shot touch actions: present for exactly this frame.
    for (const a of this._vActionsQueued) this._state.add(a);
    if (this._gamepadMove) { this._vMove.x = this._gamepadMove.x; this._vMove.y = this._gamepadMove.y; }
  }

  /** Called at the very end of each frame. */
  endFrame() {
    this._prev = new Set(this._state);
    // Clear one-shot touch actions after they've been observed.
    for (const a of this._vActionsQueued) this._state.delete(a);
    this._vActionsQueued.clear();
    if (this._gamepadMove) { this._vMove.x = 0; this._vMove.y = 0; }
  }
}

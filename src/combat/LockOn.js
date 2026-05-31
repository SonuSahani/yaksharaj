import * as THREE from 'three';

/**
 * LockOn — Soulslike target lock. Picks the best on-screen enemy in front of the
 * player, lets the player cycle targets, and drops lock when the target dies or
 * leaves range / line of sight.
 */
export class LockOn {
  constructor(camera) {
    this.camera = camera;
    this.target = null;
    this.maxRange = 30;
    this._proj = new THREE.Vector3();
  }

  get active() { return !!this.target; }

  toggle(playerPos, enemies) {
    if (this.target) { this.clear(); return; }
    this.target = this._best(playerPos, enemies);
  }

  clear() { this.target = null; }

  /** Cycle to the next valid target to the left/right of the current one. */
  cycle(dir, playerPos, enemies) {
    if (!this.target) { this.target = this._best(playerPos, enemies); return; }
    const candidates = this._candidates(playerPos, enemies)
      .filter((c) => c.enemy !== this.target)
      .sort((a, b) => a.screenX - b.screenX);
    if (candidates.length === 0) return;
    if (dir > 0) this.target = candidates[candidates.length - 1].enemy;
    else this.target = candidates[0].enemy;
  }

  _candidates(playerPos, enemies) {
    const out = [];
    for (const e of enemies) {
      if (!e.alive) continue;
      const d = e.position.distanceTo(playerPos);
      if (d > this.maxRange) continue;
      this._proj.copy(e.position).setY(e.position.y + 1).project(this.camera);
      if (this._proj.z > 1) continue; // behind camera
      out.push({ enemy: e, dist: d, screenX: this._proj.x, screenY: this._proj.y });
    }
    return out;
  }

  _best(playerPos, enemies) {
    const cands = this._candidates(playerPos, enemies);
    if (!cands.length) return null;
    // Prefer those near screen-center and close.
    cands.sort((a, b) => {
      const sa = Math.hypot(a.screenX, a.screenY) * 8 + a.dist;
      const sb = Math.hypot(b.screenX, b.screenY) * 8 + b.dist;
      return sa - sb;
    });
    return cands[0].enemy;
  }

  /** Called each frame; drops the lock if the target is gone or too far. */
  validate(playerPos) {
    if (!this.target) return;
    if (!this.target.alive || this.target.position.distanceTo(playerPos) > this.maxRange + 6) {
      this.clear();
    }
  }

  /** Screen-space position (px) of the lock reticle, or null. */
  screenPoint(width, height) {
    if (!this.target) return null;
    this._proj.copy(this.target.position).setY(this.target.position.y + 1.4).project(this.camera);
    if (this._proj.z > 1) return null;
    return {
      x: (this._proj.x * 0.5 + 0.5) * width,
      y: (-this._proj.y * 0.5 + 0.5) * height,
    };
  }
}

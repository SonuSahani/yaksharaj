/**
 * Time — delta-time clock with clamping and a global time-scale (for hit-stop,
 * slow-motion executions, and pause).
 */
export class Time {
  constructor() {
    this._last = performance.now() / 1000;
    this.delta = 0;        // seconds since last frame (scaled)
    this.unscaledDelta = 0;
    this.elapsed = 0;      // total scaled seconds
    this.scale = 1;        // 1 = normal, 0 = paused
    this._hitStop = 0;     // remaining real seconds of frozen time
  }

  /** Freeze the world briefly on impact (juice). */
  hitStop(seconds) {
    this._hitStop = Math.max(this._hitStop, seconds);
  }

  tick() {
    const now = performance.now() / 1000;
    let dt = now - this._last;
    this._last = now;
    // Clamp to avoid huge jumps after tab-out / breakpoints.
    if (dt > 0.1) dt = 0.1;
    this.unscaledDelta = dt;

    let scale = this.scale;
    if (this._hitStop > 0) {
      this._hitStop -= dt;
      scale = 0.001;
    }
    this.delta = dt * scale;
    this.elapsed += this.delta;
    return this.delta;
  }
}

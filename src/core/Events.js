/**
 * EventBus — tiny pub/sub used to decouple gameplay systems from UI and audio.
 * e.g. combat emits 'damage', 'enemyKilled', 'bossEngaged'; UI/Audio listen.
 */
export class EventBus {
  constructor() { this._map = new Map(); }

  on(type, fn) {
    if (!this._map.has(type)) this._map.set(type, new Set());
    this._map.get(type).add(fn);
    return () => this.off(type, fn);
  }

  off(type, fn) {
    const set = this._map.get(type);
    if (set) set.delete(fn);
  }

  emit(type, payload) {
    const set = this._map.get(type);
    if (!set) return;
    for (const fn of set) {
      try { fn(payload); }
      catch (e) { console.error(`[EventBus] handler for "${type}" threw`, e); }
    }
  }
}

// A shared singleton bus for convenience.
export const bus = new EventBus();

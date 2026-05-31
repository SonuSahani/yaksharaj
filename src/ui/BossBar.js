import { bus } from '../core/Events.js';

/**
 * BossBar — the bottom-of-screen health track that appears on boss engagement,
 * tracks HP, and fades out on victory (or when the player dies / leaves).
 */
export class BossBar {
  constructor() {
    this.el = document.getElementById('boss-bar');
    this.name = document.getElementById('boss-name');
    this.fill = document.getElementById('boss-fill');
    this._visible = false;

    bus.on('bossEngaged', (d) => this.show(d.name, d.title));
    bus.on('bossHp', (d) => this.setFrac(d.frac));
    bus.on('bossDefeated', (d) => this.victory(d.name));
  }

  show(name, title) {
    this.name.textContent = title ? `${name} — ${title}` : name;
    this.fill.style.width = '100%';
    this.el.classList.remove('hidden');
    this._visible = true;
  }

  setFrac(f) {
    if (!this._visible) return;
    this.fill.style.width = `${Math.max(0, Math.min(1, f)) * 100}%`;
  }

  victory(name) {
    this.setFrac(0);
    setTimeout(() => this.hide(), 900);
    bus.emit('toast', { text: 'VICTORY' });
  }

  hide() { this.el.classList.add('hidden'); this._visible = false; }
}

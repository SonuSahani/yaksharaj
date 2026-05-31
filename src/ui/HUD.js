import { bus } from '../core/Events.js';

/**
 * HUD — binds the DOM overlay to gameplay state: vitals bars, mantra/karma pills,
 * lock-on reticle, interaction prompt, transient toasts and floating damage
 * numbers. `project(worldVec3) -> {x,y}|null` is injected by the Game.
 */
export class HUD {
  constructor() {
    this.root = document.getElementById('hud');
    this.healthFill = document.getElementById('health-fill');
    this.healthLabel = document.getElementById('health-label');
    this.staminaFill = document.getElementById('stamina-fill');
    this.mantraCount = document.getElementById('mantra-count');
    this.karmaCount = document.getElementById('karma-count');
    this.weaponPill = document.getElementById('weapon-pill');
    this.reticle = document.getElementById('lockon-reticle');
    this.prompt = document.getElementById('interact-prompt');
    this.promptText = document.getElementById('interact-text');
    this.toastEl = document.getElementById('toast');
    this.project = null;
    this._toastTimer = 0;

    bus.on('damage', (e) => this._onDamage(e));
    bus.on('hud', (d) => this._patch(d));
    bus.on('toast', (d) => this.toast(d.text));
    bus.on('karma', (d) => { /* karma routed via Game -> player.addKarma -> hud patch */ });
  }

  show() { this.root.classList.remove('hidden'); }
  hide() { this.root.classList.add('hidden'); }

  _patch(d) {
    if (d.mantras != null) this.mantraCount.textContent = d.mantras;
    if (d.karma != null) this.karmaCount.textContent = d.karma;
    if (d.weapon != null) this.weaponPill.textContent = d.weapon;
  }

  update(player) {
    const s = player.stats;
    this.healthFill.style.transform = `scaleX(${Math.max(0, s.hpFrac)})`;
    this.staminaFill.style.transform = `scaleX(${Math.max(0, s.stamFrac)})`;
    this.healthLabel.textContent = `${Math.ceil(s.hp)} / ${s.hpMax}`;
    this.mantraCount.textContent = s.mantras;
    this.karmaCount.textContent = player.karma;
    // flash health bar low
    this.healthFill.style.filter = s.hpFrac < 0.25 ? 'brightness(1.5)' : 'none';
  }

  setReticle(point) {
    if (!point) { this.reticle.classList.add('hidden'); return; }
    this.reticle.classList.remove('hidden');
    this.reticle.style.left = point.x + 'px';
    this.reticle.style.top = point.y + 'px';
  }

  setPrompt(text) {
    if (!text) { this.prompt.classList.add('hidden'); return; }
    this.prompt.classList.remove('hidden');
    this.promptText.textContent = text;
  }

  toast(text) {
    if (!text) return;
    this.toastEl.textContent = text;
    this.toastEl.classList.remove('hidden');
    // retrigger animation
    this.toastEl.style.animation = 'none'; void this.toastEl.offsetWidth; this.toastEl.style.animation = '';
    this._toastTimer = 2.4;
  }

  _onDamage(e) {
    if (!this.project) return;
    const p = this.project(e.position);
    if (!p) return;
    const el = document.createElement('div');
    const isPlayer = e.bySource === 'enemy';
    el.textContent = isPlayer ? `-${e.amount}` : e.amount + (e.crit ? '!' : '');
    el.style.cssText = `position:fixed;left:${p.x}px;top:${p.y}px;pointer-events:none;z-index:23;
      font-weight:800;letter-spacing:0.04em;transform:translate(-50%,-50%);
      font-size:${e.crit ? 30 : 19}px;text-shadow:0 2px 6px #000;
      color:${isPlayer ? '#ff5a4a' : e.crit ? '#ffd24a' : '#f0e6d2'};
      transition:transform 0.7s ease-out, opacity 0.7s ease-out;`;
    document.body.appendChild(el);
    requestAnimationFrame(() => {
      el.style.transform = `translate(-50%, -${e.crit ? 70 : 48}px)`;
      el.style.opacity = '0';
    });
    setTimeout(() => el.remove(), 750);
  }

  tick(dt) {
    if (this._toastTimer > 0) {
      this._toastTimer -= dt;
      if (this._toastTimer <= 0) this.toastEl.classList.add('hidden');
    }
  }
}

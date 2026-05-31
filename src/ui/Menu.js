import { bus } from '../core/Events.js';

/**
 * Menu — title screen, controls panel, loading and death overlays. Bridges DOM
 * buttons to game lifecycle callbacks.
 */
export class Menu {
  constructor({ onStart, onRespawn }) {
    this.onStart = onStart;
    this.onRespawn = onRespawn;
    this.menu = document.getElementById('menu');
    this.loading = document.getElementById('loading');
    this.death = document.getElementById('death');
    this.deathFlavour = document.getElementById('death-flavour');

    document.getElementById('btn-start').addEventListener('click', () => this._start());
    document.getElementById('btn-controls').addEventListener('click', () => {
      document.getElementById('controls-panel').classList.toggle('hidden');
    });
    document.getElementById('btn-respawn').addEventListener('click', () => {
      this.death.classList.add('hidden');
      this.onRespawn?.();
    });

    bus.on('playerDied', () => this.showDeath());
  }

  hideLoading() { this.loading.classList.add('hidden'); }

  _start() {
    this.menu.classList.add('hidden');
    this.onStart?.();
  }

  showDeath() {
    const lines = [
      'The river remembers you. Rise again at the shrine.',
      'Karma is patient. Death is only a turning of the wheel.',
      'Your ashes scatter. The curse does not.',
      'You were not the first to fall here. You will not be the last.',
    ];
    this.deathFlavour.textContent = lines[Math.floor(Math.random() * lines.length)];
    // small delay so the death blow reads
    setTimeout(() => this.death.classList.remove('hidden'), 700);
  }
}

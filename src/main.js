/**
 * YAKSHARAJ — Ashes of the Shattered Age
 * Entry point. Instantiates the Game once the module graph is loaded.
 *
 * Three.js is provided by the import map in index.html (loaded from a CDN), so no
 * bundler or `npm install` is required — just serve this folder over HTTP.
 */
import { Game } from './core/Game.js';

function boot() {
  try {
    window.__YAKSHARAJ__ = new Game();
  } catch (err) {
    console.error('Failed to start YAKSHARAJ:', err);
    const loading = document.getElementById('loading');
    if (loading) {
      loading.innerHTML =
        `<div class="loading-inner"><div class="om">ॐ</div>
         <p style="color:#c8453a">The Shattered Age could not awaken.</p>
         <p style="font-size:12px;letter-spacing:0;text-transform:none;color:#9a8f7a">
         ${(err && err.message) || err}<br/>Open the browser console for details. Ensure you are serving over HTTP (not file://).</p></div>`;
    }
  }
}

if (document.readyState === 'loading') {
  addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

'use strict';

/* =========================================================
   CORPORATE — bootstrap
   ========================================================= */

(function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
  // If an older version is in control, reload once when the fresh worker takes over
  // so the user never gets stuck on stale CSS/JS after an update.
  if (navigator.serviceWorker.controller) {
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      location.reload();
    });
  }
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  });
})();

(function start() {
  try {
    bootUI();
  } catch (err) {
    console.error(err);
    const view = document.getElementById('view');
    if (view) {
      view.innerHTML = `<div class="card" style="margin-top:24px">
        <h2 style="margin-bottom:8px">The game failed to start</h2>
        <p class="small muted">${esc(err.message || String(err))}</p>
        <p class="small muted">Open the browser console for details, or reset your save from Settings &rarr; Reset everything.</p>
        <button class="btn danger mt-2" data-act="resetConfirm">Reset save</button>
      </div>`;
    }
  }
})();

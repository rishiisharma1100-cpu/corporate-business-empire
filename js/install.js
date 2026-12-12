'use strict';

/* =========================================================
   RISHI CORPORATE — installability helpers (PWA)
   ========================================================= */

(function () {
  let deferredPrompt = null;

  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
      || window.navigator.standalone === true;
  }
  function isHosted() {
    return location.protocol === 'https:'
      || location.hostname === 'localhost'
      || location.hostname === '127.0.0.1';
  }
  function publicLink() {
    if (!isHosted()) return '';
    const path = location.pathname.replace(/index\.html$/i, '');
    return location.origin + path;
  }
  function platform() {
    const ua = navigator.userAgent || '';
    if (/android/i.test(ua)) return 'android';
    if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
    if (/windows/i.test(ua)) return 'windows';
    if (/macintosh|mac os x/i.test(ua)) return 'mac';
    return 'other';
  }
  function downloadUrl() {
    // Permanent GitHub release asset: always serves the latest offline build as a file download.
    return 'https://github.com/rishiisharma1100-cpu/corporate-business-empire/releases/latest/download/Rishi-Corporate.html';
  }

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    document.dispatchEvent(new CustomEvent('zen:installready'));
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    if (typeof markInstalled === 'function') markInstalled();
  });

  window.addEventListener('load', () => {
    // Launched from the home screen / Start menu → treat as installed.
    if (isStandalone() && typeof state !== 'undefined' && typeof markInstalled === 'function') {
      markInstalled(true);
    }
  });

  async function promptInstall() {
    if (!deferredPrompt) return false;
    const ev = deferredPrompt;
    deferredPrompt = null;
    try { ev.prompt(); } catch (e) { return false; }
    try {
      const choice = await ev.userChoice;
      return choice && choice.outcome === 'accepted';
    } catch (e) {
      return false;
    }
  }

  window.AppInstall = {
    canPrompt: () => !!deferredPrompt,
    isStandalone,
    isHosted,
    publicLink,
    platform,
    downloadUrl,
    prompt: promptInstall
  };
})();

'use strict';

/* =========================================================
   RISHI CORPORATE — build a single-file offline copy
   Usage: node tools/build-offline.cjs
   Output: Rishi-Corporate.html (double-click to play)
   ========================================================= */

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

let html = read('index.html');
const css = read('styles.css');
const scripts = ['install.js', 'data.js', 'engine.js', 'views.js', 'ui.js', 'main.js'];

html = html.replace(/<link rel="stylesheet" href="styles\.css(\?[^"]*)?"\s*\/?>/, () => `<style>\n${css}\n</style>`);

// Strip things that only make sense on a hosted origin.
html = html.replace(/\s*<link rel="manifest"[^>]*>/, '');
html = html.replace(/\s*<link rel="apple-touch-icon"[^>]*>/, '');
html = html.replace(/\s*<link rel="icon" type="image\/png"[^>]*>/, '');

for (const file of scripts) {
  const src = read(path.join('js', file));
  const name = file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const tag = new RegExp(`<script src="js/${name}(\\?[^"]*)?"></script>`);
  if (!tag.test(html)) throw new Error('Script tag not found: ' + file);
  if (src.includes('</script')) throw new Error('Cannot inline script containing </script>: ' + file);
  html = html.replace(tag, () => `<script>\n${src}\n</script>`);
}

html = html.replace('<body>', '<body>\n  <script>window.ZEN_OFFLINE_FILE = true;</script>');

const out = path.join(root, 'Rishi-Corporate.html');
fs.writeFileSync(out, html, 'utf8');
const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`Built Rishi-Corporate.html (${kb} KB)`);

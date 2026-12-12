'use strict';

/* =========================================================
   CORPORATE — UI glue: navigation, rendering, modals, actions
   ========================================================= */

const ui = { view: 'overview', buyType: 'foodStore', buyRegion: HQ_REGION };
window.uiState = ui;

let lastModalFocus = null;
let modalHandlers = [];
let modalSeq = 0;

/* ---------------- toast ---------------- */
function toast(msg, type = 'good') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const div = document.createElement('div');
  div.className = 'toast ' + (type === 'bad' ? 'bad' : 'good');
  div.innerHTML = `<span class="t-ico">${type === 'bad' ? '⚠️' : '✅'}</span><span>${esc(msg)}</span>`;
  root.appendChild(div);
  setTimeout(() => {
    div.style.opacity = '0';
    div.style.transform = 'translateX(10px)';
    div.style.transition = 'all .25s ease';
    setTimeout(() => div.remove(), 260);
  }, 4200);
  while (root.children.length > 4) root.firstChild.remove();
}
window.toast = toast;

/* ---------------- modal ---------------- */
function openModal({ title, sub = '', body = '', actions = [], wide = false }) {
  const root = document.getElementById('modal-root');
  if (!root) return;
  lastModalFocus = document.activeElement;
  modalHandlers = actions.map(a => a.act);
  const modalId = 'modal-' + (++modalSeq);
  root.dataset.modalId = modalId;
  root.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" data-modal-id="${modalId}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="modal-head">
      <div><h2>${esc(title)}</h2>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}</div>
      <button class="modal-close" data-mact="close" aria-label="Close">×</button>
    </div>
    <div class="modal-body">${body}</div>
    ${actions.length ? `<div class="modal-actions">${actions.map((a, i) => `<button class="btn ${a.cls || ''}" data-mact="${i}">${esc(a.label)}</button>`).join('')}</div>` : ''}
  </div>`;
  modalHandlers.push(closeModal);
  root.classList.add('open');
  const firstInput = root.querySelector('input,textarea');
  if (firstInput) setTimeout(() => firstInput.focus(), 30);
}
function closeModal() {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.classList.remove('open');
  root.innerHTML = '';
  if (lastModalFocus && typeof lastModalFocus.focus === 'function') {
    try { lastModalFocus.focus(); } catch (e) { }
  }
}
function confirmModal(title, text, onYes, yesLabel = 'Confirm', cls = 'primary') {
  openModal({
    title,
    sub: 'This action cannot be undone.',
    body: `<p class="small muted">${text}</p>`,
    actions: [
      { label: 'Cancel', cls: 'ghost', act: () => { } },
      { label: yesLabel, cls, act: onYes }
    ]
  });
}

/* ---------------- header / ticker ---------------- */
function moneyExact(n) {
  if (!isFinite(n)) return '—';
  const abs = Math.abs(n);
  if (abs >= 1e21) return money(n);
  return (n < 0 ? '-$' : '$') + Math.round(abs).toLocaleString('en-US');
}

let lastHeaderCash = null;
let lastHeaderProfit = null;

function updateHeader() {
  const set = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
  const pulse = (el, cls) => {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  };
  set('h-company', esc(state.company));
  set('h-status', state.public ? 'Public' : 'Private');
  const statusEl = document.getElementById('h-status');
  if (statusEl) statusEl.className = 'badge' + (state.public ? ' public' : '');
  set('h-day', fmt(state.day, 0));
  set('h-cash', money(state.cash));
  set('h-networth', money(netWorth()));
  const cashEl = document.getElementById('h-cash');
  if (cashEl) {
    cashEl.title = moneyExact(state.cash) + (state.lastProfit ? ' · last tick ' + (state.lastProfit >= 0 ? '+' : '') + moneyExact(state.lastProfit) : '');
    if (lastHeaderCash !== null && Math.abs(state.cash - lastHeaderCash) > 0.005) pulse(cashEl, 'cash-pop');
  }
  lastHeaderCash = state.cash;
  const nwEl = document.getElementById('h-networth');
  if (nwEl) nwEl.title = moneyExact(netWorth());
  const profitEl = document.getElementById('h-profit');
  if (profitEl) {
    profitEl.textContent = (state.lastProfit >= 0 ? '+' : '') + money(state.lastProfit);
    profitEl.className = state.lastProfit >= 0 ? 'lime' : 'red';
    profitEl.title = (state.lastProfit >= 0 ? '+' : '') + moneyExact(state.lastProfit) + ' per tick';
    if (lastHeaderProfit !== null && Math.abs(state.lastProfit - lastHeaderProfit) > 0.005) pulse(profitEl, 'profit-pop');
  }
  lastHeaderProfit = state.lastProfit;
  const newsEl = document.getElementById('h-news');
  if (newsEl && state.news && state.news.effect) {
    newsEl.innerHTML = `<span class="news-label">MARKET NEWS</span>
      <span class="news-text">${esc(state.news.effect.text)}</span>
      <span class="news-effect">${esc(newsEffectText(state.news.effect))}</span>`;
  }
  updateCountdown();
}
function updateCountdown() {
  const speed = (state.settings && state.settings.speed) || 1;
  const span = TICK_MS / speed;
  const ms = Math.max(0, nextTickAt - Date.now());
  const el = document.getElementById('h-next');
  if (el) el.textContent = (ms / 1000).toFixed(ms < 1000 ? 1 : 0) + 's';
  const el2 = document.getElementById('settings-next');
  if (el2) el2.textContent = (ms / 1000).toFixed(1) + 's';
  const fill = document.getElementById('tickbar-fill');
  if (fill) fill.style.width = Math.min(100, Math.max(0, (1 - ms / span) * 100)).toFixed(2) + '%';
}

/* ---------------- sidebar ---------------- */
function renderSidebar() {
  const root = document.getElementById('sidebar');
  if (!root) return;
  root.innerHTML = NAV.map(sec => `<div class="side-section">
    <div class="side-label">${esc(sec.section)}</div>
    ${sec.items.map(it => {
      const tag = typeof it.tag === 'function' ? it.tag() : '';
      return `<button class="side-item ${ui.view === it.id ? 'active' : ''}" data-nav="${it.id}">
        <span class="side-icon">${it.icon}</span>
        <span class="side-text">${esc(it.label)}</span>
        ${tag ? `<span class="side-tag">${esc(tag)}</span>` : ''}
      </button>`;
    }).join('')}
  </div>`).join('');
}

/* ---------------- main render ---------------- */
function viewFromHash() {
  const id = (location.hash || '').replace(/^#\/?/, '').trim();
  return VIEWS[id] ? id : null;
}

function render(force = false) {
  updateHeader();
  renderSidebar();
  const ae = document.activeElement;
  if (!force && ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA') && document.getElementById('view')?.contains(ae)) {
    return;
  }
  const view = document.getElementById('view');
  if (!view) return;
  const fn = VIEWS[ui.view];
  if (!fn) { ui.view = 'overview'; return render(force); }
  const y = window.scrollY;
  view.innerHTML = fn();
  if (!force && Math.abs(window.scrollY - y) > 4) window.scrollTo(0, y);
}
window.render = render;

function applyNavigation(id) {
  if (!VIEWS[id]) id = 'overview';
  ui.view = id;
  const view = document.getElementById('view');
  if (view) view.classList.remove('view-enter');
  render(true);
  if (view) { void view.offsetWidth; view.classList.add('view-enter'); }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function navigate(id) {
  if (!VIEWS[id]) return;
  if (location.hash !== '#/' + id) {
    location.hash = '#/' + id;
    return;
  }
  applyNavigation(id);
}

window.addEventListener('hashchange', () => {
  const id = viewFromHash() || 'overview';
  if (id !== ui.view) applyNavigation(id);
});

/* ---------------- actions ---------------- */
function readQty(key) {
  const el = document.querySelector(`[data-qty-for="${key}"]`);
  const n = el ? Number(el.value) : 1;
  return Math.max(1, Math.floor(n || 1));
}
function bizName(uid) {
  const b = state.businesses.find(x => x.uid === uid);
  return b ? TYPE_BY_ID[b.typeId].name : 'Business';
}

const ACTIONS = {
  tick: () => { runTick(); },
  tick10: () => { for (let i = 0; i < 10; i++) runTick(true); save(); render(true); toast('Advanced 10 ticks.', 'good'); },
  selectType: ds => { ui.buyType = ds.type; render(true); },
  pickType: ds => { if (ui.buyType !== ds.type) { ui.buyType = ds.type; render(true); } },
  selectRegion: ds => { ui.buyRegion = ds.region; render(true); },
  buyBiz: ds => buyBusiness(ds.type, ds.region),
  upgradeBiz: ds => upgradeBusiness(ds.uid),
  sellBiz: ds => {
    const b = state.businesses.find(x => x.uid === ds.uid);
    if (!b) return;
    confirmModal('Sell this business?', `Sell ${bizName(ds.uid)} in ${regionName(b.region)} for ${money(sellValue(b))}? You recover 60% of invested capital.`, () => sellBusiness(ds.uid), 'Sell business', 'danger');
  },
  acceptContract: ds => acceptContract(ds.id),
  cancelContract: ds => {
    const c = state.contracts.active.find(x => x.id === ds.id);
    if (!c) return;
    confirmModal('Cancel this contract?', `Cancel the contract with ${c.buyer}. Missed units already on the books still count against you.`, () => cancelContract(ds.id), 'Cancel contract', 'danger');
  },
  buyStock: ds => buyStock(ds.id, readQty('stock-' + ds.id)),
  sellStock: ds => sellStock(ds.id, readQty('stock-' + ds.id)),
  goPublic: () => {
    if (state.public) return;
    const proceeds = netWorth() * 1.4 * 0.2;
    confirmModal('Take the group public?', `IPO at a 1.4× valuation. You sell 20% of the company and raise roughly ${money(proceeds)} in cash. Dividends will be paid from profit every tick.`, () => goPublic(), 'List the company');
  },
  bankBorrow: ds => bankBorrow(ds.pct),
  bankRepay: ds => bankRepay(ds.pct),
  bankSave: ds => bankSave(ds.pct),
  bankWithdraw: ds => bankWithdraw(ds.pct),
  buyResearch: ds => buyResearch(ds.id),
  buildProject: ds => buildProject(ds.id),
  foundSub: () => {
    const cost = Math.max(1000000, state.cash * 0.1);
    confirmModal('Found a new subsidiary?', `Seed a new subsidiary with ${money(cost)} cash. It will add value and profit to the group.`, () => foundSubsidiary(), 'Found subsidiary');
  },
  buySub: ds => buySubsidiary(ds.id),
  buyStake: ds => buyStake(ds.id),
  sellStake: ds => sellStake(ds.id),
  resolveInbox: ds => resolveInbox(ds.id, Number(ds.choice)),
  joinGroup: ds => joinGroup(ds.key),
  claimFree: () => claimFreeReward(),
  claimDaily: () => claimDaily(),
  shopBuy: ds => shopBuy(ds.item),
  sandbox: () => {
    confirmModal('Apply sandbox boost?', 'Adds $10,000,000,000,000 cash and unlocks every industry. Intended for testing.', () => sandboxBoost(), 'Apply boost');
  },
  saveNow: () => { save(); toast('Game saved.', 'good'); },
  setSpeed: ds => {
    const n = Number(ds.speed) || 1;
    state.settings.speed = n;
    nextTickAt = Date.now() + TICK_MS / n;
    save();
    render(true);
    toast(`Tick speed set to ${n}×.`, 'good');
  },
  rename: () => {
    openModal({
      title: 'Rename company',
      sub: 'Up to 12 characters. Letters, numbers and spaces.',
      body: `<label class="small muted" for="inp-rename">Company name</label>
        <input id="inp-rename" class="qty" style="width:100%;margin-top:6px;text-align:left;font-size:14px;padding:9px 10px" maxlength="12" value="${esc(state.company)}" />`,
      actions: [
        { label: 'Cancel', cls: 'ghost', act: () => { } },
        {
          label: 'Save name', cls: 'primary', act: () => {
            const el = document.getElementById('inp-rename');
            const name = (el ? el.value : '').trim().replace(/\s+/g, ' ').slice(0, 12);
            if (!name) { toast('Company name cannot be empty.', 'bad'); return; }
            state.company = name;
            save(); render(true);
            toast('Company renamed to ' + name + '.', 'good');
          }
        }
      ]
    });
  },
  exportSave: () => {
    save();
    const text = JSON.stringify(state);
    try {
      const link = document.createElement('a');
      link.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(text);
      link.download = `zen-corporate-save-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast('Save exported.', 'good');
    } catch (e) {
      openModal({ title: 'Your save', body: `<textarea class="qty" style="width:100%;height:220px;text-align:left;font-size:10px">${esc(text)}</textarea>` });
    }
  },
  importSave: () => {
    openModal({
      title: 'Import save',
      sub: 'Paste an exported save file. This replaces your current group.',
      body: `<textarea id="inp-import" class="qty" style="width:100%;height:200px;text-align:left;font-size:10px" placeholder="Paste JSON here…"></textarea>`,
      actions: [
        { label: 'Cancel', cls: 'ghost', act: () => { } },
        {
          label: 'Import & reload', cls: 'primary', act: () => {
            const el = document.getElementById('inp-import');
            try {
              const data = JSON.parse(el.value);
              if (!data || typeof data !== 'object' || !data.company) throw new Error('bad');
              localStorage.setItem(SAVE_KEY, JSON.stringify(data));
              saveBlocked = true;
              location.reload();
            } catch (e) {
              toast('That save file is not valid.', 'bad');
            }
          }
        }
      ]
    });
  },
  resetConfirm: () => {
    confirmModal('Reset everything?', 'All progress, cash and companies will be deleted from this browser. Export a backup first if you want to keep it.', () => resetGame(), 'Reset save', 'danger');
  },
  installApp: async () => {
    const A = window.AppInstall;
    if (!A) return;
    if (!A.canPrompt()) { ACTIONS.installGuide(); return; }
    const accepted = await A.prompt();
    if (accepted) {
      markInstalled();
      render(true);
    } else {
      toast('Install cancelled. Try again from the browser menu.', 'bad');
    }
  },
  installGuide: () => {
    const A = window.AppInstall || {};
    const link = A.publicLink ? A.publicLink() : '';
    const p = A.platform ? A.platform() : 'other';
    const row = (icon, title, steps) => `<div class="card tight" style="margin-bottom:8px">
      <div class="row" style="margin-bottom:6px"><span class="icon-square sm">${icon}</span><b class="small">${title}</b></div>
      <ol class="small muted" style="margin:0;padding-left:18px;display:grid;gap:3px">${steps.map(s => `<li>${s}</li>`).join('')}</ol>
    </div>`;
    openModal({
      title: 'Install Rishi Corporate',
      sub: 'One link for phone and laptop — installs like a real app and works offline.',
      wide: true,
      body: `
        ${link ? `<div class="notice small" style="word-break:break-all;margin-bottom:10px">🔗 <span>${esc(link)}</span></div>`
          : `<div class="notice warn small" style="margin-bottom:10px">Yeh local file se khula hai. Install ke liye game ko HTTPS link se kholna padta hai (GitHub Pages / Netlify). “Download game file” abhi bhi kaam karega.</div>`}
        ${row('🤖', 'Android', ['Link ko Chrome mein kholo.', 'Upar right ⋮ menu → “Add to Home screen” / “Install app”.', 'Confirm karo — icon home screen par aa jayega aur offline chalega.'])}
        ${row('🪟', 'Windows', ['Link ko Edge ya Chrome mein kholo.', 'Address bar ke install icon par click karo, ya ⋮ → Apps → “Install this site as an app”.', 'Start menu / taskbar par pin kar do.'])}
        ${row('🍎', 'iPhone / iPad', ['Link ko Safari mein kholo.', 'Share button dabao.', '“Add to Home Screen” choose karo.'])}
        <div class="notice small">Save progress har device par alag hota hai. Settings se save export/import kar sakte ho.</div>
      `,
      actions: [
        ...(A.canPrompt && A.canPrompt() ? [{ label: 'Install now', cls: 'primary', act: async () => { const ok = await A.prompt(); if (ok) { markInstalled(); render(true); } } }] : []),
        ...(link ? [{ label: 'Copy link', cls: 'ghost', act: () => copyText(link) }] : []),
        { label: 'Download game file', cls: 'ghost', act: () => { location.href = A.downloadUrl ? A.downloadUrl() : 'Rishi-Corporate.html'; } },
        { label: 'Close', cls: 'ghost', act: () => { } }
      ]
    });
  }
};

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Link copied.', 'good');
    return;
  } catch (e) { /* fall through */ }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); toast('Link copied.', 'good'); }
  catch (err) { toast('Copy failed — link select karke copy karo.', 'bad'); }
  ta.remove();
}

/* ---------------- event delegation ---------------- */
document.addEventListener('click', e => {
  const mact = e.target.closest('[data-mact]');
  if (mact) {
    if (mact.dataset.mact === 'close') { closeModal(); return; }
    const idx = Number(mact.dataset.mact);
    const fn = modalHandlers[idx];
    const root = document.getElementById('modal-root');
    const beforeId = root ? root.dataset.modalId : null;
    if (typeof fn === 'function') {
      try { fn(); } catch (err) { console.error(err); toast('Something went wrong.', 'bad'); }
    }
    // Only close if the handler did not open a different modal.
    const afterId = root ? root.dataset.modalId : null;
    if (afterId === beforeId && root && root.classList.contains('open')) closeModal();
    return;
  }
  if (e.target.id === 'modal-root') { closeModal(); return; }

  const nav = e.target.closest('[data-nav]');
  if (nav) { navigate(nav.dataset.nav); return; }

  const act = e.target.closest('[data-act]');
  if (act) {
    const fn = ACTIONS[act.dataset.act];
    if (typeof fn === 'function') {
      try { fn(act.dataset, act); } catch (err) { console.error(err); toast('Action failed: ' + err.message, 'bad'); }
    }
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
  if (e.key === 'Enter' && document.getElementById('modal-root')?.classList.contains('open')) {
    const inp = document.activeElement;
    if (inp && inp.id === 'inp-rename') {
      const saveBtn = [...document.querySelectorAll('#modal-root [data-mact]')].find(b => b.textContent.includes('Save name'));
      if (saveBtn) saveBtn.click();
    }
  }
});

/* ---------------- welcome / boot hooks ---------------- */
function showWelcome() {
  if (state.flags.welcomed) return;
  openModal({
    title: 'Welcome, CEO',
    sub: 'A quick tour of your new group.',
    body: `<div class="stack" style="gap:10px">
      <div class="notice">🏢 <span><b>Open businesses</b> in Asia-Pacific. Stores sell, factories produce, services earn flat profit.</span></div>
      <div class="notice">📦 <span><b>Sign wholesale contracts</b> to move surplus output at premium prices. Deliver 80%+ for a completion bonus.</span></div>
      <div class="notice">📈 <span><b>Research, subsidiaries, startups and stocks</b> compound your group net worth. Climb the global top 50.</span></div>
      <div class="notice warn">⏱️ <span>One tick every 10 seconds. Progress saves automatically in this browser.</span></div>
    </div>`,
    actions: [{
      label: 'Start building', cls: 'primary', act: () => {
        state.flags.welcomed = true;
        save();
        render(true);
      }
    }]
  });
}

function bootUI() {
  loadState();
  const initial = viewFromHash();
  if (initial) ui.view = initial;
  render(true);
  if (ui.view !== 'overview' && document.getElementById('view')) {
    const view = document.getElementById('view');
    view.classList.add('view-enter');
  }
  showWelcome();

  const loop = () => {
    if (Date.now() >= nextTickAt) {
      runTick();
      nextTickAt = Date.now() + TICK_MS / (state.settings.speed || 1);
      const fill = document.getElementById('tickbar-fill');
      if (fill) {
        fill.classList.remove('tick-done');
        void fill.offsetWidth;
        fill.classList.add('tick-done');
      }
    }
  };
  setInterval(loop, 120);
  setInterval(updateCountdown, 250);
  setInterval(() => { if (!document.hidden) save(); }, 15000);
  window.addEventListener('beforeunload', save);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save();
    else { updateCountdown(); render(true); }
  });
  window.stateReady = true;
}

window.bootUI = bootUI;

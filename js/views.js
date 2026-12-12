'use strict';

/* =========================================================
   CORPORATE — views (HTML renderers)
   ========================================================= */

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function vPill(text, cls = '') { return `<span class="pill ${cls}">${esc(text)}</span>`; }
function vBar(p, cls = '') {
  return `<div class="progress"><div class="bar-fill ${cls}" style="width:${clamp(p * 100, 0, 100).toFixed(1)}%"></div></div>`;
}
function vHead(eyebrow, title, sub, actions = '') {
  return `<div class="page-head">
    <div>
      <p class="eyebrow">${esc(eyebrow)}</p>
      <h1 class="page-title">${title}</h1>
      ${sub ? `<p class="page-sub">${sub}</p>` : ''}
    </div>
    ${actions ? `<div class="page-actions">${actions}</div>` : ''}
  </div>`;
}
function vKpi(label, value, delta = '', cls = '') {
  return `<div class="kpi">
    <div class="kpi-label">${esc(label)}</div>
    <div class="kpi-value ${cls}">${value}</div>
    ${delta ? `<div class="kpi-delta">${delta}</div>` : ''}
  </div>`;
}
function vEmpty(icon, text) {
  return `<div class="empty"><span class="big">${icon}</span>${esc(text)}</div>`;
}
function vCardHead(title, sub = '', right = '') {
  return `<div class="card-head"><div><p class="card-title">${esc(title)}</p>${sub ? `<p class="card-sub">${sub}</p>` : ''}</div>${right}</div>`;
}
function cooldownText() {
  const d = state.dailyBonusAt - Date.now();
  if (d <= 0) return 'Ready now';
  const h = Math.floor(d / 3600000), m = Math.floor((d % 3600000) / 60000);
  return `Ready in ${h}h ${m}m`;
}
function speedFactor() { return state.settings.speed || 1; }

/* ---------------- nav ---------------- */
const NAV = [
  {
    section: 'Group', items: [
      { id: 'overview', label: 'Overview', icon: '📊' },
      { id: 'businesses', label: 'Businesses', icon: '🏢', tag: () => `${state.businesses.length}/${businessSlots()}` },
      { id: 'industries', label: 'Supply Chain', icon: '🔗' },
      { id: 'contracts', label: 'Contracts', icon: '📦', tag: () => `${state.contracts.active.length}/${contractSlots()}` }
    ]
  },
  {
    section: 'Capital', items: [
      { id: 'market', label: 'Stock Market', icon: '📈' },
      { id: 'bank', label: 'Bank', icon: '🏦' },
      { id: 'finance', label: 'Financials', icon: '🧾' }
    ]
  },
  {
    section: 'Growth', items: [
      { id: 'research', label: 'R&D Lab', icon: '🔬' },
      { id: 'subsidiaries', label: 'Subsidiaries', icon: '🏛️', tag: () => `${state.subsidiaries.list.length}/${subsidiarySlots()}` },
      { id: 'startups', label: 'Startups', icon: '🚀', tag: () => `${state.startups.stakes.length}/${startupSlots()}` }
    ]
  },
  {
    section: 'Boardroom', items: [
      { id: 'board', label: 'Boardroom', icon: '👔', tag: () => (state.board.inbox.length ? '●' : '') },
      { id: 'leaderboard', label: 'Leaderboard', icon: '🏆' },
      { id: 'group', label: 'Group & Rewards', icon: '🎁' },
      { id: 'settings', label: 'Settings', icon: '⚙️' }
    ]
  }
];

/* =========================================================
   OVERVIEW
   ========================================================= */
function renderOverview() {
  const econ = forecast();
  const nw = netWorth();
  const rank = rankInfo();
  const profit = econ.net;
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning, CEO' : hour < 18 ? 'Good afternoon, CEO' : 'Good evening, CEO';
  const topIndustries = INDUSTRY_IDS
    .filter(id => econ.industries[id].revenue || econ.industries[id].cost || state.businesses.some(b => b.industry === id))
    .sort((a, b) => (econ.industries[b].profit) - (econ.industries[a].profit))
    .slice(0, 7);

  const industriesTable = topIndustries.length ? `
    <div class="table-wrap">
      <table>
        <thead><tr><th>Industry</th><th class="num">Production</th><th class="num">Capacity</th><th class="num">Profit / tick</th><th></th></tr></thead>
        <tbody>
        ${topIndustries.map(id => {
          const r = econ.industries[id];
          const st = industryStats(id);
          const util = st.production > 0 ? clamp(st.capacity / st.production, 0, 1) : 0;
          return `<tr>
            <td><div class="row"><span class="icon-square sm">${INDUSTRIES[id].icon}</span><div><div class="row-main">${esc(INDUSTRIES[id].name)}</div><div class="row-sub">${st.count} sites</div></div></div></td>
            <td class="num">${fmt(st.production, 0)}</td>
            <td class="num">${fmt(st.capacity, 0)}</td>
            <td class="num ${r.profit >= 0 ? 'lime' : 'red'}">${money(r.profit)}</td>
            <td class="num"><div style="width:70px">${vBar(util)}</div></td>
          </tr>`;
        }).join('')}
        </tbody>
      </table>
    </div>` : vEmpty('🏭', 'No businesses yet. Open your first site to start earning.');

  const offers = state.contracts.offers.slice(0, 3);
  const activeContracts = state.contracts.active;

  return `
  ${vHead('Group overview', `${greet.split(',')[0]}, <span class="thin">${esc(greet.split(', ')[1] || 'CEO')}</span>`,
    `You run <b>${esc(state.company)}</b> from Asia-Pacific HQ. Day ${state.day} of the fiscal year.`,
    `<button class="btn primary" data-nav="businesses">＋ Open a business</button>
     <button class="btn" data-nav="contracts">Review contracts</button>
     <button class="btn ghost" data-act="tick">Advance tick</button>`)}

  <div class="hero-strip ${rank.ranked ? 'glow' : ''}" style="margin-bottom:14px">
    <div class="hero-main">
      <div class="row" style="gap:8px;margin-bottom:4px">
        ${vPill(state.public ? 'Public company' : 'Private company', state.public ? 'lime' : '')}
        ${vPill('Asia-Pacific HQ', 'blue')}
        ${vPill(netWorthTitle(), 'amber')}
        ${state.vip ? vPill('VIP', 'lime') : ''}
        ${boardPerkActive() ? vPill('Board aligned', 'green') : ''}
      </div>
      <h2>${esc(state.company)} — Group net worth ${money(nw)}</h2>
      <p class="muted small">${rank.ranked ? `Global rank <b class="lime">#${rank.rank}</b> of 50+ groups.` : `Reach <b class="amber">${money(rank.threshold)}</b> group net worth to enter the top 50.`}
      Profit is <b class="${profit >= 0 ? 'lime' : 'red'}">${money(profit)}</b> per tick at a ${(econ.globalMult * 100).toFixed(0)}% group multiplier.</p>
    </div>
    <div class="mini-stats">
      <div class="mini-stat"><span>Contracts</span><b>${activeContracts.length} active</b></div>
      <div class="mini-stat"><span>Subsidiaries</span><b>${state.subsidiaries.list.length}</b></div>
      <div class="mini-stat"><span>Startup stakes</span><b>${state.startups.stakes.length}</b></div>
      <div class="mini-stat"><span>Research</span><b>${RESEARCH.reduce((s, r) => s + (state.research[r.id] || 0), 0)} lv</b></div>
    </div>
  </div>

  <div class="grid cols-5" style="margin-bottom:14px">
    ${vKpi('Group net worth', money(nw))}
    ${vKpi('Cash on hand', money(state.cash), `<span class="${state.cash >= 0 ? 'up' : 'down'}">${money(econ.net)} / tick</span>`)}
    ${vKpi('Profit / tick', money(profit), `${(taxRate() * 100).toFixed(1)}% effective tax`, profit >= 0 ? 'lime' : 'red')}
    ${vKpi('Brand & group boost', `×${econ.globalMult.toFixed(2)}`, `${groupPerkCount()}/3 group perks active`)}
    ${vKpi('Global rank', rank.ranked ? '#' + rank.rank : '—', rank.ranked ? 'Top 50 group' : `Need ${money(Math.max(0, rank.threshold - nw))}`, rank.ranked ? 'lime' : '')}
  </div>

  <div class="grid cols-3" style="align-items:start">
    <div class="card span-2">
      ${vCardHead('Operations by industry', 'Factory output feeds stores; surplus goes to wholesale.', `<button class="btn sm ghost" data-nav="industries">Supply chain →</button>`)}
      ${industriesTable}
      <div class="card-foot">Retail revenue ${money(econ.rev.retail)} · Wholesale ${money(econ.rev.wholesale)} · Contracts ${money(econ.rev.contracts)} · Services ${money(econ.rev.media + econ.rev.rent + econ.rev.services)}</div>
    </div>

    <div class="stack">
      <div class="card">
        ${vCardHead('Boardroom', state.board.inbox.length ? `${state.board.inbox.length} memo waiting` : 'All quiet for now', `<button class="btn sm ghost" data-nav="board">Open →</button>`)}
        <div class="stack" style="gap:8px">
          ${state.board.directors.map(d => `
            <div class="list-row" style="padding:6px 0">
              <div class="avatar ${d.color}">${esc(d.name.split(' ').map(x => x[0]).join(''))}</div>
              <div class="l-main">
                <div class="l-title">${esc(d.name)}</div>
                <div class="l-sub">${esc(d.role)} · mood ${Math.round(d.mood)}%</div>
              </div>
              ${vPill(d.mood >= 70 ? 'Happy' : d.mood >= 40 ? 'Wary' : 'Angry', d.mood >= 70 ? 'green' : d.mood >= 40 ? 'amber' : 'red')}
            </div>`).join('')}
        </div>
      </div>

      ${offers.length ? `<div class="card">
        ${vCardHead('Wholesale offers', `${offers.length} waiting for signature`)}
        <div class="stack" style="gap:8px">
          ${offers.map(o => `<div class="list-row" style="padding:6px 0">
            <span class="icon-square sm">${INDUSTRIES[o.industry].icon}</span>
            <div class="l-main"><div class="l-title">${esc(o.buyer)}</div><div class="l-sub">${fmt(o.unitsPerTick, 0)} ${esc(INDUSTRIES[o.industry].product)}/tick · ${o.ticks} ticks</div></div>
            <b class="mono small">${money(o.totalValue)}</b>
          </div>`).join('')}
        </div>
        <div class="mt-2"><button class="btn sm wide" data-nav="contracts">Sign a contract</button></div>
      </div>` : ''}

      <div class="card">
        ${vCardHead('Market news', `Active for ${state.news.ticksLeft} more ticks`)}
        <div class="notice" style="margin-bottom:8px">📰 <span>${esc(state.news.effect.text)}<br><b class="${newsIsGood() ? 'lime' : 'red'}">${esc(newsEffectText(state.news.effect))}</b></span></div>
        ${state.news.history.slice(1, 5).map(n => `<div class="news-item ${n.value >= 0 ? '' : 'neg'}"><span class="news-dot"></span><span>${esc(n.text)} <span class="dim">Day ${n.day}</span></span></div>`).join('')}
      </div>
    </div>
  </div>

  <div class="grid cols-2 mt-4">
    <div class="card">
      ${vCardHead('Recent activity', 'Last few events from your group')}
      <div class="stack" style="gap:0">
        ${state.log.slice(0, 8).map(l => `<div class="list-row" style="padding:6px 0"><span class="tag">D${l.day}</span><div class="l-main"><div class="l-title" style="font-weight:500">${esc(l.text)}</div></div></div>`).join('') || vEmpty('📝', 'Nothing has happened yet.')}
      </div>
    </div>
    <div class="card">
      ${vCardHead('Profit & loss snapshot', `Fiscal month ${state.books.month} · day ${state.books.day}/30`)}
      <div class="mini-stats" style="margin-bottom:10px">
        <div class="mini-stat"><span>Revenue (month)</span><b class="lime">${money(totalRev(state.books.cur))}</b></div>
        <div class="mini-stat"><span>Expenses</span><b class="red">${money(totalExp(state.books.cur))}</b></div>
        <div class="mini-stat"><span>Net</span><b>${money(totalRev(state.books.cur) - totalExp(state.books.cur))}</b></div>
      </div>
      ${vBar(totalRev(state.books.cur) > 0 ? (totalRev(state.books.cur) - totalExp(state.books.cur)) / totalRev(state.books.cur) : 0)}
      <div class="row between small muted mt-2"><span>Current margin</span><span>${totalRev(state.books.cur) > 0 ? (((totalRev(state.books.cur) - totalExp(state.books.cur)) / totalRev(state.books.cur)) * 100).toFixed(0) : 0}%</span></div>
      <div class="mt-2"><button class="btn sm ghost" data-nav="finance">Full financials →</button></div>
    </div>
  </div>`;
}

function newsIsGood() {
  const e = state.news.effect;
  if (!e) return true;
  if (e.kind === 'material') return e.value < 0;
  return e.value >= 0;
}
function newsEffectText(e) {
  if (!e) return '';
  if (e.kind === 'contract') return `${pct(e.value * 100, 0)} contract payouts`;
  if (e.kind === 'demand') return `${pct(e.value * 100, 0)} demand · ${industryName(e.industry)}${e.region ? ' · ' + regionName(e.region) : ''}`;
  if (e.kind === 'material') return `${pct(e.value * 100, 0)} material costs · ${industryName(e.industry)}`;
  if (e.kind === 'profit') return `${pct(e.value * 100, 0)} profits · ${industryName(e.industry)}`;
  return '';
}
function groupPerkCount() {
  return (state.group.joined ? 1 : 0) + (state.group.favorited ? 1 : 0) + (state.group.installed ? 1 : 0);
}
function netWorthTitle() {
  const nw = netWorth();
  if (nw >= 1e18) return 'Corporate Legend';
  if (nw >= 1e15) return 'Quadrillionaire';
  if (nw >= 1e12) return 'Trillionaire';
  if (nw >= 1e9) return 'Billionaire';
  if (nw >= 1e6) return 'Millionaire';
  return 'Startup Founder';
}

/* =========================================================
   BUSINESSES
   ========================================================= */
function estNet(t, regionId) {
  const r = REGIONS[regionId];
  const wage = t.wage * r.wage * 1.06;
  if (t.units) {
    const units = t.units * r.mult;
    const ind = INDUSTRIES[t.industry];
    // Factories sell surplus at wholesale (60% markup on material); stores sell at retail.
    if (t.kind === 'factory') return units * (materialCost(t.industry) * 0.6) - wage;
    return units * (ind.price - materialCost(t.industry) * 1.8) - wage;
  }
  return t.profit * r.mult - wage;
}

function renderBusinesses() {
  const ui = window.uiState || {};
  const regionId = ui.buyRegion || HQ_REGION;
  const typeId = ui.buyType || 'foodStore';
  const region = REGIONS[regionId];
  const selected = TYPE_BY_ID[typeId];
  const selectedCost = businessCost(typeId, regionId);
  const slotsFull = state.businesses.length >= businessSlots();
  const canBuy = !slotsFull && state.cash >= selectedCost && isIndustryUnlocked(selected.industry);

  const typeRows = TYPES.filter(t => isIndustryUnlocked(t.industry)).map(t => {
    const cost = businessCost(t.id, regionId);
    const net = estNet(t, regionId);
    const locked = !isIndustryUnlocked(t.industry);
    return `<tr class="pick-row ${typeId === t.id ? 'tr-active' : ''} ${locked ? 'unlock-lock' : ''}" data-act="pickType" data-type="${t.id}">
      <td>
        <div class="row">
          <span class="icon-square sm">${INDUSTRIES[t.industry].icon}</span>
          <div>
            <div class="row-main">${esc(t.name)}</div>
            <div class="row-sub">${esc(INDUSTRIES[t.industry].name)} · ${t.kind}${t.units ? '' : ' · service'}</div>
          </div>
        </div>
      </td>
      <td class="num">${money(cost)}</td>
      <td class="num hide-m">${t.units ? fmt(t.units * region.mult, 0) + '/t' : '—'}</td>
      <td class="num hide-m">${money(t.wage * region.wage)}</td>
      <td class="num ${net >= 0 ? 'lime' : 'red'}">${money(net)}</td>
      <td class="num"><button class="btn sm ${typeId === t.id ? 'primary' : ''}" data-act="selectType" data-type="${t.id}">${typeId === t.id ? '✓' : 'Select'}</button></td>
    </tr>`;
  }).join('');

  const owned = state.businesses;
  const ownedRows = owned.map(b => {
    const t = TYPE_BY_ID[b.typeId];
    const up = upgradeCost(b);
    const lvl = b.level;
    return `<tr>
      <td>
        <div class="row">
          <span class="icon-square sm">${INDUSTRIES[t.industry].icon}</span>
          <div>
            <div class="row-main">${esc(t.name)} <span class="tag">Lv ${lvl}</span></div>
            <div class="row-sub">${regionName(b.region)} · ${t.kind} · ${esc(INDUSTRIES[t.industry].name)}</div>
          </div>
        </div>
      </td>
      <td class="num">${t.units ? fmt(bizCapacity(b) || bizOutput(b), 0) + '/t' : money(serviceProfit(b))}</td>
      <td class="num hide-m">${money(bizWage(b))}</td>
      <td class="num hide-m">${money(b.invested)}</td>
      <td class="num"><button class="btn sm" data-act="upgradeBiz" data-uid="${b.uid}" ${state.cash < up ? 'disabled' : ''}>Upgrade · ${money(up)}</button></td>
      <td class="num"><button class="btn sm danger" data-act="sellBiz" data-uid="${b.uid}">Sell · ${money(sellValue(b))}</button></td>
    </tr>`;
  }).join('');

  return `
  ${vHead('Operations', 'Businesses', `Every site adds output, capacity or profit. Level them up for compounding returns.`,
    `<span class="pill">${state.businesses.length} / ${businessSlots()} slots</span>`)}
  <div class="card mb-4">
    ${vCardHead('Expand your group', 'Tap a row to select a business type, choose a region, then open the site.',
      `<div class="chip-bar">
        ${REGION_IDS.map(id => `<button class="chip ${id === regionId ? 'active' : ''}" data-act="selectRegion" data-region="${id}">${esc(REGIONS[id].name)}</button>`).join('')}
      </div>`)}
    <div class="table-wrap">
      <table>
        <thead><tr><th>Business type</th><th class="num">Cost (${esc(region.short)})</th><th class="num hide-m">Units / tick</th><th class="num hide-m">Wages</th><th class="num">Est. net / tick</th><th></th></tr></thead>
        <tbody>${typeRows}</tbody>
      </table>
    </div>
    <div class="row between mt-2" style="gap:12px;flex-wrap:wrap">
      <div class="small muted">
        Selected: <b>${esc(selected.name)}</b> in <b>${esc(region.name)}</b>
        · Region multiplier ×${region.mult.toFixed(2)}
        · build cost <b class="mono">${money(selectedCost)}</b>
      </div>
      <button class="btn primary" data-act="buyBiz" data-type="${typeId}" data-region="${regionId}"
        ${canBuy ? '' : 'disabled'}>
        Buy ${esc(selected.name)} — ${money(selectedCost)}
      </button>
    </div>
    ${selected.kind === 'factory' ? '<div class="small muted mt-2">🏭 Tip: factory output is sold at retail by your own stores — surplus goes to wholesale. Pair it with a store in the same industry for maximum profit.</div>' : ''}
    ${slotsFull ? '<div class="notice warn mt-2">All business slots are used. Research “Business Slots” in R&amp;D to expand.</div>' : ''}
    ${!isIndustryUnlocked(selected.industry) ? `<div class="notice warn mt-2">${esc(INDUSTRIES[selected.industry].name)} unlocks at ${money(INDUSTRY_UNLOCKS[selected.industry])} net worth.</div>` : ''}
  </div>

  <div class="card">
    ${vCardHead('Your sites', `${owned.length} businesses across ${new Set(owned.map(b => b.region)).size} regions`,
      `<span class="small muted">Invested ${money(owned.reduce((s, b) => s + b.invested, 0))}</span>`)}
    ${owned.length ? `<div class="table-wrap"><table>
      <thead><tr><th>Business</th><th class="num">Output / revenue</th><th class="num hide-m">Wages</th><th class="num hide-m">Invested</th><th class="num">Upgrade</th><th></th></tr></thead>
      <tbody>${ownedRows}</tbody>
    </table></div>` : vEmpty('🏢', 'No sites yet. Buy your first business above.')}
  </div>

  <div class="mobile-buy-bar">
    <div class="mbb-main">
      <div class="mbb-title">${esc(selected.name)} · ${esc(region.short)}</div>
      <div class="mbb-sub">${money(selectedCost)} · net ${money(estNet(selected, regionId))}/tick · ${state.businesses.length}/${businessSlots()} slots${selected.kind === 'factory' ? ' · feeds stores' : ''}${slotsFull ? ' · slots full' : (!canBuy && isIndustryUnlocked(selected.industry) ? ' · need cash' : '')}</div>
    </div>
    <button class="btn primary" data-act="buyBiz" data-type="${typeId}" data-region="${regionId}" ${canBuy ? '' : 'disabled'}>Buy</button>
  </div>`;
}

/* =========================================================
   INDUSTRIES / SUPPLY CHAIN
   ========================================================= */
function renderIndustries() {
  const econ = forecast();
  const rows = INDUSTRY_IDS.filter(id => state.businesses.some(b => b.industry === id) || econ.industries[id].revenue > 0);
  const cards = (rows.length ? rows : ['packagedFood']).map(id => {
    const ind = INDUSTRIES[id];
    const st = industryStats(id);
    const row = econ.industries[id];
    const util = st.production > 0 ? clamp(st.capacity / st.production, 0, 1) : 0;
    const unlocked = isIndustryUnlocked(id);
    return `<div class="card ${!unlocked ? 'unlock-lock' : ''}">
      ${vCardHead(`${ind.icon} ${ind.name}`, `${st.count} sites · ${ind.goods ? 'goods chain' : 'service business'}`)}
      ${ind.goods ? `
        <div class="grid cols-2" style="gap:10px;margin-bottom:10px">
          <div class="kpi"><div class="kpi-label">Factory output</div><div class="kpi-value sm">${fmt(st.production, 0)}</div><div class="kpi-delta">${st.factories.length} factories</div></div>
          <div class="kpi"><div class="kpi-label">Store capacity</div><div class="kpi-value sm">${fmt(st.capacity, 0)}</div><div class="kpi-delta">${st.stores.length} stores</div></div>
        </div>
        ${vBar(util, util > 1 ? 'amber' : '')}
        <div class="progress-row"><span>Capacity utilisation</span><span>${(util * 100).toFixed(0)}%</span></div>
        <div class="mini-stats mt-2">
          <div class="mini-stat"><span>Retail</span><b class="lime">${money(row.retailRev)}</b></div>
          <div class="mini-stat"><span>Contracts</span><b class="blue">${money(row.contractRevenue)}</b></div>
          <div class="mini-stat"><span>Wholesale</span><b>${money(row.wholesaleRev)}</b></div>
          <div class="mini-stat"><span>Net</span><b class="${row.profit >= 0 ? 'lime' : 'red'}">${money(row.profit)}</b></div>
        </div>
        <div class="notice mt-2 small">${row.surplus > 0.5
          ? `Buy more stores to absorb ${fmt(row.surplus, 0)} unsold units, or sign wholesale contracts to move surplus.`
          : 'All output is being sold through stores and contracts. Add factories to grow the chain.'}</div>
      ` : `
        <div class="mini-stats">
          <div class="mini-stat"><span>Sites</span><b>${st.count}</b></div>
          <div class="mini-stat"><span>Revenue</span><b class="lime">${money(row.revenue)}</b></div>
          <div class="mini-stat"><span>Wages</span><b class="red">${money(row.wages)}</b></div>
          <div class="mini-stat"><span>Net / tick</span><b class="${row.profit >= 0 ? 'lime' : 'red'}">${money(row.profit)}</b></div>
        </div>
        <div class="notice mt-2 small">${ind.goods === false && id === 'realEstate' ? 'Rent scales with the Arcology Cities megaproject.' : 'Service businesses earn a flat profit each tick, boosted by group multipliers and market news.'}</div>
      `}
      <div class="row between mt-2">
        <span class="small muted">Margin ${row.revenue > 0 ? ((row.profit / row.revenue) * 100).toFixed(0) : 0}% · ×${econ.globalMult.toFixed(2)} group mult.</span>
        <button class="btn sm" data-nav="businesses">Open sites →</button>
      </div>
      ${!unlocked ? `<div class="lock-msg mt-2">Unlocks at ${money(INDUSTRY_UNLOCKS[id])} group net worth.</div>` : ''}
    </div>`;
  }).join('');

  return `
  ${vHead('Vertical integration', 'Supply chain', 'Factories produce units, stores sell them, surplus goes to wholesale and contracts.')}
  <div class="card mb-4">
    ${vCardHead('How the chain works')}
    <div class="grid cols-3" style="gap:10px">
      <div class="kpi"><div class="kpi-label">1 · Factories</div><div class="kpi-value sm">Produce units</div><div class="kpi-delta">Material cost per unit applies.</div></div>
      <div class="kpi"><div class="kpi-label">2 · Stores</div><div class="kpi-value sm">Sell at retail</div><div class="kpi-delta">Capacity limits how many units you can sell.</div></div>
      <div class="kpi"><div class="kpi-label">3 · Wholesale</div><div class="kpi-value sm">Move surplus</div><div class="kpi-delta">Contracts pay above-market prices.</div></div>
    </div>
  </div>
  <div class="grid cols-2">${cards}</div>`;
}

/* =========================================================
   CONTRACTS
   ========================================================= */
function renderContracts() {
  const stats = allIndustryStats();
  const plan = planContracts(stats);
  const active = state.contracts.active;
  const offers = state.contracts.offers;

  const activeCards = active.map(c => {
    const st = stats[c.industry];
    const deliveredPct = clamp(c.delivered / Math.max(1, c.unitsTotal), 0, 1);
    const projPerTick = Math.min(c.unitsPerTick, st.production);
    const onTrack = projPerTick >= c.unitsPerTick * 0.95;
    return `<div class="card">
      ${vCardHead(`${INDUSTRIES[c.industry].icon} ${c.buyer}`, `${INDUSTRIES[c.industry].product} · ${money(c.price)}/unit`,
        `<span class="tag">${c.ticksLeft} ticks left</span>`)}
      <div class="mini-stats" style="margin-bottom:10px">
        <div class="mini-stat"><span>Delivered</span><b>${fmt(c.delivered, 0)} / ${fmt(c.unitsTotal, 0)}</b></div>
        <div class="mini-stat"><span>Required / tick</span><b class="${onTrack ? 'lime' : 'red'}">${fmt(c.unitsPerTick, 0)}</b></div>
        <div class="mini-stat"><span>Revenue so far</span><b class="lime">${money(c.revenue)}</b></div>
        <div class="mini-stat"><span>Contract value</span><b>${money(c.totalValue)}</b></div>
      </div>
      ${vBar(deliveredPct, onTrack ? '' : 'red')}
      <div class="progress-row"><span>${onTrack ? 'On track for completion bonus' : 'Output shortfall — penalty risk'}</span><span>${(deliveredPct * 100).toFixed(0)}%</span></div>
      ${!onTrack ? `<div class="notice bad mt-2 small">Your production covers only ${fmt(projPerTick, 0)} of ${fmt(c.unitsPerTick, 0)} required units per tick. Open factories in ${regionName(c.industry === 'energy' ? 'na' : HQ_REGION)}, upgrade them, or cancel the contract before penalties grow.</div>` : ''}
      <div class="row between mt-2">
        <span class="small muted">Missed ${fmt(c.missed, 0)} units · penalty ${money(c.penalty)}/unit</span>
        <button class="btn sm danger" data-act="cancelContract" data-id="${c.id}">Cancel</button>
      </div>
    </div>`;
  }).join('');

  const offerCards = offers.map(o => {
    const st = stats[o.industry] || { production: 0 };
    const enough = st.production >= o.unitsPerTick * 0.95;
    return `<div class="card">
      ${vCardHead(`${INDUSTRIES[o.industry].icon} ${o.buyer}`, `${fmt(o.unitsPerTick, 0)} ${INDUSTRIES[o.industry].product} / tick`,
        vPill(`expires in ${Math.max(0, o.expiresTick - state.tick)}t`, 'amber'))}
      <div class="mini-stats">
        <div class="mini-stat"><span>Price</span><b>${money(o.price)}</b></div>
        <div class="mini-stat"><span>Duration</span><b>${o.ticks} ticks</b></div>
        <div class="mini-stat"><span>Total value</span><b class="lime">${money(o.totalValue)}</b></div>
        <div class="mini-stat"><span>Completion bonus</span><b class="amber">${money(o.bonus)}</b></div>
      </div>
      <div class="notice ${enough ? '' : 'warn'} mt-2 small">
        ${enough ? `Your ${INDUSTRIES[o.industry].name} factories produce ${fmt(st.production, 0)} units/tick — enough to fulfil this contract.`
      : `You only produce ${fmt(st.production, 0)} units/tick. You'll miss units and pay ${money(o.penalty)} per missed unit.`}
      </div>
      <button class="btn primary wide mt-2" data-act="acceptContract" data-id="${o.id}"
        ${state.contracts.active.length >= contractSlots() ? 'disabled' : ''}>
        ${state.contracts.active.length >= contractSlots() ? 'Slots full' : 'Accept contract'}
      </button>
    </div>`;
  }).join('');

  const hasProduction = GOODS_INDUSTRIES.some(id => industryStats(id).production > 0);

  return `
  ${vHead('Wholesale', 'Contracts', 'Buyers offer fixed-price deals. Deliver on time for a 10% completion bonus.',
    `<span class="pill lime">${active.length} / ${contractSlots()} slots</span>`)}
  ${!hasProduction ? '<div class="notice warn mb-4 small">📦 Wholesale buyers only approach producers. Buy a <b>factory</b> (Businesses → Factories) and offers will start arriving automatically.</div>' : ''}
  <div class="grid cols-2">
    <div class="stack">
      <div class="row between"><h2>Active contracts</h2><span class="small muted">${active.length} running</span></div>
      ${active.length ? activeCards : `<div class="card">${vEmpty('📦', 'No active contracts. Accept one on the right.')}</div>`}
    </div>
    <div class="stack">
      <div class="row between"><h2>Open offers</h2><span class="small muted">refresh in ${Math.max(0, state.contracts.nextOffersTick - state.tick)} ticks</span></div>
      ${offers.length ? offerCards : `<div class="card">${vEmpty('📨', hasProduction ? 'No offers right now. New buyers arrive regularly.' : 'No offers yet — factory output needed first.')}</div>`}
    </div>
  </div>`;
}

/* =========================================================
   STOCK MARKET
   ========================================================= */
function portfolioCostValue() {
  return Object.values(state.portfolioCost || {}).reduce((s, v) => s + v, 0);
}

function renderMarket() {
  const rows = state.stocks.map(s => {
    const owned = state.portfolio[s.id] || 0;
    const value = owned * s.price;
    const chg = s.prev ? ((s.price / s.prev) - 1) * 100 : 0;
    return `<tr>
      <td><div class="row-main">${esc(s.ticker)}</div><div class="row-sub">${esc(s.name)}</div></td>
      <td><div class="row-sub">${esc(s.sector)}</div></td>
      <td class="num">${money(s.price, 2)}</td>
      <td class="num ${chg >= 0 ? 'stock-up' : 'stock-down'}">${pct(chg, 2)}</td>
      <td class="num">${owned ? fmt(owned, 0) : '—'}</td>
      <td class="num">${owned ? money(value) : '—'}</td>
      <td class="num">
        <div class="row" style="justify-content:flex-end;gap:4px">
          <input class="qty" type="number" min="1" step="1" value="1" data-qty-for="stock-${s.id}" aria-label="Quantity" />
          <button class="btn xs primary" data-act="buyStock" data-id="${s.id}">Buy</button>
          <button class="btn xs" data-act="sellStock" data-id="${s.id}" ${owned ? '' : 'disabled'}>Sell</button>
        </div>
      </td>
    </tr>`;
  }).join('');

  const portfolioVal = portfolioValue();
  const portfolioCost = portfolioCostValue();
  const portfolioPl = portfolioVal - portfolioCost;
  const pl = state.public ? state.sharePrice * state.sharesOutstanding : 0;

  return `
  ${vHead('Capital markets', 'Stock market', 'Trade shares or take your own group public. Dividends are paid every tick.',
    `<button class="btn ghost" data-act="goPublic" ${state.public ? 'disabled' : ''}>${state.public ? 'Listed' : 'IPO'}</button>`)}

  <div class="grid cols-4 mb-4">
    ${vKpi('Portfolio value', money(portfolioVal), `${portfolioPl >= 0 ? '+' : ''}${money(portfolioPl)} unrealised P&L`, portfolioPl >= 0 ? 'lime' : 'red')}
    ${vKpi('Cash', money(state.cash))}
    ${vKpi('Your share price', state.public ? money(state.sharePrice, 2) : '—', state.public ? 'Listed on the exchange' : 'IPO at $1.00B net worth')}
    ${vKpi('Market cap', state.public ? money(pl) : '—', state.public ? `${fmt(state.sharesOutstanding, 0)} shares` : '—')}
  </div>

  <div class="card mb-4">
    ${vCardHead('Listed companies', 'Prices move every tick; occasional shocks create opportunities.',
      `<span class="small muted">${state.public ? 'Your company pays dividends from profit' : 'IPO to unlock your own ticker'}</span>`)}
    <div class="table-wrap">
      <table>
        <thead><tr><th>Ticker</th><th>Sector</th><th class="num">Price</th><th class="num">Change</th><th class="num">Owned</th><th class="num">Value</th><th class="num">Trade</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </div>

  <div class="grid cols-2">
    <div class="card">
      ${vCardHead('Take the group public', 'Sell 20% of the company to outside investors for cash.')}
      ${state.public ? `
        <div class="mini-stats">
          <div class="mini-stat"><span>Your stake</span><b>80%</b></div>
          <div class="mini-stat"><span>Public float</span><b>20%</b></div>
          <div class="mini-stat"><span>Dividends / tick</span><b class="red">${money(state.sharePrice * state.sharesOutstanding * 0.0002)}</b></div>
        </div>
        <div class="notice mt-2 small">Your share price drifts with profit and net worth. Dividends are paid out of the profit line each tick.</div>
      ` : `
        <p class="small muted">Raise cash at a 1.4× net worth valuation. You need at least $1.00B group net worth.</p>
        ${vBar(clamp(netWorth() / 1e9, 0, 1))}
        <div class="progress-row"><span>${money(netWorth())} / $1.00B</span><span>${(clamp(netWorth() / 1e9, 0, 1) * 100).toFixed(0)}%</span></div>
        <button class="btn primary wide mt-2" data-act="goPublic" ${netWorth() < 1e9 ? 'disabled' : ''}>Complete IPO</button>
      `}
    </div>
    <div class="card">
      ${vCardHead('Holdings', 'Diversify outside your own industry.')}
      ${Object.keys(state.portfolio).length ? `<div class="stack" style="gap:0">
        ${Object.entries(state.portfolio).map(([id, qty]) => {
          const s = state.stocks.find(x => x.id === id);
          if (!s) return '';
          const basis = state.portfolioCost[id] || 0;
          const profit = qty * s.price - basis;
          return `<div class="list-row">
            <span class="icon-square sm">📄</span>
            <div class="l-main">
              <div class="l-title">${esc(s.ticker)} · ${esc(s.name)}</div>
              <div class="l-sub">${fmt(qty, 0)} shares · avg ${money(basis / Math.max(1, qty), 2)} · now ${money(s.price, 2)}</div>
            </div>
            <div style="text-align:right">
              <b class="mono small">${money(qty * s.price)}</b>
              <div class="tiny ${profit >= 0 ? 'lime' : 'red'}">${profit >= 0 ? '+' : ''}${money(profit)}</div>
            </div>
          </div>`;
        }).join('')}
      </div>` : vEmpty('📄', 'No stock holdings yet.')}
      <div class="card-foot">Dividend yield is shown per tick in the books under investment income.</div>
    </div>
  </div>`;
}

/* =========================================================
   BANK
   ========================================================= */
function renderBank() {
  const limit = netWorth() * 0.8;
  const used = state.bank.debt;
  const available = Math.max(0, limit - used);
  return `
  ${vHead('Treasury', 'Corporate bank', 'Borrow against group assets or park cash in savings.',
    `<span class="pill">Interest accrues every tick</span>`)}
  <div class="grid cols-4 mb-4">
    ${vKpi('Cash', money(state.cash))}
    ${vKpi('Debt', money(state.bank.debt), `${((state.bank.debt / Math.max(1, netWorth())) * 100).toFixed(0)}% leverage`, state.bank.debt ? 'red' : '')}
    ${vKpi('Credit available', money(available), `Limit ${money(limit)}`)}
    ${vKpi('Savings', money(state.bank.savings), '+0.24% APR', 'lime')}
  </div>

  <div class="grid cols-2">
    <div class="card">
      ${vCardHead('Credit line', 'Borrow against net worth at 0.08% per tick.')}
      ${vBar(limit > 0 ? used / limit : 0, 'amber')}
      <div class="progress-row"><span>Used ${money(used)}</span><span>Limit ${money(limit)}</span></div>
      <div class="btn-row mt-4">
        ${[10, 25, 50].map(p => `<button class="btn" data-act="bankBorrow" data-pct="${p}">Borrow ${p}%</button>`).join('')}
        <button class="btn primary" data-act="bankBorrow" data-pct="max">Borrow max</button>
      </div>
      <div class="divider"></div>
      <div class="btn-row">
        ${[10, 25, 50].map(p => `<button class="btn ghost" data-act="bankRepay" data-pct="${p}" ${used <= 0 ? 'disabled' : ''}>Repay ${p}%</button>`).join('')}
        <button class="btn ghost" data-act="bankRepay" data-pct="all" ${used <= 0 ? 'disabled' : ''}>Repay all</button>
      </div>
      <div class="notice warn mt-4 small">Debt interest is charged every tick. Defaulting is not possible — but leverage drags on profit and net worth.</div>
    </div>

    <div class="card">
      ${vCardHead('Savings account', '0.24% APR, paid into the books every tick.')}
      <div class="kpi-value">${money(state.bank.savings)}</div>
      <div class="kpi-delta">Interest / tick ≈ ${money(state.bank.savings * 0.0024 / 360, 4)}</div>
      <div class="divider"></div>
      <div class="btn-row">
        ${[10, 25, 50].map(p => `<button class="btn" data-act="bankSave" data-pct="${p}" ${state.cash <= 0 ? 'disabled' : ''}>Save ${p}%</button>`).join('')}
        <button class="btn primary" data-act="bankSave" data-pct="all" ${state.cash <= 0 ? 'disabled' : ''}>Save all</button>
      </div>
      <div class="btn-row mt-2">
        ${[10, 25, 50].map(p => `<button class="btn ghost" data-act="bankWithdraw" data-pct="${p}" ${state.bank.savings <= 0 ? 'disabled' : ''}>Withdraw ${p}%</button>`).join('')}
        <button class="btn ghost" data-act="bankWithdraw" data-pct="all" ${state.bank.savings <= 0 ? 'disabled' : ''}>Withdraw all</button>
      </div>
    </div>
  </div>`;
}

/* =========================================================
   FINANCIALS
   ========================================================= */
const REV_LABELS = { retail: 'Retail sales', wholesale: 'Wholesale surplus', contracts: 'Wholesale contracts', media: 'Media & advertising', rent: 'Real estate rent', services: 'Service revenue', investment: 'Investments & bonuses', subsidiaries: 'Subsidiary profit' };
const EXP_LABELS = { materials: 'Materials', stock: 'Bought-in stock', wages: 'Wages', upkeep: 'Upkeep', tax: 'Corporate tax', dividends: 'Shareholder dividends', interest: 'Debt interest', penalties: 'Contract penalties' };

function renderFinance() {
  const cur = state.books.cur, last = state.books.last;
  const curRev = totalRev(cur), curExp = totalExp(cur);
  const lastRev = totalRev(last), lastExp = totalExp(last);
  const revRows = REV_KEYS.map(k => `<tr>
      <td>${REV_LABELS[k]}</td>
      <td class="num">${money(cur.rev[k])}</td>
      <td class="num muted">${money(last.rev[k])}</td>
      <td class="num" style="width:26%"><div class="progress thin"><div class="bar-fill" style="width:${curRev > 0 ? (cur.rev[k] / curRev * 100) : 0}%"></div></div></td>
    </tr>`).join('');
  const expRows = EXP_KEYS.map(k => `<tr>
      <td>${EXP_LABELS[k]}</td>
      <td class="num">${money(cur.exp[k])}</td>
      <td class="num muted">${money(last.exp[k])}</td>
      <td class="num" style="width:26%"><div class="progress thin"><div class="bar-fill red" style="width:${curExp > 0 ? (cur.exp[k] / curExp * 100) : 0}%"></div></div></td>
    </tr>`).join('');
  const lifRev = totalRev(state.lifetime), lifExp = totalExp(state.lifetime);

  return `
  ${vHead('Accounting', 'Financials', `Fiscal month ${state.books.month} · day ${state.books.day} of 30. Previous month is shown for comparison.`,
    `<span class="pill ${curRev - curExp >= 0 ? 'lime' : 'red'}">Net ${money(curRev - curExp)}</span>`)}

  <div class="grid cols-4 mb-4">
    ${vKpi('Revenue this month', money(curRev), `Last month ${money(lastRev)}`, 'lime')}
    ${vKpi('Expenses this month', money(curExp), `Last month ${money(lastExp)}`, 'red')}
    ${vKpi('Gross profit', money(curRev - curExp), 'Before tax adjustment')}
    ${vKpi('Lifetime net', money(lifRev - lifExp), `${fmt(state.stats.totalTicks, 0)} ticks played`)}
  </div>

  <div class="grid cols-2">
    <div class="card">
      ${vCardHead('Revenue', `Month ${state.books.month} vs month ${Math.max(1, state.books.month - 1)}`)}
      <div class="table-wrap"><table>
        <thead><tr><th>Source</th><th class="num">This month</th><th class="num">Last month</th><th></th></tr></thead>
        <tbody>${revRows}<tr class="tfoot"><td>Total revenue</td><td class="num lime">${money(curRev)}</td><td class="num muted">${money(lastRev)}</td><td></td></tr></tbody>
      </table></div>
    </div>
    <div class="card">
      ${vCardHead('Expenses', `Effective tax rate ${(taxRate() * 100).toFixed(1)}%`)}
      <div class="table-wrap"><table>
        <thead><tr><th>Cost</th><th class="num">This month</th><th class="num">Last month</th><th></th></tr></thead>
        <tbody>${expRows}<tr class="tfoot"><td>Total expenses</td><td class="num red">${money(curExp)}</td><td class="num muted">${money(lastExp)}</td><td></td></tr></tbody>
      </table></div>
    </div>
  </div>

  <div class="card mt-4">
    ${vCardHead('Monthly summary')}
    <div class="grid cols-4">
      ${vKpi('Gross', money(curRev - curExp))}
      ${vKpi('Tax provision', money(state.books.cur.exp.tax || 0), 'Paid from operating profit')}
      ${vKpi('Net result', money(curRev - curExp), curRev - curExp >= 0 ? 'Profitable month' : 'Loss-making month', curRev - curExp >= 0 ? 'lime' : 'red')}
      ${vKpi('Lifetime revenue', money(lifRev), `${state.stats.contractsDone} contracts completed`)}
    </div>
  </div>`;
}

/* =========================================================
   RESEARCH / MEGAPROJECTS
   ========================================================= */
function renderResearch() {
  const researchCards = RESEARCH.map(r => {
    const lvl = state.research[r.id] || 0;
    const cost = r.base * Math.pow(r.mult, lvl);
    const maxed = lvl >= r.max;
    return `<div class="card ${maxed ? 'glow' : ''}">
      ${vCardHead(`${r.icon} ${r.name}`, r.desc, `<span class="tag">Lv ${lvl}/${r.max}</span>`)}
      <div class="project-levels mb-2">${Array.from({ length: r.max }, (_, i) => `<span class="lvl-pip ${i < lvl ? 'on' : ''}"></span>`).join('')}</div>
      <div class="row between">
        <span class="small muted">${maxed ? 'Fully researched' : 'Next level cost'}</span>
        <b class="mono small">${maxed ? '—' : money(cost)}</b>
      </div>
      ${maxed ? '<div class="notice mt-2 small">All levels complete.</div>'
        : `<button class="btn wide mt-2 ${state.cash >= cost ? 'primary' : ''}" data-act="buyResearch" data-id="${r.id}" ${state.cash < cost ? 'disabled' : ''}>Research level ${lvl + 1}</button>`}
    </div>`;
  }).join('');

  const projectCards = PROJECTS.map(p => {
    const lvl = state.megaprojects[p.id] || 0;
    const cost = lvl < 3 ? p.costs[lvl] : 0;
    return `<div class="card ${lvl >= 3 ? 'glow' : ''}">
      ${vCardHead(`${p.icon} ${p.name}`, p.desc, vPill(lvl >= 3 ? 'Complete' : `Lv ${lvl}/3`, lvl >= 3 ? 'lime' : ''))}
      <div class="project-levels mb-2">${[1, 2, 3].map(i => `<span class="lvl-pip ${i <= lvl ? 'on' : ''}"></span>`).join('')}</div>
      <div class="mini-stats mb-2">
        <div class="mini-stat"><span>Now</span><b>${p.now}</b></div>
        <div class="mini-stat"><span>Next</span><b class="lime">${p.next}</b></div>
      </div>
      ${lvl >= 3 ? '<div class="notice small">Megaproject delivered. Legacy +3 in total from this project.</div>'
        : `<button class="btn wide ${state.cash >= cost ? 'primary' : ''}" data-act="buildProject" data-id="${p.id}" ${state.cash < cost ? 'disabled' : ''}>Build stage ${lvl + 1} — ${money(cost)}</button>`}
    </div>`;
  }).join('');

  return `
  ${vHead('Innovation', 'R&D lab', 'Research compounds every site. Megaprojects reshape the whole group.',
    `<span class="pill">Legacy level ${state.legacy} · +${(state.legacy * 2).toFixed(0)}% income</span>`)}
  <div class="grid cols-4">${researchCards}</div>
  <div class="mt-6 row between"><div><h2>Megaprojects</h2><p class="page-sub">Multi-stage builds that change the rules for your empire.</p></div></div>
  <div class="grid cols-4 mt-2">${projectCards}</div>`;
}

/* =========================================================
   SUBSIDIARIES
   ========================================================= */
function renderSubsidiaries() {
  const nw = netWorth();
  const slots = subsidiarySlots();
  const nextAt = state.subsidiaries.nextSlotNetWorth;
  const offers = state.subsidiaries.offers;

  const owned = state.subsidiaries.list.map(s => `<tr>
      <td><div class="row-main">${esc(s.name)}</div><div class="row-sub">${esc(industryName(s.industry))} · ${regionName(s.region)}</div></td>
      <td class="num">${money(s.value)}</td>
      <td class="num lime">${money(s.profit)}</td>
      <td class="num">${money(s.value * 0.012)}</td>
      <td class="num"><span class="tag">Day ${s.foundedDay}</span></td>
    </tr>`).join('');

  const offerCards = offers.map(o => `<div class="card">
      ${vCardHead(`${INDUSTRIES[o.industry].icon} ${o.name}`, `${industryName(o.industry)} · ${regionName(o.region)}`,
        vPill(`expires ${Math.max(0, o.expiresTick - state.tick)}t`, 'amber'))}
      <div class="mini-stats">
        <div class="mini-stat"><span>Price</span><b>${money(o.price)}</b></div>
        <div class="mini-stat"><span>Profit / tick</span><b class="lime">${money(o.profit)}</b></div>
        <div class="mini-stat"><span>Payback</span><b>${(o.price / Math.max(1, o.profit)).toFixed(0)} ticks</b></div>
      </div>
      <button class="btn primary wide mt-2" data-act="buySub" data-id="${o.id}"
        ${state.cash < o.price || state.subsidiaries.list.length >= slots ? 'disabled' : ''}>Acquire for ${money(o.price)}</button>
    </div>`).join('');

  return `
  ${vHead('Mergers & acquisitions', 'Subsidiaries', 'Buy or found companies that add their own profit and value to the group.')}
  <div class="grid cols-4 mb-4">
    ${vKpi('Subsidiaries', `${state.subsidiaries.list.length} / ${slots}`)}
    ${vKpi('Combined value', money(subisidiaryTotalValue()), 'Counts toward net worth')}
    ${vKpi('Subsidiary profit', money(subisidiaryTotalProfit()), 'Per tick, before multipliers', 'lime')}
    ${vKpi('Next slot', `+1 at ${money(nextAt)}`, `${((nw / nextAt) * 100).toFixed(0)}% of milestone`)}
  </div>

  <div class="card mb-4">
    ${vCardHead('Group structure', 'Founded and acquired subsidiaries.',
      `<button class="btn primary sm" data-act="foundSub" ${state.subsidiaries.list.length >= slots || state.cash < Math.max(1000000, state.cash * 0.1) ? 'disabled' : ''}>Found subsidiary — ${money(Math.max(1000000, state.cash * 0.1))}</button>`)}
    ${state.subsidiaries.list.length ? `<div class="table-wrap"><table>
      <thead><tr><th>Company</th><th class="num">Value</th><th class="num">Profit / tick</th><th class="num">Founded with</th><th></th></tr></thead>
      <tbody>${owned}</tbody></table></div>` : vEmpty('🏛️', 'No subsidiaries yet. Found one or acquire from the offers below.')}
  </div>

  <div class="row between mb-2"><h2>Acquisition offers</h2><span class="small muted">Refresh in ${Math.max(0, state.subsidiaries.nextOfferTick - state.tick)} ticks</span></div>
  <div class="grid cols-3">${offers.length ? offerCards : `<div class="card span-3">${vEmpty('📨', 'No acquisition targets right now.')}</div>`}</div>`;
}
function subisidiaryTotalValue() { return state.subsidiaries.list.reduce((s, x) => s + x.value, 0); }
function subisidiaryTotalProfit() { return state.subsidiaries.list.reduce((s, x) => s + x.profit, 0); }

/* =========================================================
   STARTUPS
   ========================================================= */
function renderStartups() {
  const pitches = state.startups.pitches;
  const stakes = state.startups.stakes;
  const pitchCards = pitches.map(p => `<div class="card">
      ${vCardHead(`${INDUSTRIES[p.industry].icon} ${p.name}`, `${industryName(p.industry)} · seed round`, vPill(`${Math.max(0, p.expiresTick - state.tick)}t left`, 'amber'))}
      <div class="mini-stats">
        <div class="mini-stat"><span>Ticket</span><b>${money(p.cost)}</b></div>
        <div class="mini-stat"><span>Target multiple</span><b class="lime">${p.multiple.toFixed(2)}×</b></div>
        <div class="mini-stat"><span>Time to IPO</span><b>${p.ipoTicks} ticks</b></div>
      </div>
      <div class="notice mt-2 small">Payout: seed + multiple, plus +10% partnership bonus. Owning 15+ ${industryName(p.industry)} businesses raises the bonus to +20%.</div>
      <button class="btn primary wide mt-2" data-act="buyStake" data-id="${p.id}"
        ${state.cash < p.cost || stakes.length >= startupSlots() ? 'disabled' : ''}>Invest ${money(p.cost)}</button>
    </div>`).join('');

  const stakeRows = stakes.map(s => {
    const progress = s.ipoTicks ? clamp(1 - s.ticksLeft / s.ipoTicks, 0, 1) : 0;
    const current = s.invested + (s.invested * s.multiple - s.invested) * progress;
    return `<tr>
      <td><div class="row-main">${esc(s.name)}</div><div class="row-sub">${esc(industryName(s.industry))}</div></td>
      <td class="num">${money(s.invested)}</td>
      <td class="num lime">${money(current)}</td>
      <td class="num">${Math.max(0, s.ticksLeft)}t</td>
      <td style="width:18%">${vBar(progress)}</td>
      <td class="num"><button class="btn xs" data-act="sellStake" data-id="${s.id}">Sell early · ${money(current * 0.9)}</button></td>
    </tr>`;
  }).join('');

  return `
  ${vHead('Venture desk', 'Startups', 'Back founders early. Stakes pay out when the startup IPOs.',
    `<span class="pill lime">${stakes.length} / ${startupSlots()} slots</span>`)}
  <div class="grid cols-3 mb-4">
    ${vKpi('Stakes active', `${stakes.length} / ${startupSlots()}`)}
    ${vKpi('Capital deployed', money(stakes.reduce((s, x) => s + x.invested, 0)))}
    ${vKpi('Realised returns', money(state.startups.earned || 0), 'Lifetime payouts', 'lime')}
  </div>

  <div class="row between mb-2"><h2>Open pitches</h2><span class="small muted">Refresh in ${Math.max(0, state.startups.nextPitchTick - state.tick)} ticks</span></div>
  <div class="grid cols-3 mb-4">${pitches.length ? pitchCards : `<div class="card span-3">${vEmpty('📨', 'No pitches right now.')}</div>`}</div>

  <div class="card">
    ${vCardHead('Your portfolio', 'Sell early for 90% of current value, or wait for the IPO.')}
    ${stakes.length ? `<div class="table-wrap"><table>
      <thead><tr><th>Startup</th><th class="num">Invested</th><th class="num">Current value</th><th class="num">IPO in</th><th></th><th></th></tr></thead>
      <tbody>${stakeRows}</tbody></table></div>` : vEmpty('🚀', 'No active stakes.')}
  </div>`;
}

/* =========================================================
   BOARDROOM
   ========================================================= */
function renderBoard() {
  const directors = state.board.directors.map(d => {
    const prog = requestProgress(d);
    const reward = Math.max(0, state.lastProfit) * 0.5;
    return `<div class="card director">
      <div class="director-top">
        <div class="avatar ${d.color}">${esc(d.name.split(' ').map(x => x[0]).join(''))}</div>
        <div style="min-width:0;flex:1">
          <div class="strong small">${esc(d.name)}</div>
          <div class="small muted">${esc(d.role)}</div>
        </div>
        ${vPill(d.mood >= 70 ? 'Happy' : d.mood >= 40 ? 'Wary' : 'Angry', d.mood >= 70 ? 'green' : d.mood >= 40 ? 'amber' : 'red')}
      </div>
      <div class="mood"><span class="tiny muted">Mood</span><div class="progress"><div class="bar-fill ${d.mood >= 70 ? '' : d.mood >= 40 ? 'amber' : 'red'}" style="width:${d.mood}%"></div></div><span class="tiny mono">${Math.round(d.mood)}</span></div>
      <div class="notice small" style="flex:1">🎯 ${esc(d.request.desc)}</div>
      ${vBar(prog, prog >= 1 ? '' : 'amber')}
      <div class="row between tiny muted"><span>${(prog * 100).toFixed(0)}% complete</span><span>Reward ≈ ${money(reward)}</span></div>
    </div>`;
  }).join('');

  const inbox = state.board.inbox.map(card => `<div class="card glow">
      ${vCardHead(card.title, `Memo expires in ${Math.max(0, card.expiresTick - state.tick)} ticks`, vPill('Action needed', 'amber'))}
      <p class="small muted">${esc(card.desc)}</p>
      <div class="btn-row mt-2">
        ${card.options.map((o, i) => `<button class="btn ${i === 0 ? 'primary' : 'ghost'} sm" data-act="resolveInbox" data-id="${card.id}" data-choice="${i}">${esc(o.label)}</button>`).join('')}
      </div>
    </div>`).join('');

  return `
  ${vHead('Governance', 'Boardroom', 'Meet director requests to earn bonuses and keep the board happy. All four happy gives +5% group income.',
    `<span class="pill ${boardPerkActive() ? 'lime' : ''}">${boardPerkActive() ? 'Perk active' : 'Perk inactive'}</span>
     <span class="pill">Next meeting in ${Math.max(0, state.board.nextMeetingTick - state.tick)}t</span>`)}

  <div class="grid cols-4 mb-4">${directors}</div>

  ${state.board.inbox.length ? `<div class="row between mb-2"><h2>Inbox</h2><span class="small muted">${state.board.inbox.length} memo</span></div>
  <div class="grid cols-2 mb-4">${inbox}</div>` : `<div class="card mb-4">${vEmpty('📬', 'No memos waiting. Directors will send new ones soon.')}</div>`}

  <div class="grid cols-2">
    <div class="card">
      ${vCardHead('Director requests', 'Progress is measured against live group metrics.')}
      <div class="stack" style="gap:10px">
        ${state.board.directors.map(d => `<div>
          <div class="row between small"><span class="strong">${esc(d.name)}</span><span class="muted">${(requestProgress(d) * 100).toFixed(0)}%</span></div>
          <div class="tiny muted mb-2">${esc(d.request.desc)}</div>
          ${vBar(requestProgress(d), requestProgress(d) >= 1 ? '' : 'amber')}
        </div>`).join('')}
      </div>
    </div>
    <div class="card">
      ${vCardHead('Board mechanics')}
      <div class="stack" style="gap:8px">
        <div class="notice small">✅ Meet a request → director mood +18 and a cash bonus of half your profit / tick.</div>
        <div class="notice bad small">❌ Miss a request → mood −8. Angry directors give no perk.</div>
        <div class="notice warn small">⚠️ The “aligned board” perk requires all four directors at 70+ mood, giving ×1.05 income.</div>
        <div class="notice small">🗳️ Inbox memos can shift mood, cash, and temporary income boosts.</div>
      </div>
    </div>
  </div>`;
}

/* =========================================================
   LEADERBOARD
   ========================================================= */
function renderLeaderboard() {
  const info = rankInfo();
  const nw = info.nw;
  const npcs = info.sorted;
  const playerRow = {
    me: true, name: state.company, nw,
    status: state.public ? 'Public' : 'Private',
    subs: state.subsidiaries.list.length
  };
  const combined = [
    ...npcs.map(x => ({ me: false, name: x.name, status: x.status, subs: x.subs, nw: x.nw })),
    playerRow
  ].sort((a, b) => b.nw - a.nw);
  const myRank = combined.indexOf(playerRow) + 1;
  let display = combined.slice(0, 50).map((r, i) => ({ ...r, rank: i + 1 }));
  if (myRank > 50) display = display.concat([{ ...playerRow, rank: myRank }]);

  const body = display.map(r => `<tr class="${r.me ? 'tr-active' : ''}">
      <td class="num">${r.rank}</td>
      <td><div class="row-main">${r.me ? '★ ' + esc(state.company) + ' (you)' : esc(r.name)}</div><div class="row-sub">${r.me ? 'Your group' : 'Global group'}</div></td>
      <td class="num">${r.me ? state.subsidiaries.list.length : r.subs}</td>
      <td>${r.me ? vPill(state.public ? 'Public' : 'Private', state.public ? 'lime' : '') : vPill(r.status, r.status === 'Public' ? 'blue' : '')}</td>
      <td class="num">${money(r.nw)}</td>
    </tr>`).join('');

  return `
  ${vHead('Global server', 'Leaderboard', 'Top 50 groups by net worth. Your group is always shown, even outside the top 50.')}
  <div class="hero-strip mb-4">
    <div class="hero-main">
      <p class="eyebrow">Your position</p>
      <h2>#${myRank} global — ${esc(state.company)}</h2>
      <p class="muted small">${myRank <= 50
        ? `Group net worth ${money(nw)}. Keep growing to climb the table.`
        : `You are outside the top 50. Reach ${money(info.threshold)} to enter — need ${money(Math.max(0, info.threshold - nw))} more.`}</p>
    </div>
    <div class="mini-stats">
      <div class="mini-stat"><span>Your net worth</span><b>${money(nw)}</b></div>
      <div class="mini-stat"><span>#1 group</span><b>${money(npcs[0] ? npcs[0].nw : 0)}</b></div>
      <div class="mini-stat"><span>Top 50 cut-off</span><b>${money(info.threshold)}</b></div>
    </div>
  </div>
  <div class="card">
    ${vCardHead('Global rankings', 'Live standings from the global server.')}
    <div class="table-wrap"><table>
      <thead><tr><th class="num">Rank</th><th>Company</th><th class="num">Subsidiaries</th><th>Status</th><th class="num">Group net worth</th></tr></thead>
      <tbody>${body}</tbody>
    </table></div>
  </div>`;
}

/* =========================================================
   GROUP / REWARDS / SHOP
   ========================================================= */
function renderGroup() {
  const perks = [
    { key: 'joined', icon: '👥', title: 'Join the group', desc: 'Follow company news and unlock member perks.', cta: 'Join group' },
    { key: 'favorited', icon: '⭐', title: 'Favorite the game', desc: 'Support the studio and get a small income buff.', cta: 'Favorite' }
  ];
  const inst = window.AppInstall || {};
  const installed = !!state.group.installed;
  const canInstall = typeof inst.canPrompt === 'function' && inst.canPrompt();
  const hosted = typeof inst.isHosted === 'function' && inst.isHosted();
  const publicLink = typeof inst.publicLink === 'function' ? inst.publicLink() : '';
  const shop = [
    { item: 'vip', icon: '💎', title: 'VIP status', desc: '+20% income permanently.', cost: shopCost('vip'), owned: state.vip },
    { item: 'income', icon: '📈', title: 'Permanent income boost', desc: '+10% income permanently (max 3).', cost: shopCost('income'), owned: state.boost.perm >= 0.3 },
    { item: 'contract', icon: '📦', title: 'Extra contract slot', desc: '+1 active contract slot (max 2).', cost: shopCost('contract'), owned: (state.contracts.extraSlots || 0) >= 2 },
    { item: 'startup', icon: '🚀', title: 'Extra startup slot', desc: '+1 startup stake slot (max 2).', cost: shopCost('startup'), owned: (state.startups.extraSlots || 0) >= 2 }
  ];

  return `
  ${vHead('Community', 'Group & rewards', 'Group perks stack with research and megaprojects.',
    `<span class="pill lime">×${globalIncomeMult().toFixed(2)} income multiplier</span>`)}

  <div class="grid cols-3 mb-4">
    ${perks.map(p => `<div class="card ${state.group[p.key] ? 'glow' : ''}">
      ${vCardHead(`${p.icon} ${p.title}`, p.desc, state.group[p.key] ? vPill('Done +10%', 'green') : vPill('Open'))}
      ${state.group[p.key]
        ? '<div class="notice small">Perk active. Thank you for supporting the group.</div>'
        : `<button class="btn primary wide" data-act="joinGroup" data-key="${p.key}">${p.cta} · +10% income</button>`}
    </div>`).join('')}

    <div class="card ${installed ? 'glow' : ''}">
      ${vCardHead('📲 Install the app', 'Android + Windows · same link · offline ready',
        installed ? vPill('Installed +10%', 'green') : vPill(hosted ? 'Installable' : 'Local file', hosted ? 'lime' : 'amber'))}
      ${installed
        ? `<div class="notice small">Installed on this device. Launch it from your home screen or Start menu — progress is stored locally.</div>
           <div class="btn-row mt-2"><button class="btn sm" data-act="installGuide">Install on another device</button></div>`
        : `<p class="small" style="color:var(--muted);margin:0 0 8px">Install from your browser to get a full-screen app with offline support. Works on Android phones and Windows laptops.</p>
           ${publicLink ? `<div class="tag" style="display:block;padding:6px 8px;margin-bottom:8px;word-break:break-all">${esc(publicLink)}</div>` : ''}
           <div class="btn-row">
             ${canInstall ? '<button class="btn primary" data-act="installApp">Install app · +10%</button>' : ''}
             <button class="btn ${canInstall ? 'ghost' : 'primary'}" data-act="installGuide">${canInstall ? 'Install help' : 'Install guide · +10%'}</button>
           </div>`}
      <div class="btn-row mt-2">
        ${window.ZEN_OFFLINE_FILE
          ? '<div class="notice small" style="flex:1">Offline copy chal raha hai — yahi file app hai. Ise WhatsApp/Drive se dusre phone ya laptop par bhejo aur browser mein kholo.</div>'
          : `<a class="btn ghost sm" href="${esc((window.AppInstall && AppInstall.downloadUrl && AppInstall.downloadUrl()) || 'Rishi-Corporate.html')}" download="Rishi-Corporate.html">Download game file</a>`}
      </div>
    </div>
  </div>

  <div class="grid cols-2 mb-4">
    <div class="card">
      ${vCardHead('Free rewards', 'Cooldowns are based on ticks, not real time.')}
      <div class="btn-row">
        <button class="btn primary" data-act="claimFree" ${state.tick < (state.freeRewardTick || 0) ? 'disabled' : ''}>
          ${state.tick < (state.freeRewardTick || 0) ? `Free reward in ${state.freeRewardTick - state.tick}t` : 'Claim free reward'}
        </button>
        <button class="btn" data-act="claimDaily" ${Date.now() < state.dailyBonusAt ? 'disabled' : ''}>
          ${Date.now() < state.dailyBonusAt ? cooldownText() : 'Claim daily bonus'}
        </button>
      </div>
      <div class="notice mt-2 small">Free reward: cash equal to 5× profit / tick plus +10% income for 20 ticks. Daily bonus: 10× profit / tick (minimum $50,000).</div>
    </div>
    <div class="card">
      ${vCardHead('Active boosts', 'Temporary and permanent multipliers.')}
      <div class="mini-stats">
        <div class="mini-stat"><span>Group perks</span><b>${groupPerkCount()}/3</b></div>
        <div class="mini-stat"><span>Permanent shop boost</span><b>+${Math.round((state.boost.perm || 0) * 100)}%</b></div>
        <div class="mini-stat"><span>Temporary boost</span><b>${state.boost.tempTicks > 0 ? `+${Math.round(state.boost.temp * 100)}% · ${state.boost.tempTicks}t` : '—'}</b></div>
        <div class="mini-stat"><span>VIP</span><b>${state.vip ? 'Active' : '—'}</b></div>
        <div class="mini-stat"><span>Legacy</span><b>+${(state.legacy * 2).toFixed(0)}%</b></div>
      </div>
      <div class="card-foot">Base board perk ×1.05 when all directors are at 70+ mood.</div>
    </div>
  </div>

  <div class="card">
    ${vCardHead('Company store', 'Permanent upgrades bought with cash (no real money).')}
    <div class="grid cols-4">
      ${shop.map(s => `<div class="card tight">
        ${vCardHead(`${s.icon} ${s.title}`, s.desc)}
        ${s.owned ? '<div class="notice small">Purchased.</div>'
          : `<button class="btn wide ${state.cash >= s.cost ? 'primary' : ''}" data-act="shopBuy" data-item="${s.item}" ${state.cash < s.cost ? 'disabled' : ''}>${money(s.cost)}</button>`}
      </div>`).join('')}
    </div>
  </div>`;
}

/* =========================================================
   SETTINGS
   ========================================================= */
function renderSettings() {
  return `
  ${vHead('System', 'Settings', 'Everything is stored locally in your browser. Nothing leaves this machine.')}
  <div class="grid cols-2">
    <div class="card">
      ${vCardHead('Company profile')}
      <div class="row between">
        <span class="small muted">Company name</span>
        <button class="btn sm" data-act="rename">Rename — ${esc(state.company)}</button>
      </div>
      <div class="divider"></div>
      <div class="row between">
        <span class="small muted">Tick speed</span>
        <div class="chip-bar">
          ${[[1, '1× (10s)'], [2, '2× (5s)'], [5, '5× (2s)']].map(([v, l]) => `<button class="chip ${(state.settings.speed || 1) === v ? 'active' : ''}" data-act="setSpeed" data-speed="${v}">${l}</button>`).join('')}
        </div>
      </div>
      <div class="divider"></div>
      <div class="row between">
        <span class="small muted">Next tick</span>
        <b class="mono small" id="settings-next">—</b>
      </div>
      <div class="notice mt-2 small">Speeding up ticks keeps earnings per tick the same, but progress happens faster in real time.</div>
    </div>

    <div class="card">
      ${vCardHead('Save & backup', 'Your save lives in localStorage on this browser.')}
      <div class="btn-row">
        <button class="btn primary" data-act="saveNow">Save now</button>
        <button class="btn" data-act="exportSave">Export save</button>
        <button class="btn" data-act="importSave">Import save</button>
        <button class="btn danger" data-act="resetConfirm">Reset everything</button>
      </div>
      <div class="divider"></div>
      <div class="mini-stats">
        <div class="mini-stat"><span>Save version</span><b>v${SAVE_VERSION}</b></div>
        <div class="mini-stat"><span>Played</span><b>${fmt(state.stats.totalTicks, 0)} ticks</b></div>
        <div class="mini-stat"><span>Best net worth</span><b>${money(state.stats.bestNetWorth)}</b></div>
      </div>
      <div class="notice mt-2 small">Export before resetting if you want to keep a backup. Import replaces the current save.</div>
    </div>
  </div>

  <div class="card mt-4">
    ${vCardHead('📲 App install & permanent link', 'One link for Android and Windows. Installs like a real app and works offline.',
      window.ZEN_OFFLINE_FILE ? vPill('Offline file', 'amber') : (state.group.installed ? vPill('Installed +10%', 'green') : vPill('Not installed', '')))}
    <div class="row wrap between" style="gap:12px">
      <div style="flex:1;min-width:240px">
        <div class="tiny muted" style="margin-bottom:4px">Permanent link</div>
        <div class="tag" style="display:block;padding:7px 9px;word-break:break-all">${esc((window.AppInstall && AppInstall.publicLink && AppInstall.publicLink()) || 'https://rishiisharma1100-cpu.github.io/corporate-business-empire/')}</div>
      </div>
      <div class="btn-row">
        ${(window.AppInstall && AppInstall.canPrompt && AppInstall.canPrompt()) ? '<button class="btn primary" data-act="installApp">Install app · +10%</button>' : ''}
        <button class="btn ${(window.AppInstall && AppInstall.canPrompt && AppInstall.canPrompt()) ? 'ghost' : 'primary'}" data-act="installGuide">Install guide</button>
        ${window.ZEN_OFFLINE_FILE ? '' : `<a class="btn ghost" href="${esc((window.AppInstall && AppInstall.downloadUrl && AppInstall.downloadUrl()) || 'Rishi-Corporate.html')}" download="Rishi-Corporate.html">Download game file</a>`}
      </div>
    </div>
    <div class="notice mt-2 small">Android: Chrome ⋮ → Add to Home screen. Windows: address bar install icon, or ⋮ → Apps → Install this site as an app. Progress har device par alag save hoti hai.</div>
  </div>

  <div class="grid cols-2 mt-4">
    <div class="card">
      ${vCardHead('Developer tools', 'Optional sandbox controls for testing.')}
      <div class="btn-row">
        <button class="btn" data-act="tick">Advance 1 tick</button>
        <button class="btn" data-act="tick10">Advance 10 ticks</button>
        <button class="btn" data-act="sandbox">Sandbox boost (+$10T)</button>
      </div>
      <div class="notice warn mt-2 small">Sandbox unlocks every industry and adds cash. Intended for testing only.</div>
    </div>
    <div class="card">
      ${vCardHead('About')}
      <p class="small muted">Rishi Corporate — a personal, offline business-empire tycoon inspired by the browser and Roblox management games you shared. All brands, tickers and people are fictional.</p>
      <div class="mini-stats mt-2">
        <div class="mini-stat"><span>Group rank</span><b>#${rankInfo().rank && rankInfo().ranked ? rankInfo().rank : '—'}</b></div>
        <div class="mini-stat"><span>Companies</span><b>${state.businesses.length + state.subsidiaries.list.length}</b></div>
        <div class="mini-stat"><span>Day</span><b>${state.day}</b></div>
      </div>
    </div>
  </div>`;
}

/* =========================================================
   VIEW REGISTRY
   ========================================================= */
const VIEWS = {
  overview: renderOverview,
  businesses: renderBusinesses,
  industries: renderIndustries,
  contracts: renderContracts,
  market: renderMarket,
  bank: renderBank,
  finance: renderFinance,
  research: renderResearch,
  subsidiaries: renderSubsidiaries,
  startups: renderStartups,
  board: renderBoard,
  leaderboard: renderLeaderboard,
  group: renderGroup,
  settings: renderSettings
};

window.NAV = NAV;
window.VIEWS = VIEWS;

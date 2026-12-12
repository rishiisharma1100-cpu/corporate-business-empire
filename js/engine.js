'use strict';

/* =========================================================
   CORPORATE — engine: state, economy, ticks, actions
   ========================================================= */

let state = defaultState();
let nextTickAt = Date.now() + TICK_MS;

/* ---------------- UI bridges ---------------- */
function notify(msg, type = 'good') {
  if (typeof window.toast === 'function') window.toast(msg, type);
}
function logEvent(text) {
  state.log.unshift({ day: state.day, text });
  if (state.log.length > 80) state.log.length = 80;
}
function refreshUI() {
  if (typeof window.render === 'function') window.render();
}
let saveBlocked = false;
function save() {
  if (saveBlocked) return;
  state.lastSave = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* file:// fallback */ }
}

/* ---------------- Init / load ---------------- */
function initNewGame() {
  state.leaderboardV = 2;
  state.contracts.offers = [];
  state.contracts.nextOffersTick = 8;
  state.startups.pitches = [];
  for (let i = 0; i < 2; i++) state.startups.pitches.push(makePitch());
  state.startups.nextPitchTick = 10;
  assignAllBoardRequests();
  state.lastProfit = forecast().net;
  logEvent('Company founded. First office opened in Asia-Pacific.');
  save();
}

function normalizeState() {
  if (!state.research) state.research = defaultState().research;
  for (const r of RESEARCH) if (typeof state.research[r.id] !== 'number') state.research[r.id] = 0;
  if (!state.contracts) state.contracts = { active: [], offers: [], nextOffersTick: 18 };
  if (!Array.isArray(state.contracts.active)) state.contracts.active = [];
  if (!Array.isArray(state.contracts.offers)) state.contracts.offers = [];
  if (typeof state.contracts.extraSlots !== 'number') state.contracts.extraSlots = 0;
  if (!state.startups) state.startups = { stakes: [], pitches: [], slots: 4, nextPitchTick: 10, earned: 0 };
  if (!Array.isArray(state.startups.stakes)) state.startups.stakes = [];
  if (!Array.isArray(state.startups.pitches)) state.startups.pitches = [];
  if (typeof state.startups.extraSlots !== 'number') state.startups.extraSlots = 0;
  if (!state.subsidiaries) state.subsidiaries = { list: [], offers: [], slots: 5, nextSlotNetWorth: 5e12, nextOfferTick: 20 };
  if (!Array.isArray(state.subsidiaries.list)) state.subsidiaries.list = [];
  if (!Array.isArray(state.subsidiaries.offers)) state.subsidiaries.offers = [];
  if (!state.board || !Array.isArray(state.board.directors)) state.board = { directors: makeDirectors(), nextMeetingTick: 20, inbox: [], nextInboxTick: 10 };
  if (!Array.isArray(state.board.inbox)) state.board.inbox = [];
  if (!state.books) state.books = emptyBooks(1);
  if (!state.books.cur || !state.books.cur.rev) state.books.cur = { rev: emptyRev(), exp: emptyExp() };
  if (!state.books.last || !state.books.last.rev) state.books.last = { rev: emptyRev(), exp: emptyExp() };
  if (!state.lifetime) state.lifetime = { rev: emptyRev(), exp: emptyExp() };
  for (const k of REV_KEYS) {
    if (typeof state.books.cur.rev[k] !== 'number') state.books.cur.rev[k] = 0;
    if (typeof state.books.last.rev[k] !== 'number') state.books.last.rev[k] = 0;
    if (typeof state.lifetime.rev[k] !== 'number') state.lifetime.rev[k] = 0;
  }
  for (const k of EXP_KEYS) {
    if (typeof state.books.cur.exp[k] !== 'number') state.books.cur.exp[k] = 0;
    if (typeof state.books.last.exp[k] !== 'number') state.books.last.exp[k] = 0;
    if (typeof state.lifetime.exp[k] !== 'number') state.lifetime.exp[k] = 0;
  }
  if (!Array.isArray(state.stocks) || !state.stocks.length) state.stocks = defaultStocks();
  if (!state.portfolio) state.portfolio = {};
  if (!state.portfolioCost) state.portfolioCost = {};
  if (!state.news || !state.news.effect) state.news = { index: 0, effect: { ...NEWS[0] }, ticksLeft: 5, history: [{ ...NEWS[0], day: state.day || 1 }] };
  if (!Array.isArray(state.news.history)) state.news.history = [];
  if (!state.group) state.group = { joined: false, favorited: false, installed: false };
  if (state.group.invited && !state.group.installed) state.group.installed = true;
  if (typeof state.group.installed !== 'boolean') state.group.installed = false;
  if (!state.boost) state.boost = { perm: 0, temp: 0, tempTicks: 0 };
  if (!state.bank) state.bank = { debt: 0, savings: 0 };
  if (!state.stats) state.stats = { upgrades: 0, contractsDone: 0, ipos: 0, bestNetWorth: 0, startupEarned: 0, totalTicks: 0, founderPoints: 0 };
  if (typeof state.baseSlots !== 'number') state.baseSlots = 12;
  if (typeof state.legacy !== 'number') state.legacy = 0;
  if (!state.megaprojects) state.megaprojects = { satellite: 0, deepSea: 0, fusion: 0, arcology: 0 };
  if (!Array.isArray(state.leaderboard) || !state.leaderboard.length) state.leaderboard = makeLeaderboard();
  if (!state.settings) state.settings = { speed: 1 };
  if (!state.flags) state.flags = { sandbox: false, welcomed: false };
  if (state.leaderboardV !== 2) {
    // Rebalanced NPC ladder: reachable top 50 for new groups.
    state.leaderboard = makeLeaderboard();
    state.leaderboardV = 2;
  }
  if (!Array.isArray(state.log)) state.log = [];
  for (const d of state.board.directors) if (!d.request) d.request = makeRequestFor(d);
  if (!state.contracts.offers.length) {
    for (let i = 0; i < 3; i++) {
      const offer = makeOffer();
      if (!offer) break;
      state.contracts.offers.push(offer);
    }
  }
  if (!state.startups.pitches.length) for (let i = 0; i < 2; i++) state.startups.pitches.push(makePitch());
}

function loadState() {
  let saved = null;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) saved = JSON.parse(raw);
  } catch (e) { saved = null; }
  if (!saved) {
    state = defaultState();
    initNewGame();
    return;
  }
  state = mergeDefaults(defaultState(), saved);
  normalizeState();

  const speed = state.settings.speed || 1;
  const elapsed = Math.max(0, Date.now() - (state.lastSave || Date.now()));
  const offlineTicks = Math.min(720, Math.floor(elapsed / (TICK_MS / speed)));
  if (offlineTicks >= 2 && state.lastProfit > 0) {
    const gain = state.lastProfit * offlineTicks * 0.5;
    state.cash += gain;
    state.day += offlineTicks;
    state.stats.totalTicks += offlineTicks;
    state.flags.offlineGain = gain;
    state.flags.offlineTicks = offlineTicks;
    logEvent(`Back online after ${offlineTicks} ticks — offline earnings ${money(gain)}.`);
  }
  state.lastProfit = forecast().net;
  nextTickAt = Date.now() + TICK_MS / (state.settings.speed || 1);
}

function resetGame() {
  saveBlocked = true;
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { }
  location.reload();
}

/* ---------------- Net worth & assets ---------------- */
function businessAssetValue(b) { return (b.invested || 0) * 0.7; }
function portfolioValue() {
  return Object.entries(state.portfolio).reduce((sum, [id, qty]) => {
    const s = state.stocks.find(x => x.id === id);
    return sum + (s ? s.price * qty : 0);
  }, 0);
}
function startupValue() {
  return state.startups.stakes.reduce((sum, s) => {
    const p = s.ipoTicks ? clamp(1 - s.ticksLeft / s.ipoTicks, 0, 1) : 0;
    return sum + s.invested + (s.invested * s.multiple - s.invested) * p;
  }, 0);
}
function subsidiaryValue() {
  return state.subsidiaries.list.reduce((s, x) => s + x.value, 0);
}
function businessAssets() {
  return state.businesses.reduce((s, b) => s + businessAssetValue(b), 0);
}
function netWorth() {
  return state.cash + businessAssets() + portfolioValue() + state.bank.savings + startupValue() + subsidiaryValue() - state.bank.debt;
}
function groupProfit() {
  return forecast().net + state.subsidiaries.list.reduce((s, x) => s + x.profit, 0);
}

/* ---------------- Multipliers ---------------- */
function levelMult(level) { return Math.pow(1.45, Math.max(0, level - 1)); }
function businessSlots() { return state.baseSlots + 4 * (state.research.slots || 0); }
function contractSlots() { return 3 + (state.contracts.extraSlots || 0); }
function startupSlots() { return 4 + (state.research.startup || 0) + (state.startups.extraSlots || 0); }
function subsidiarySlots() { return state.subsidiaries.slots || 5; }

function boardPerkActive() {
  return state.board.directors.length === 4 && state.board.directors.every(d => d.mood >= 70);
}
function globalIncomeMult() {
  let m = 1;
  m *= 1 + 0.06 * (state.research.efficiency || 0);
  m *= 1 + 0.1 * ((state.group.joined ? 1 : 0) + (state.group.favorited ? 1 : 0) + (state.group.installed ? 1 : 0));
  if (state.vip) m *= 1.2;
  m *= 1 + 0.1 * (state.boost.perm || 0);
  if ((state.boost.tempTicks || 0) > 0) m *= 1 + (state.boost.temp || 0);
  m *= 1 + 0.02 * (state.legacy || 0);
  if (boardPerkActive()) m *= 1.05;
  return m;
}
function taxRate() {
  return Math.max(0.05, (REGIONS[HQ_REGION].tax) - 0.015 * (state.research.tax || 0));
}

/* ---------------- News ---------------- */
function newsEffect() { return state.news && state.news.effect ? state.news.effect : null; }
function newsDemandPct(industry, region) {
  const e = newsEffect();
  if (!e || e.kind !== 'demand' || e.industry !== industry) return 0;
  if (e.region && region && e.region !== region) return 0;
  return e.value || 0;
}
function newsProfitPct(industry) {
  const e = newsEffect();
  return e && e.kind === 'profit' && e.industry === industry ? (e.value || 0) : 0;
}
function newsMaterialPct(industry) {
  const e = newsEffect();
  return e && e.kind === 'material' && e.industry === industry ? (e.value || 0) : 0;
}
function newsContractPct() {
  const e = newsEffect();
  return e && e.kind === 'contract' ? (e.value || 0) : 0;
}

/* ---------------- Business math ---------------- */
function typeCount(typeId) { return state.businesses.filter(b => b.typeId === typeId).length; }
function businessCost(typeId, regionId) {
  const t = TYPE_BY_ID[typeId];
  if (!t) return Infinity;
  return t.cost * Math.pow(1.055, typeCount(typeId)) * (REGIONS[regionId] || REGIONS.na).cost;
}
function upgradeCost(b) {
  const t = TYPE_BY_ID[b.typeId];
  if (!t) return Infinity;
  return t.cost * 0.55 * Math.pow(1.8, b.level - 1) * (REGIONS[b.region] || REGIONS.na).cost;
}
function sellValue(b) { return (b.invested || 0) * 0.6; }
function bizWage(b) {
  const t = TYPE_BY_ID[b.typeId];
  const r = REGIONS[b.region] || REGIONS.na;
  return t.wage * levelMult(b.level) * r.wage * (1 - 0.04 * (state.megaprojects.fusion || 0));
}
function bizOutput(b) {
  const t = TYPE_BY_ID[b.typeId];
  if (!t || !t.units) return 0;
  return t.units * levelMult(b.level) * (REGIONS[b.region] || REGIONS.na).mult * (1 + 0.08 * (state.research.output || 0));
}
function bizCapacity(b) {
  const t = TYPE_BY_ID[b.typeId];
  if (!t || !t.units) return 0;
  const r = REGIONS[b.region] || REGIONS.na;
  return t.units * levelMult(b.level) * r.mult
    * (1 + 0.08 * (state.research.demand || 0))
    * (1 + 0.05 * (state.megaprojects.satellite || 0))
    * (1 + newsDemandPct(t.industry, b.region));
}
function serviceProfit(b) {
  const t = TYPE_BY_ID[b.typeId];
  if (!t || !t.profit) return 0;
  const r = REGIONS[b.region] || REGIONS.na;
  let p = t.profit * levelMult(b.level) * r.mult * (1 + newsProfitPct(t.industry));
  if (t.industry === 'realEstate') p *= 1 + 0.08 * (state.megaprojects.arcology || 0);
  return p;
}
function materialCost(industryId) {
  const ind = INDUSTRIES[industryId];
  let m = ind.material;
  m *= 1 + newsMaterialPct(industryId);
  m *= 1 - 0.05 * (state.megaprojects.deepSea || 0);
  return m;
}
function isIndustryUnlocked(id) {
  const threshold = INDUSTRY_UNLOCKS[id] || 0;
  return netWorth() >= threshold;
}

/* ---------------- Industry summary ---------------- */
function industryStats(id) {
  const biz = state.businesses.filter(b => b.industry === id);
  const factories = biz.filter(b => b.kind === 'factory');
  const stores = biz.filter(b => b.kind === 'store');
  const services = biz.filter(b => b.kind !== 'factory' && b.kind !== 'store');
  const production = factories.reduce((s, b) => s + bizOutput(b), 0);
  const capacity = stores.reduce((s, b) => s + bizCapacity(b), 0);
  const wages = biz.reduce((s, b) => s + bizWage(b), 0);
  const serviceRevenue = services.reduce((s, b) => s + serviceProfit(b), 0);
  return { id, biz, factories, stores, services, production, capacity, wages, serviceRevenue, count: biz.length };
}
function allIndustryStats() {
  const out = {};
  for (const id of INDUSTRY_IDS) out[id] = industryStats(id);
  return out;
}

/* ---------------- Contracts ---------------- */
function planContracts(stats) {
  const used = {};
  const deliveries = new Map();
  const missed = new Map();
  const revenue = {};
  for (const c of state.contracts.active) {
    const st = stats[c.industry] || { production: 0 };
    const already = used[c.industry] || 0;
    const avail = Math.max(0, st.production - already);
    const d = Math.min(c.unitsPerTick, avail);
    used[c.industry] = already + d;
    deliveries.set(c.id, d);
    if (d < c.unitsPerTick) missed.set(c.id, c.unitsPerTick - d);
    revenue[c.industry] = (revenue[c.industry] || 0) + d * c.price;
  }
  return { used, deliveries, missed, revenue };
}

function settleContracts(plan) {
  let bonus = 0;
  for (const c of [...state.contracts.active]) {
    const d = plan.deliveries.get(c.id) || 0;
    c.delivered += d;
    c.revenue += d * c.price;
    c.ticksLeft -= 1;
    if (d < c.unitsPerTick) c.missed += c.unitsPerTick - d;
    const finished = c.ticksLeft <= 0 || c.delivered >= c.unitsTotal;
    if (finished) {
      const pctDone = c.unitsTotal ? c.delivered / c.unitsTotal : 1;
      if (pctDone >= 0.8) {
        const b = (c.totalValue || 0) * 0.1;
        bonus += b;
        c.bonusPaid = b;
        logEvent(`Contract with ${c.buyer} completed — bonus ${money(b)} paid.`);
        notify(`Contract completed: ${c.buyer} — +${money(b)} bonus`, 'good');
      } else {
        logEvent(`Contract with ${c.buyer} ended short at ${(pctDone * 100).toFixed(0)}%.`);
      }
      state.contracts.active = state.contracts.active.filter(x => x.id !== c.id);
      state.stats.contractsDone += 1;
    }
  }
  return { bonus };
}

const BUYERS = ['Metro Electronics', 'Sahara Supply Co.', 'Pacific Trading Co.', 'Northgate Retail', 'Vertex Wholesale',
  'Golden Gate Foods', 'Osaka Distribution', 'Blue Harbor Markets', 'Crown Logistics', 'NovaMart Group',
  'Evergreen Retail', 'Atlas Import/Export'];

function makeOffer() {
  // Wholesale buyers only approach you for goods you actually produce.
  const available = GOODS_INDUSTRIES.filter(id => isIndustryUnlocked(id) && industryStats(id).production > 0);
  if (!available.length) return null;
  const industry = pick(available);
  const ind = INDUSTRIES[industry];
  const st = industryStats(industry);
  let unitsPerTick = Math.round(st.production * rnd(0.28, 0.55));
  unitsPerTick = clamp(unitsPerTick, 1, 2500000);
  const ticks = Math.round(rnd(20, 40));
  const price = ind.price * rnd(1.1, 1.5);
  const unitsTotal = unitsPerTick * ticks;
  return {
    id: uid(), buyer: pick(BUYERS), industry,
    unitsPerTick, ticks, ticksTotal: ticks, unitsTotal,
    price, totalValue: unitsTotal * price,
    bonus: unitsTotal * price * 0.1,
    penalty: price * 0.3,
    expiresTick: state.tick + 20,
    createdAt: state.tick
  };
}

function maybeOffers() {
  if (state.tick < (state.contracts.nextOffersTick || 0)) return;
  state.contracts.offers = state.contracts.offers.filter(o => (o.expiresTick || 0) > state.tick);
  let added = 0;
  for (let i = 0; i < 3; i++) {
    if (state.contracts.offers.length >= 5) break;
    const offer = makeOffer();
    if (!offer) break;
    state.contracts.offers.push(offer);
    added++;
  }
  // Without production, check again soon instead of waiting a full cycle.
  state.contracts.nextOffersTick = state.tick + (added ? 25 : 10);
  if (added) logEvent('New wholesale contract offers arrived.');
}

function acceptContract(id) {
  const offer = state.contracts.offers.find(o => o.id === id);
  if (!offer) return;
  if (state.contracts.active.length >= contractSlots()) { notify('All contract slots are full.', 'bad'); return; }
  state.contracts.active.push({
    id: offer.id, buyer: offer.buyer, industry: offer.industry,
    unitsPerTick: offer.unitsPerTick, unitsTotal: offer.unitsTotal,
    ticksLeft: offer.ticks, price: offer.price, delivered: 0, missed: 0, revenue: 0,
    penalty: offer.penalty, totalValue: offer.totalValue, expiresTick: offer.expiresTick
  });
  state.contracts.offers = state.contracts.offers.filter(o => o.id !== id);
  logEvent(`Signed wholesale contract with ${offer.buyer}.`);
  notify(`Contract signed: ${offer.buyer}`, 'good');
  save(); refreshUI();
}

function cancelContract(id) {
  const c = state.contracts.active.find(x => x.id === id);
  if (!c) return;
  state.contracts.active = state.contracts.active.filter(x => x.id !== id);
  logEvent(`Cancelled contract with ${c.buyer}. Missed units still count against the books.`);
  notify('Contract cancelled.', 'bad');
  save(); refreshUI();
}

/* ---------------- Economy ---------------- */
function computeEconomy(stats, plan) {
  const rev = emptyRev();
  const exp = emptyExp();
  const industries = {};
  const g = globalIncomeMult();

  for (const id of INDUSTRY_IDS) {
    const ind = INDUSTRIES[id];
    const st = stats[id] || industryStats(id);
    const row = { revenue: 0, cost: 0, profit: 0, production: st.production, capacity: st.capacity, wages: st.wages, used: 0, ownSold: 0, marketSold: 0, surplus: 0, retailRev: 0, wholesaleRev: 0, contractRevenue: 0 };
    if (ind.goods) {
      const used = Math.min(st.production, plan.used[id] || 0);
      const remaining = Math.max(0, st.production - used);
      const ownSold = Math.min(st.capacity, remaining);
      const marketSold = Math.max(0, st.capacity - ownSold);
      const surplus = Math.max(0, remaining - ownSold);
      const mat = materialCost(id);
      const price = ind.price;
      const retailRev = (ownSold + marketSold) * price * g;
      const wholesaleRev = surplus * mat * 1.25 * g;
      const contractRev = (plan.revenue[id] || 0) * (1 + 0.1 * (state.research.contracts || 0)) * (1 + newsContractPct()) * g;
      const matCost = st.production * mat;
      const stockCost = marketSold * mat * 1.8;
      const wageCost = st.wages;
      const upkeep = st.wages * 0.06;
      row.used = used;
      row.ownSold = ownSold;
      row.marketSold = marketSold;
      row.surplus = surplus;
      row.retailRev = retailRev;
      row.wholesaleRev = wholesaleRev;
      row.contractRevenue = contractRev;
      row.revenue = retailRev + wholesaleRev + contractRev;
      row.cost = matCost + stockCost + wageCost + upkeep;
      row.profit = row.revenue - row.cost;
      rev.retail += retailRev;
      rev.wholesale += wholesaleRev;
      rev.contracts += contractRev;
      exp.materials += matCost;
      exp.stock += stockCost;
      exp.wages += wageCost;
      exp.upkeep += upkeep;
    } else {
      const serviceRev = st.serviceRevenue * g;
      const wageCost = st.wages;
      const upkeep = st.wages * 0.06;
      row.revenue = serviceRev;
      row.cost = wageCost + upkeep;
      row.profit = serviceRev - wageCost - upkeep;
      if (id === 'media') rev.media += serviceRev;
      else if (id === 'realEstate') rev.rent += serviceRev;
      else if (id === 'retail') rev.retail += serviceRev;
      else rev.services += serviceRev;
      exp.wages += wageCost;
      exp.upkeep += upkeep;
    }
    industries[id] = row;
  }

  // missed contract units
  for (const c of state.contracts.active) {
    const miss = plan.missed.get(c.id) || 0;
    if (miss > 0) exp.penalties += miss * (c.penalty || 0);
  }

  // subsidiaries
  const subProfit = state.subsidiaries.list.reduce((s, x) => s + x.profit, 0) * g;
  rev.subsidiaries += subProfit;

  // investments: stock dividends + savings interest
  let dividends = 0;
  for (const [id, qty] of Object.entries(state.portfolio)) {
    const s = state.stocks.find(x => x.id === id);
    if (s) dividends += qty * s.price * s.div;
  }
  const savingsInterest = state.bank.savings * 0.0024 / 360;
  rev.investment += dividends + savingsInterest;

  // debt interest
  const debtInterest = state.bank.debt * 0.0008;
  exp.interest += debtInterest;

  // public company dividends
  if (state.public && state.sharePrice > 0) {
    exp.dividends += state.sharePrice * state.sharesOutstanding * 0.0002;
  }

  const gross = totalRev({ rev, exp }) - totalExp({ rev, exp });
  const tax = Math.max(0, gross) * taxRate();
  exp.tax += tax;
  const net = gross - tax;

  return { rev, exp, gross, tax, net, industries, globalMult: g, taxRate: taxRate() };
}

function forecast() {
  const stats = allIndustryStats();
  const plan = planContracts(stats);
  return computeEconomy(stats, plan);
}

/* ---------------- Books ---------------- */
function addBooks(econ) {
  for (const k of REV_KEYS) {
    state.books.cur.rev[k] += econ.rev[k] || 0;
    state.lifetime.rev[k] += econ.rev[k] || 0;
  }
  for (const k of EXP_KEYS) {
    state.books.cur.exp[k] += econ.exp[k] || 0;
    state.lifetime.exp[k] += econ.exp[k] || 0;
  }
  state.books.day += 1;
  if (state.books.day > 30) rollMonth();
}
function rollMonth() {
  state.books.last = {
    rev: { ...state.books.cur.rev },
    exp: { ...state.books.cur.exp }
  };
  state.books.cur = { rev: emptyRev(), exp: emptyExp() };
  state.books.month += 1;
  state.books.day = 1;
}

/* ---------------- Tick ---------------- */
function runTick(silent = false) {
  state.tick += 1;
  state.day += 1;
  state.stats.totalTicks += 1;

  const stats = allIndustryStats();
  const plan = planContracts(stats);
  const econ = computeEconomy(stats, plan);
  const settled = settleContracts(plan);
  if (settled.bonus > 0) {
    econ.rev.contracts += settled.bonus;
    econ.gross += settled.bonus;
    econ.net += settled.bonus;
  }

  state.cash += econ.net;
  addBooks(econ);
  state.lastEcon = econ;

  if ((state.boost.tempTicks || 0) > 0) state.boost.tempTicks -= 1;
  advanceNews();
  advanceBoard();
  advanceStartups();
  advanceSubsidiaries();
  advanceStocks();
  maybeOffers();
  maybePitches();
  advanceLeaderboard();
  checkUnlocks();

  const nw = netWorth();
  if (nw > (state.stats.bestNetWorth || 0)) state.stats.bestNetWorth = nw;
  if (nw >= state.subsidiaries.nextSlotNetWorth && state.subsidiaries.slots < 8) {
    state.subsidiaries.slots += 1;
    state.subsidiaries.nextSlotNetWorth *= 4;
    notify(`New subsidiary slot unlocked (${state.subsidiaries.slots}).`, 'good');
    logEvent('Group crossed a net worth milestone — new subsidiary slot opened.');
  }

  state.lastProfit = forecast().net;
  save();
  if (!silent) refreshUI();
}

function advanceNews() {
  state.news.ticksLeft = (state.news.ticksLeft || 0) - 1;
  if (state.news.ticksLeft <= 0) {
    let next = state.news.index;
    for (let i = 0; i < 8 && next === state.news.index; i++) next = Math.floor(Math.random() * NEWS.length);
    state.news.index = next;
    state.news.effect = { ...NEWS[next] };
    state.news.ticksLeft = 5;
    state.news.history.unshift({ ...NEWS[next], day: state.day });
    state.news.history = state.news.history.slice(0, 10);
  }
}

/* ---------------- Board ---------------- */
function storeCount() { return state.businesses.filter(b => b.kind === 'store').length; }
function maybeProfit() { return Math.max(1, state.lastProfit || forecast().net); }

function makeRequestFor(director) {
  const nw = netWorth();
  const profit = maybeProfit();
  const options = director.id === 'growth' ? ['stores', 'upgrades', 'profit']
    : director.id === 'finance' ? ['netWorth', 'profit', 'upgrades']
    : director.id === 'brand' ? ['contracts', 'upgrades', 'stores']
    : ['netWorth', 'subsidiaries', 'profit'];
  const type = pick(options);
  if (type === 'netWorth') {
    const target = Math.max(nw * 1.06, nw + 1e6);
    return { type, target, baseline: nw, desc: `Grow group net worth to ${money(target)}` };
  }
  if (type === 'profit') {
    const target = Math.max(profit * 1.12, profit + 500);
    return { type, target, baseline: profit, desc: `Reach ${money(target)} profit / tick` };
  }
  if (type === 'upgrades') {
    const target = 3;
    return { type, target, baseline: state.stats.upgrades, desc: `Upgrade ${target} businesses` };
  }
  if (type === 'stores') {
    const target = storeCount() + 2;
    return { type, target, baseline: storeCount(), desc: `Own ${target} stores` };
  }
  if (type === 'contracts') {
    const target = 2;
    return { type, target, baseline: state.stats.contractsDone, desc: `Complete ${target} contracts` };
  }
  const target = state.subsidiaries.list.length + 1;
  return { type, baseline: state.subsidiaries.list.length, target, desc: `Found ${target} subsidiaries` };
}

function assignAllBoardRequests() {
  for (const d of state.board.directors) d.request = makeRequestFor(d);
}

function requestProgress(director) {
  const r = director.request;
  if (!r) return 0;
  if (r.type === 'netWorth') return clamp(netWorth() / r.target, 0, 1);
  if (r.type === 'profit') return clamp(maybeProfit() / r.target, 0, 1);
  if (r.type === 'upgrades') return clamp((state.stats.upgrades - r.baseline) / r.target, 0, 1);
  if (r.type === 'stores') return clamp(storeCount() / r.target, 0, 1);
  if (r.type === 'contracts') return clamp((state.stats.contractsDone - r.baseline) / r.target, 0, 1);
  if (r.type === 'subsidiaries') return clamp(state.subsidiaries.list.length / r.target, 0, 1);
  return 0;
}

function advanceBoard() {
  // inbox expiry
  state.board.inbox = state.board.inbox.filter(c => c.expiresTick > state.tick);
  if (state.tick >= (state.board.nextInboxTick || 0) && state.board.inbox.length === 0) {
    state.board.inbox.push(makeInboxCard());
    state.board.nextInboxTick = state.tick + 8;
  }
  if (state.tick < (state.board.nextMeetingTick || 0)) return;

  let bonus = 0;
  let met = 0;
  for (const d of state.board.directors) {
    const p = requestProgress(d);
    if (p >= 1) {
      d.mood = clamp(d.mood + 18, 0, 100);
      bonus += Math.max(0, state.lastProfit) * 0.5;
      met++;
    } else {
      d.mood = clamp(d.mood - 8, 0, 100);
    }
    d.request = makeRequestFor(d);
  }
  if (bonus > 0) {
    state.cash += bonus;
    state.books.cur.rev.investment += bonus;
    state.lifetime.rev.investment += bonus;
    logEvent(`Board meeting: ${met}/4 requests met — CEO bonus ${money(bonus)}.`);
    notify(`Board meeting: ${met}/4 requests met. +${money(bonus)}`, met >= 2 ? 'good' : 'bad');
  } else {
    logEvent('Board meeting: no requests met. Directors are losing patience.');
    notify('Board meeting: no requests met.', 'bad');
  }
  state.board.nextMeetingTick = state.tick + 20;
}

function makeInboxCard() {
  const profit = maybeProfit();
  const nw = Math.max(1, netWorth());
  const cards = [
    {
      title: 'Emergency supplier call',
      desc: 'A key supplier can guarantee materials for the next month — for a premium. Finance wants to know if it is worth it.',
      options: [
        { label: `Pay ${money(profit * 2)}`, kind: 'cashFrac', value: -2, mood: 6 },
        { label: 'Decline politely', kind: 'none', value: 0, mood: -4 }
      ]
    },
    {
      title: 'Media opportunity',
      desc: 'A prime advertising slot is available. Brand thinks it could lift demand across the group.',
      options: [
        { label: `Spend ${money(profit)}`, kind: 'cashFrac', value: -1, mood: 4, temp: 0.15, tempTicks: 20 },
        { label: 'Skip this one', kind: 'none', value: 0, mood: 0 }
      ]
    },
    {
      title: 'Investor pressure',
      desc: 'An activist investor offers a short-term cash injection in exchange for a say in strategy.',
      options: [
        { label: `Take ${money(profit * 3)}`, kind: 'cashFrac', value: 3, mood: -5 },
        { label: 'Stay independent', kind: 'none', value: 0, mood: 2 }
      ]
    },
    {
      title: 'Board offsite',
      desc: 'A strategy retreat would cost a little, but every director would return aligned.',
      options: [
        { label: `Spend ${money(nw * 0.01)}`, kind: 'cashFrac', value: -0.01 * nw / Math.max(1, profit), mood: 10 },
        { label: 'Cancel the retreat', kind: 'none', value: 0, mood: -2 }
      ]
    }
  ];
  const c = pick(cards);
  return { id: uid(), title: c.title, desc: c.desc, options: c.options, expiresTick: state.tick + 6 };
}

function resolveInbox(id, choice) {
  const card = state.board.inbox.find(c => c.id === id);
  if (!card) return;
  const opt = card.options[choice];
  if (!opt) return;
  const profit = maybeProfit();
  if (opt.kind === 'cashFrac') {
    const amount = profit * opt.value;
    state.cash += amount;
    logEvent(`${card.title}: ${opt.label} (${amount >= 0 ? '+' : ''}${money(amount)}).`);
  } else {
    logEvent(`${card.title}: ${opt.label}.`);
  }
  if (opt.mood) for (const d of state.board.directors) d.mood = clamp(d.mood + opt.mood, 0, 100);
  if (opt.temp) {
    state.boost.temp = Math.max(state.boost.temp || 0, opt.temp);
    state.boost.tempTicks = Math.max(state.boost.tempTicks || 0, opt.tempTicks || 15);
  }
  state.board.inbox = state.board.inbox.filter(c => c.id !== id);
  save(); refreshUI();
}

/* ---------------- Startups ---------------- */
const STARTUP_NAMES = ['VoltLabs', 'VoltDash', 'VertexForge', 'NimbusAI', 'PulseBio', 'Orbitally', 'LumenPay', 'KiteGrid',
  'SableWorks', 'HelioCompute', 'TerraFold', 'Aster Robotics', 'Drift Health', 'Quanta Foods', 'NeonFreight', 'Aether Cloud'];
const STARTUP_INDUSTRIES = ['aiSoftware', 'aerospace', 'spaceMining', 'energy', 'pharma', 'retail', 'media', 'realEstate'];

function makePitch() {
  const nw = netWorth();
  const cost = Math.max(50000, Math.round(nw * 0.03 / 1000) * 1000);
  return {
    id: uid(),
    name: pick(STARTUP_NAMES),
    industry: pick(STARTUP_INDUSTRIES),
    cost,
    multiple: rnd(1.35, 2.7),
    ipoTicks: Math.round(rnd(35, 85)),
    expiresTick: state.tick + 18
  };
}

function maybePitches() {
  if (state.tick < (state.startups.nextPitchTick || 0)) return;
  state.startups.pitches = state.startups.pitches.filter(p => (p.expiresTick || 0) > state.tick);
  while (state.startups.pitches.length < 2) state.startups.pitches.push(makePitch());
  state.startups.nextPitchTick = state.tick + 12;
}

function buyStake(id) {
  const p = state.startups.pitches.find(x => x.id === id);
  if (!p) return;
  if (state.startups.stakes.length >= startupSlots()) { notify('All startup stake slots are full.', 'bad'); return; }
  if (state.cash < p.cost) { notify('Not enough cash for this stake.', 'bad'); return; }
  state.cash -= p.cost;
  state.startups.stakes.push({
    id: p.id, name: p.name, industry: p.industry, invested: p.cost,
    multiple: p.multiple, ipoTicks: p.ipoTicks, ticksLeft: p.ipoTicks,
    payoutOnIpo: p.cost * p.multiple
  });
  state.startups.pitches = state.startups.pitches.filter(x => x.id !== id);
  logEvent(`Bought a stake in ${p.name} (${industryName(p.industry)}).`);
  notify(`Stake acquired in ${p.name}.`, 'good');
  save(); refreshUI();
}

function partnerBonus(industry) {
  const count = state.businesses.filter(b => b.industry === industry).length;
  return 0.1 + (count >= 15 ? 0.1 : 0);
}

function advanceStartups() {
  for (const s of [...state.startups.stakes]) {
    s.ticksLeft -= 1;
    if (s.ticksLeft <= 0) {
      const bonus = partnerBonus(s.industry);
      const payout = s.invested * s.multiple * (1 + bonus);
      state.cash += payout;
      state.stats.startupEarned += payout;
      state.startups.earned += payout;
      state.books.cur.rev.investment += payout;
      state.lifetime.rev.investment += payout;
      state.startups.stakes = state.startups.stakes.filter(x => x.id !== s.id);
      logEvent(`${s.name} went public — stake returned ${money(payout)}.`);
      notify(`${s.name} IPO: +${money(payout)}`, 'good');
    }
  }
}

function sellStake(id) {
  const s = state.startups.stakes.find(x => x.id === id);
  if (!s) return;
  const p = s.ipoTicks ? clamp(1 - s.ticksLeft / s.ipoTicks, 0, 1) : 0;
  const current = s.invested + (s.invested * s.multiple - s.invested) * p;
  const payout = current * 0.9;
  state.cash += payout;
  state.stats.startupEarned += payout;
  state.startups.earned += payout;
  state.books.cur.rev.investment += payout;
  state.lifetime.rev.investment += payout;
  state.startups.stakes = state.startups.stakes.filter(x => x.id !== id);
  logEvent(`Sold ${s.name} stake early for ${money(payout)}.`);
  notify(`Stake sold: +${money(payout)}`, 'good');
  save(); refreshUI();
}

/* ---------------- Subsidiaries ---------------- */
const SUB_NAMES = ['Sunrise Grocers', 'Northline Freight', 'Cedar Health', 'BluePeak Media', 'TerraBuild', 'Pioneer Foods',
  'Orchid Beauty', 'Summit Logistics', 'Harbor Finance', 'Vista Retail', 'Ironwood Manufacturing', 'Delta Cloud'];
const SUB_REGIONS = REGION_IDS;

function makeSubOffer() {
  const nw = Math.max(10e6, netWorth());
  const price = Math.max(2e6, nw * rnd(0.015, 0.035));
  return {
    id: uid(),
    name: pick(SUB_NAMES),
    industry: pick(INDUSTRY_IDS),
    region: pick(SUB_REGIONS),
    price,
    profit: price * rnd(0.008, 0.014),
    expiresTick: state.tick + 30
  };
}

function maybeSubOffers() {
  if (state.tick < (state.subsidiaries.nextOfferTick || 0)) return;
  state.subsidiaries.offers = state.subsidiaries.offers.filter(o => (o.expiresTick || 0) > state.tick);
  while (state.subsidiaries.offers.length < 2) state.subsidiaries.offers.push(makeSubOffer());
  state.subsidiaries.nextOfferTick = state.tick + 25;
}

function foundSubsidiary() {
  const cost = Math.max(1000000, state.cash * 0.1);
  if (state.cash < cost) { notify('Not enough cash to seed a subsidiary.', 'bad'); return; }
  if (state.subsidiaries.list.length >= subsidiarySlots()) { notify('No subsidiary slots available. Buy a Holding Company upgrade.', 'bad'); return; }
  const sub = {
    id: uid(),
    name: pick(SUB_NAMES),
    industry: pick(INDUSTRY_IDS),
    region: pick(SUB_REGIONS),
    value: cost,
    profit: cost * 0.012,
    foundedDay: state.day
  };
  state.cash -= cost;
  state.subsidiaries.list.push(sub);
  logEvent(`Founded subsidiary ${sub.name} in ${regionName(sub.region)} with ${money(cost)} seed capital.`);
  notify(`Subsidiary founded: ${sub.name}`, 'good');
  save(); refreshUI();
}

function buySubsidiary(id) {
  const offer = state.subsidiaries.offers.find(o => o.id === id);
  if (!offer) return;
  if (state.subsidiaries.list.length >= subsidiarySlots()) { notify('No subsidiary slots available.', 'bad'); return; }
  if (state.cash < offer.price) { notify('Not enough cash for this acquisition.', 'bad'); return; }
  state.cash -= offer.price;
  state.subsidiaries.list.push({
    id: offer.id, name: offer.name, industry: offer.industry, region: offer.region,
    value: offer.price, profit: offer.profit, foundedDay: state.day, acquired: true
  });
  state.subsidiaries.offers = state.subsidiaries.offers.filter(o => o.id !== id);
  logEvent(`Acquired ${offer.name} for ${money(offer.price)}.`);
  notify(`Acquired ${offer.name}.`, 'good');
  save(); refreshUI();
}

function advanceSubsidiaries() {
  for (const s of state.subsidiaries.list) {
    s.value += s.profit * 0.35;
    s.profit *= 1.0009;
  }
  maybeSubOffers();
}

/* ---------------- Stocks ---------------- */
function advanceStocks() {
  for (const s of state.stocks) {
    s.prev = s.price;
    const shock = Math.random() < 0.025 ? rnd(-0.12, 0.14) : 0;
    s.price = Math.max(1, s.price * (1 + rnd(-0.04, 0.045) + shock));
  }
  if (state.public && state.sharePrice > 0) {
    const eps = state.lastProfit / Math.max(1, netWorth());
    state.sharePrice = Math.max(0.5, state.sharePrice * (1 + clamp(eps * 1.5, -0.03, 0.05) + rnd(-0.012, 0.012)));
  }
}

function buyStock(id, qty) {
  const s = state.stocks.find(x => x.id === id);
  qty = Math.floor(qty);
  if (!s || !qty || qty <= 0) return;
  const cost = s.price * qty;
  if (state.cash < cost) { notify('Not enough cash for this trade.', 'bad'); return; }
  state.cash -= cost;
  state.portfolio[id] = (state.portfolio[id] || 0) + qty;
  if (!state.portfolioCost) state.portfolioCost = {};
  state.portfolioCost[id] = (state.portfolioCost[id] || 0) + cost;
  logEvent(`Bought ${fmt(qty, 0)} ${s.ticker} shares for ${money(cost)}.`);
  notify(`Bought ${fmt(qty, 0)} ${s.ticker}.`, 'good');
  save(); refreshUI();
}

function sellStock(id, qty) {
  const s = state.stocks.find(x => x.id === id);
  const owned = state.portfolio[id] || 0;
  qty = Math.min(Math.floor(qty), owned);
  if (!s || qty <= 0) return;
  const proceeds = s.price * qty;
  state.cash += proceeds;
  const avgCost = owned > 0 ? (state.portfolioCost[id] || 0) / owned : 0;
  state.portfolio[id] = owned - qty;
  if (!state.portfolioCost) state.portfolioCost = {};
  if (state.portfolio[id] <= 0) {
    delete state.portfolio[id];
    delete state.portfolioCost[id];
  } else {
    state.portfolioCost[id] = avgCost * state.portfolio[id];
  }
  logEvent(`Sold ${fmt(qty, 0)} ${s.ticker} shares for ${money(proceeds)}.`);
  notify(`Sold ${fmt(qty, 0)} ${s.ticker}.`, 'good');
  save(); refreshUI();
}

function goPublic() {
  if (state.public) return;
  const nw = netWorth();
  if (nw < 1e9) { notify('You need at least $1.00B group net worth to IPO.', 'bad'); return; }
  const valuation = nw * 1.4;
  const proceeds = valuation * 0.2;
  state.cash += proceeds;
  state.public = true;
  state.sharesOutstanding = 1e9;
  state.sharesPlayer = 0.8e9;
  state.sharePrice = valuation / state.sharesOutstanding;
  state.ipoProceeds = proceeds;
  state.stats.ipos += 1;
  state.books.cur.rev.investment += proceeds;
  state.lifetime.rev.investment += proceeds;
  logEvent(`IPO completed at ${money(state.sharePrice, 2)} per share — raised ${money(proceeds)}.`);
  notify(`IPO complete. Raised ${money(proceeds)}.`, 'good');
  save(); refreshUI();
}

/* ---------------- Leaderboard ---------------- */
function advanceLeaderboard() {
  for (const x of state.leaderboard) {
    x.nw *= 1 + 0.00003 + Math.random() * 0.00005;
  }
  if (Math.random() < 0.2) {
    for (const x of state.leaderboard) {
      if (Math.random() < 0.03) x.subs = clamp(x.subs + (Math.random() < 0.6 ? 1 : -1), 0, 20);
    }
  }
}

function rankInfo() {
  const nw = netWorth();
  const sorted = [...state.leaderboard].sort((a, b) => b.nw - a.nw);
  const above = sorted.filter(x => x.nw > nw).length;
  const threshold = sorted[49] ? sorted[49].nw : 0;
  return { rank: above + 1, ranked: above < 50, threshold, sorted, nw };
}

/* ---------------- Unlocks ---------------- */
function checkUnlocks() {
  for (const id of INDUSTRY_IDS) {
    const threshold = INDUSTRY_UNLOCKS[id] || 0;
    if (!threshold) continue;
    const key = 'unlock_' + id;
    if (netWorth() >= threshold && !state.flags[key]) {
      state.flags[key] = true;
      notify(`New industry unlocked: ${INDUSTRIES[id].name}`, 'good');
      logEvent(`Tech era expanded — ${INDUSTRIES[id].name} unlocked.`);
    }
  }
}

/* ---------------- Purchases ---------------- */
function buyBusiness(typeId, regionId) {
  const t = TYPE_BY_ID[typeId];
  if (!t) return;
  if (!isIndustryUnlocked(t.industry)) { notify(`${INDUSTRIES[t.industry].name} is still locked.`, 'bad'); return; }
  if (state.businesses.length >= businessSlots()) { notify('All business slots are full. Research more slots.', 'bad'); return; }
  const cost = businessCost(typeId, regionId);
  if (state.cash < cost) { notify('Not enough cash for this purchase.', 'bad'); return; }
  state.cash -= cost;
  state.businesses.push({
    uid: uid(), typeId, industry: t.industry, kind: t.kind, region: regionId,
    level: 1, invested: cost, boughtDay: state.day
  });
  logEvent(`Opened ${t.name} in ${regionName(regionId)} for ${money(cost)}.`);
  notify(`${t.name} opened in ${regionName(regionId)}.`, 'good');
  state.lastProfit = forecast().net;
  save(); refreshUI();
}

function upgradeBusiness(businessUid) {
  const b = state.businesses.find(x => x.uid === businessUid);
  if (!b) return;
  const cost = upgradeCost(b);
  if (state.cash < cost) { notify('Not enough cash for this upgrade.', 'bad'); return; }
  state.cash -= cost;
  b.level += 1;
  b.invested += cost;
  state.stats.upgrades += 1;
  logEvent(`${TYPE_BY_ID[b.typeId].name} in ${regionName(b.region)} upgraded to Lv ${b.level}.`);
  notify(`Upgraded to Lv ${b.level}.`, 'good');
  state.lastProfit = forecast().net;
  save(); refreshUI();
}

function sellBusiness(businessUid) {
  const b = state.businesses.find(x => x.uid === businessUid);
  if (!b) return;
  const value = sellValue(b);
  state.cash += value;
  state.businesses = state.businesses.filter(x => x.uid !== businessUid);
  logEvent(`Sold ${TYPE_BY_ID[b.typeId].name} in ${regionName(b.region)} for ${money(value)}.`);
  notify(`Business sold: +${money(value)}`, 'good');
  state.lastProfit = forecast().net;
  save(); refreshUI();
}

function buyResearch(id) {
  const r = RESEARCH_BY_ID[id];
  if (!r) return;
  const lvl = state.research[id] || 0;
  if (lvl >= r.max) { notify('This research is already maxed out.', 'bad'); return; }
  const cost = r.base * Math.pow(r.mult, lvl);
  if (state.cash < cost) { notify('Not enough cash for this research.', 'bad'); return; }
  state.cash -= cost;
  state.research[id] = lvl + 1;
  logEvent(`Research completed: ${r.name} Lv ${lvl + 1}.`);
  notify(`${r.name} upgraded to Lv ${lvl + 1}.`, 'good');
  state.lastProfit = forecast().net;
  save(); refreshUI();
}

function buildProject(id) {
  const p = PROJECT_BY_ID[id];
  if (!p) return;
  const lvl = state.megaprojects[id] || 0;
  if (lvl >= 3) { notify('This megaproject is complete.', 'bad'); return; }
  const cost = p.costs[lvl];
  if (state.cash < cost) { notify(`Need ${money(cost - state.cash)} more cash.`, 'bad'); return; }
  state.cash -= cost;
  state.megaprojects[id] = lvl + 1;
  state.legacy += 1;
  logEvent(`Megaproject built: ${p.name} Lv ${lvl + 1}. Legacy +1.`);
  notify(`${p.name} built. Legacy +1.`, 'good');
  state.lastProfit = forecast().net;
  save(); refreshUI();
}

/* ---------------- Bank ---------------- */
function creditLimit() { return Math.max(0, netWorth() * 0.8 - state.bank.debt); }

function bankBorrow(pct) {
  const limit = creditLimit();
  const amount = pct === 'max' ? limit : limit * (pct / 100);
  if (amount <= 0) { notify('No credit available.', 'bad'); return; }
  state.bank.debt += amount;
  state.cash += amount;
  logEvent(`Borrowed ${money(amount)} from the corporate bank.`);
  notify(`Borrowed ${money(amount)}.`, 'good');
  save(); refreshUI();
}
function bankRepay(pct) {
  const amount = pct === 'all' ? state.bank.debt : Math.min(state.bank.debt, state.cash * (pct / 100));
  if (amount <= 0) { notify('Nothing to repay.', 'bad'); return; }
  state.bank.debt -= amount;
  state.cash -= amount;
  logEvent(`Repaid ${money(amount)} of bank debt.`);
  notify(`Repaid ${money(amount)}.`, 'good');
  save(); refreshUI();
}
function bankSave(pct) {
  const amount = pct === 'all' ? state.cash : state.cash * (pct / 100);
  if (amount <= 0) { notify('No cash to save.', 'bad'); return; }
  state.cash -= amount;
  state.bank.savings += amount;
  logEvent(`Moved ${money(amount)} into savings.`);
  notify(`Saved ${money(amount)}.`, 'good');
  save(); refreshUI();
}
function bankWithdraw(pct) {
  const amount = pct === 'all' ? state.bank.savings : state.bank.savings * (pct / 100);
  if (amount <= 0) { notify('No savings to withdraw.', 'bad'); return; }
  state.bank.savings -= amount;
  state.cash += amount;
  logEvent(`Withdrew ${money(amount)} from savings.`);
  notify(`Withdrew ${money(amount)}.`, 'good');
  save(); refreshUI();
}

/* ---------------- Shop / group / daily ---------------- */
function shopCost(item) {
  const nw = Math.max(1, netWorth());
  if (item === 'vip') return Math.max(5e6, nw * 0.08);
  if (item === 'income') return Math.max(2e6, nw * 0.12);
  if (item === 'contract') return Math.max(1e6, nw * 0.1);
  if (item === 'startup') return Math.max(1e6, nw * 0.1);
  return 0;
}
function shopBuy(item) {
  if (item === 'vip') {
    if (state.vip) return;
    const cost = shopCost(item);
    if (state.cash < cost) { notify('Not enough cash for VIP.', 'bad'); return; }
    state.cash -= cost; state.vip = true;
    logEvent('VIP activated — +20% income permanently.');
    notify('VIP activated: +20% income.', 'good');
  } else if (item === 'income') {
    if (state.boost.perm >= 0.3) { notify('Permanent income boost is maxed.', 'bad'); return; }
    const cost = shopCost(item);
    if (state.cash < cost) { notify('Not enough cash for this boost.', 'bad'); return; }
    state.cash -= cost; state.boost.perm = Math.round((state.boost.perm + 0.1) * 100) / 100;
    logEvent('Permanent income boost purchased: +10%.');
    notify('+10% permanent income.', 'good');
  } else if (item === 'contract') {
    if ((state.contracts.extraSlots || 0) >= 2) { notify('Contract slots are maxed.', 'bad'); return; }
    const cost = shopCost(item);
    if (state.cash < cost) { notify('Not enough cash.', 'bad'); return; }
    state.cash -= cost; state.contracts.extraSlots = (state.contracts.extraSlots || 0) + 1;
    logEvent('Extra contract slot purchased.');
    notify('+1 contract slot.', 'good');
  } else if (item === 'startup') {
    if ((state.startups.extraSlots || 0) >= 2) { notify('Startup slots are maxed.', 'bad'); return; }
    const cost = shopCost(item);
    if (state.cash < cost) { notify('Not enough cash.', 'bad'); return; }
    state.cash -= cost; state.startups.extraSlots = (state.startups.extraSlots || 0) + 1;
    logEvent('Extra startup stake slot purchased.');
    notify('+1 startup stake slot.', 'good');
  }
  state.lastProfit = forecast().net;
  save(); refreshUI();
}
function joinGroup(key) {
  if (state.group[key]) return;
  state.group[key] = true;
  const labels = { joined: 'Joined the group', favorited: 'Favorited the game', installed: 'Installed the app' };
  logEvent(`${labels[key]} — +10% income.`);
  notify(`${labels[key]}: +10% income.`, 'good');
  state.lastProfit = forecast().net;
  save(); refreshUI();
}
function markInstalled(silent = false) {
  if (state.group.installed) return;
  state.group.installed = true;
  logEvent('App installed on this device — +10% income perk unlocked.');
  if (!silent) notify('App installed: +10% income.', 'good');
  state.lastProfit = forecast().net;
  save(); refreshUI();
}

function claimFreeReward() {
  if (state.tick < (state.freeRewardTick || 0)) { notify('Free reward is on cooldown.', 'bad'); return; }
  const gain = Math.max(10000, Math.abs(state.lastProfit) * 5);
  state.cash += gain;
  state.boost.temp = 0.1;
  state.boost.tempTicks = 20;
  state.freeRewardTick = state.tick + 60;
  state.books.cur.rev.investment += gain;
  state.lifetime.rev.investment += gain;
  logEvent(`Free reward claimed: ${money(gain)} and +10% income for 20 ticks.`);
  notify(`Free reward: +${money(gain)} and +10% income (20 ticks).`, 'good');
  save(); refreshUI();
}
function claimDaily() {
  if (Date.now() < state.dailyBonusAt) { notify('Daily bonus is not ready yet.', 'bad'); return; }
  const reward = Math.max(50000, Math.abs(state.lastProfit) * 10, netWorth() * 0.01);
  state.cash += reward;
  state.dailyBonusAt = Date.now() + 24 * 3600 * 1000;
  state.books.cur.rev.investment += reward;
  state.lifetime.rev.investment += reward;
  logEvent(`Daily bonus claimed: ${money(reward)}.`);
  notify(`Daily bonus: +${money(reward)}`, 'good');
  save(); refreshUI();
}
function sandboxBoost() {
  state.cash += 10e12;
  state.flags.sandbox = true;
  for (const id of INDUSTRY_IDS) state.flags['unlock_' + id] = true;
  logEvent('Sandbox boost applied: +$10.00T and all industries unlocked.');
  notify('Sandbox: +$10.00T cash, all industries unlocked.', 'good');
  state.lastProfit = forecast().net;
  save(); refreshUI();
}

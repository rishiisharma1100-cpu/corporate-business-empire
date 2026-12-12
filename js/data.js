'use strict';

/* =========================================================
   CORPORATE — data, catalogs, formatting, default state
   ========================================================= */

const SAVE_KEY = 'zen-corporate-save-v1';
const TICK_MS = 10000;
const SAVE_VERSION = 1;

const UNITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud', 'Dd'];

function fmt(n, dec = 2) {
  if (n === Infinity) return '∞';
  const neg = n < 0;
  n = Math.abs(n);
  if (!isFinite(n)) return '∞';
  if (n < 1000) {
    const v = n < 10 && Math.abs(n % 1) > 0.0001 ? n.toFixed(dec) : Math.round(n).toString();
    return (neg ? '-' : '') + v;
  }
  let i = 0;
  while (n >= 1000 && i < UNITS.length - 1) { n /= 1000; i++; }
  const d = n < 10 ? dec : n < 100 ? 1 : 0;
  return (neg ? '-' : '') + n.toFixed(d) + UNITS[i];
}

function money(n, dec = 2) {
  return (n < 0 ? '-$' : '$') + fmt(Math.abs(n || 0), dec);
}

function moneyShort(n) { return money(n, 1); }

function pct(n, dec = 1) {
  return (n >= 0 ? '+' : '') + n.toFixed(dec) + '%';
}

function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
function rnd(a, b) { return a + Math.random() * (b - a); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function uid() { return Math.random().toString(36).slice(2, 10); }
function roman(n) { return ['I','II','III','IV','V','VI','VII','VIII','IX','X'][n - 1] || String(n); }

/* ---------------- Regions ---------------- */
const HQ_REGION = 'apac';

const REGIONS = {
  na:   { id: 'na',   name: 'N. America',   short: 'N. America',   mult: 1.00, wage: 1.00, cost: 1.00, tax: 0.22 },
  sa:   { id: 'sa',   name: 'S. America',   short: 'S. America',   mult: 0.80, wage: 0.75, cost: 0.90, tax: 0.18 },
  eu:   { id: 'eu',   name: 'Europe',       short: 'Europe',       mult: 1.12, wage: 1.15, cost: 1.08, tax: 0.25 },
  me:   { id: 'me',   name: 'Africa & ME',  short: 'Africa & ME',  mult: 0.70, wage: 0.60, cost: 0.80, tax: 0.14 },
  apac: { id: 'apac', name: 'Asia-Pacific', short: 'Asia-Pacific', mult: 1.25, wage: 1.05, cost: 1.05, tax: 0.20 }
};
const REGION_IDS = Object.keys(REGIONS);

/* ---------------- Industries ---------------- */
const INDUSTRIES = {
  packagedFood: { name: 'Packaged Food',  icon: '🥫', product: 'Packaged Food',  price: 8,     material: 2.4,   goods: true },
  clothing:     { name: 'Clothing',       icon: '👕', product: 'Clothing',       price: 55,    material: 9,     goods: true },
  furniture:    { name: 'Furniture',      icon: '🛋️', product: 'Furniture',      price: 320,   material: 38,    goods: true },
  automobiles:  { name: 'Automobiles',    icon: '🚗', product: 'Automobiles',    price: 28000, material: 9500,  goods: true },
  luxury:       { name: 'Luxury Goods',   icon: '💎', product: 'Luxury Goods',   price: 2200,  material: 600,   goods: true },
  pharma:       { name: 'Pharma',         icon: '💊', product: 'Pharmaceuticals', price: 85,   material: 22,    goods: true },
  energy:       { name: 'Energy',         icon: '⚡', product: 'Clean Energy',   price: 24,    material: 4.5,   goods: false },
  media:        { name: 'Media',          icon: '📺', product: 'Media Ads',      price: 0,     material: 0,     goods: false },
  realEstate:   { name: 'Real Estate',    icon: '🏢', product: 'Rent',           price: 0,     material: 0,     goods: false },
  retail:       { name: 'Retail',         icon: '🛍️', product: 'Retail Sales',   price: 0,     material: 0,     goods: false },
  aiSoftware:   { name: 'AI Software',    icon: '🤖', product: 'AI Software',    price: 0,     material: 0,     goods: false },
  aerospace:    { name: 'Aerospace',      icon: '🚀', product: 'Aerospace',      price: 0,     material: 0,     goods: false },
  spaceMining:  { name: 'Space Mining',   icon: '☄️', product: 'Rare Ores',      price: 0,     material: 0,     goods: false }
};
const INDUSTRY_IDS = Object.keys(INDUSTRIES);
const GOODS_INDUSTRIES = INDUSTRY_IDS.filter(id => INDUSTRIES[id].goods);

/* Industry unlocks (net worth) */
const INDUSTRY_UNLOCKS = {
  packagedFood: 0,
  clothing: 0,
  furniture: 0,
  luxury: 0,
  pharma: 0,
  energy: 0,
  media: 0,
  realEstate: 0,
  retail: 0,
  automobiles: 25e6,
  aiSoftware: 5e9,
  aerospace: 50e9,
  spaceMining: 250e9
};

/* ---------------- Business types ---------------- */
const TYPES = [
  { id: 'foodStore',       name: 'Grocery Store',        industry: 'packagedFood', kind: 'store',    cost: 30000,  units: 160, wage: 120 },
  { id: 'foodFactory',     name: 'Food Factory',         industry: 'packagedFood', kind: 'factory',  cost: 65000,  units: 180, wage: 150 },
  { id: 'clothingStore',   name: 'Fashion Store',        industry: 'clothing',     kind: 'store',    cost: 160000, units: 55,  wage: 350 },
  { id: 'clothingFactory', name: 'Garment Factory',      industry: 'clothing',     kind: 'factory',  cost: 300000, units: 70,  wage: 500 },
  { id: 'furnitureStore',  name: 'Furniture Showroom',   industry: 'furniture',    kind: 'store',    cost: 550000, units: 30,  wage: 600 },
  { id: 'furnitureFactory',name: 'Furniture Plant',      industry: 'furniture',    kind: 'factory',  cost: 1100000,units: 40,  wage: 1200 },
  { id: 'autoDealer',      name: 'Auto Dealership',      industry: 'automobiles',  kind: 'store',    cost: 9000000,units: 12,  wage: 8000 },
  { id: 'autoFactory',     name: 'Auto Factory',         industry: 'automobiles',  kind: 'factory',  cost: 9000000,units: 16,  wage: 3000 },
  { id: 'luxuryBoutique',  name: 'Luxury Boutique',      industry: 'luxury',       kind: 'store',    cost: 1600000,units: 22,  wage: 7000 },
  { id: 'luxuryAtelier',   name: 'Luxury Atelier',       industry: 'luxury',       kind: 'factory',  cost: 3200000,units: 30,  wage: 2000 },
  { id: 'pharmacy',        name: 'Pharmacy Chain',       industry: 'pharma',       kind: 'store',    cost: 380000, units: 120, wage: 900 },
  { id: 'pharmaPlant',     name: 'Pharma Plant',         industry: 'pharma',       kind: 'factory',  cost: 700000, units: 90,  wage: 400 },
  { id: 'mediaHouse',      name: 'Media House',          industry: 'media',        kind: 'media',    cost: 650000, units: 0,   wage: 450,  profit: 7000 },
  { id: 'adNetwork',       name: 'Ad Network',           industry: 'media',        kind: 'media',    cost: 2200000,units: 0,   wage: 1600, profit: 24000 },
  { id: 'officeTower',     name: 'Office Tower',         industry: 'realEstate',   kind: 'realestate',cost: 1800000,units: 0,  wage: 900,  profit: 20000 },
  { id: 'smartCity',       name: 'Smart City',           industry: 'realEstate',   kind: 'realestate',cost: 12000000,units: 0, wage: 5000, profit: 130000 },
  { id: 'retailStore',     name: 'Retail Store',         industry: 'retail',       kind: 'service',  cost: 220000, units: 0,   wage: 500,  profit: 2600 },
  { id: 'retailEmpire',    name: 'Global Retail Empire', industry: 'retail',       kind: 'service',  cost: 18000000,units: 0,  wage: 4000, profit: 195000 },
  { id: 'solarFarm',       name: 'Solar Farm',           industry: 'energy',       kind: 'service',  cost: 2400000,units: 0,   wage: 900,  profit: 26000 },
  { id: 'fusionPlant',     name: 'Fusion Plant',         industry: 'energy',       kind: 'service',  cost: 60000000,units: 0,  wage: 18000,profit: 650000 },
  { id: 'aiLab',           name: 'AI Lab',               industry: 'aiSoftware',   kind: 'service',  cost: 22000000,units: 0,  wage: 8000, profit: 240000 },
  { id: 'aerospacePlant',  name: 'Aerospace Plant',      industry: 'aerospace',    kind: 'service',  cost: 180000000,units: 0,wage: 60000,profit: 1900000 },
  { id: 'spaceMine',       name: 'Space Mine',           industry: 'spaceMining',  kind: 'service',  cost: 1200000000,units: 0,wage: 350000,profit: 12500000 }
];
const TYPE_BY_ID = Object.fromEntries(TYPES.map(t => [t.id, t]));

/* ---------------- Market news ---------------- */
const NEWS = [
  { text: 'Wholesalers are paying premium prices',                   kind: 'contract', value: 0.25 },
  { text: 'Property boom in Asia-Pacific',                            kind: 'demand',   industry: 'realEstate', region: 'apac', value: 0.25 },
  { text: 'Cheap Luxury Goods materials flood the market',            kind: 'material', industry: 'luxury',     value: -0.30 },
  { text: 'Packaged Food sales slump in Europe',                      kind: 'demand',   industry: 'packagedFood', region: 'eu', value: -0.20 },
  { text: 'Advertising market heats up',                              kind: 'profit',   industry: 'media',      value: 0.25 },
  { text: 'Supply shortage pushes Automobiles material costs up',     kind: 'material', industry: 'automobiles', value: 0.30 },
  { text: 'Furniture material costs up',                              kind: 'material', industry: 'furniture',  value: 0.25 },
  { text: 'Energy demand surges worldwide',                           kind: 'profit',   industry: 'energy',     value: 0.20 },
  { text: 'AI investment boom lifts software margins',                kind: 'profit',   industry: 'aiSoftware', value: 0.30 },
  { text: 'Cheap Clothing imports hit the market',                    kind: 'material', industry: 'clothing',   value: -0.20 },
  { text: 'Tourism rebound lifts Retail sales',                       kind: 'profit',   industry: 'retail',     value: 0.20 },
  { text: 'Space contracts dry up this quarter',                      kind: 'profit',   industry: 'spaceMining',value: -0.20 },
  { text: 'Pharma demand climbs as flu season starts',                kind: 'demand',   industry: 'pharma',     value: 0.20 },
  { text: 'Aerospace orders hit record highs',                        kind: 'profit',   industry: 'aerospace',  value: 0.20 }
];

/* ---------------- Research ---------------- */
const RESEARCH = [
  { id: 'efficiency', name: 'Operating Efficiency', icon: '⚙️', desc: '+6% income per level',                 base: 250000, mult: 2.55, max: 10 },
  { id: 'demand',     name: 'Store Demand',         icon: '📈', desc: '+8% store capacity per level',         base: 400000, mult: 2.55, max: 10 },
  { id: 'output',     name: 'Factory Output',       icon: '🏭', desc: '+8% factory output per level',         base: 400000, mult: 2.55, max: 10 },
  { id: 'contracts',  name: 'Contract Desk',        icon: '📦', desc: '+10% contract payouts per level',      base: 300000, mult: 2.45, max: 8 },
  { id: 'slots',      name: 'Business Slots',       icon: '🧩', desc: '+4 business slots per level',          base: 1000000,mult: 2.8,  max: 8 },
  { id: 'tax',        name: 'Tax Optimization',     icon: '🧾', desc: '−1.5% effective tax per level',        base: 5000000,mult: 3.1,  max: 8 },
  { id: 'subsidiary', name: 'Holding Company',      icon: '🏛️', desc: '+1 subsidiary slot per level',         base: 50000000,mult: 3.2, max: 3 },
  { id: 'startup',    name: 'Venture Desk',         icon: '🚀', desc: '+1 startup stake slot per level',      base: 20000000,mult: 2.9, max: 2 }
];
const RESEARCH_BY_ID = Object.fromEntries(RESEARCH.map(r => [r.id, r]));

/* ---------------- Megaprojects ---------------- */
const PROJECTS = [
  { id: 'satellite', name: 'Satellite Network',  icon: '🛰️', desc: 'Global coverage puts your brands on every screen: more customers at every store.', now: '+5% store demand', next: '+10% store demand', costs: [250e9, 3e12, 25e12] },
  { id: 'deepSea',   name: 'Deep-Sea Mining',    icon: '🌊', desc: 'Your own fleet mines the ocean floor: cheaper materials for every factory.', now: '−5% factory materials', next: '−10% factory materials', costs: [250e9, 3e12, 25e12] },
  { id: 'fusion',    name: 'Fusion Power Grid',  icon: '⚛️', desc: 'Cheap clean power runs more automation at every site: lower wages everywhere.', now: '−4% wages', next: '−8% wages', costs: [400e9, 5e12, 40e12] },
  { id: 'arcology',  name: 'Arcology Cities',    icon: '🏙️', desc: 'Self-contained mega cities full of tenants: more rent from every property.', now: '+8% rent', next: '+16% rent', costs: [600e9, 8e12, 60e12] }
];
const PROJECT_BY_ID = Object.fromEntries(PROJECTS.map(p => [p.id, p]));

/* ---------------- Stocks ---------------- */
function defaultStocks() {
  const rows = [
    ['atls', 'Atlas Motor',      'ATLS', 'Automotive', 36.96],
    ['hlxp', 'Helix Pharma',     'HLXP', 'Healthcare', 78.58],
    ['nova', 'Nova Systems',     'NOVA', 'Technology', 222.12],
    ['grdn', 'Garden Foods',     'GRDN', 'Consumer',   28.84],
    ['sky',  'Skyline Air',      'SKYA', 'Travel',     22.91],
    ['terra','Terra Energy',     'TERA', 'Energy',     81.80],
    ['orb',  'Orbital Works',    'ORBW', 'Aerospace',  412.40],
    ['vant', 'Vantage Media',    'VNTA', 'Media',      64.15],
    ['meri', 'Meridian Bank',    'MRDN', 'Financials', 158.32],
    ['kest', 'Kestrel Robotics', 'KSTR', 'Technology', 305.75],
    ['sola', 'Solace Health',    'SLCH', 'Healthcare', 112.40],
    ['iron', 'Ironclad Logistics','IRCL','Logistics',  47.63],
    ['lume', 'Lumen Retail',     'LMNR', 'Retail',     19.88],
    ['quan', 'Quantum Labs',     'QNTL', 'Technology', 540.10]
  ];
  return rows.map(([id, name, ticker, sector, price]) => ({
    id, name, ticker, sector, price, prev: price,
    shares: 1e9 + Math.floor(Math.random() * 9e9),
    div: 0.0007 + Math.random() * 0.0016
  }));
}

/* ---------------- Leaderboard ---------------- */
function makeLeaderboard() {
  const prefixes = ['DUSCORE', 'Seles Beck', 'Faustian', 'NEBU', 'HARV', 'MMECOM', 'Meridian', 'Orion', 'Vanta', 'Helios',
    'Astra', 'Nova', 'Atlas', 'Kestrel', 'Solace', 'Lumen', 'Quantum', 'Terra', 'Skyline', 'Ironclad',
    'Garden', 'Pacific', 'Northwind', 'Silverline', 'Redwood', 'Bluechip', 'Cobalt', 'Evergreen', 'Horizon', 'Aurora',
    'Vertex', 'Pinnacle', 'Cardinal', 'Summit', 'Onyx', 'Zenith', 'Halcyon', 'Beacon', 'Crestline', 'Monarch',
    'Sable', 'Titan', 'Vanguard', 'Westgate', 'Apex', 'Contour', 'Delphi', 'Eclipse', 'Foundry', 'Granite',
    'Harbor', 'Indigo', 'Junction', 'Keystone', 'Legacy', 'Mosaic', 'Northstar', 'Obsidian', 'Paragon', 'Quarry'];
  const suffixes = ['Ltd', 'Group', 'Holding GmbH', 'Capital', 'Corp', 'Industries', 'Ventures', 'Partners', 'Trust', 'Systems'];
  const out = [];
  const top = 14.954;   // ~$900T for the #1 group
  const bottom = 6.9;   // ~$8M for the #60 group
  for (let i = 0; i < 60; i++) {
    const logNw = top - (top - bottom) * (i / 59);
    const nw = Math.pow(10, logNw) * rnd(0.9, 1.1);
    out.push({
      id: 'npc' + i,
      name: prefixes[i] + ' ' + suffixes[i % suffixes.length],
      nw,
      status: Math.random() < 0.55 ? 'Public' : 'Private',
      subs: Math.floor(rnd(0, 13))
    });
  }
  out.sort((a, b) => b.nw - a.nw);
  return out;
}

/* ---------------- Directors ---------------- */
function makeDirectors() {
  return [
    { id: 'growth',  name: 'Victoria Hale',  role: 'Growth Director',   mood: 72, color: 'a' },
    { id: 'finance', name: 'Marcus Chen',    role: 'Finance Director',  mood: 100, color: 'b' },
    { id: 'brand',   name: 'Amara Okafor',   role: 'Brand Director',    mood: 23, color: 'c' },
    { id: 'holder',  name: 'Sofia Lindqvist',role: 'Shareholder Rep',   mood: 100, color: 'd' }
  ];
}

/* ---------------- Books ---------------- */
const REV_KEYS = ['retail', 'wholesale', 'contracts', 'media', 'rent', 'services', 'investment', 'subsidiaries'];
const EXP_KEYS = ['materials', 'stock', 'wages', 'upkeep', 'tax', 'dividends', 'interest', 'penalties'];

function emptyRev() { return Object.fromEntries(REV_KEYS.map(k => [k, 0])); }
function emptyExp() { return Object.fromEntries(EXP_KEYS.map(k => [k, 0])); }
function emptyBooks(month = 1) {
  return {
    month, day: 1,
    cur: { rev: emptyRev(), exp: emptyExp() },
    last: { rev: emptyRev(), exp: emptyExp() }
  };
}

/* ---------------- Default state ---------------- */
function defaultState() {
  const now = Date.now();
  const firstNews = { ...NEWS[0] };
  return {
    version: SAVE_VERSION,
    company: 'ZEN',
    day: 1,
    tick: 0,
    cash: 50000,
    public: false,
    sharePrice: 0,
    sharesOutstanding: 0,
    sharesPlayer: 0,
    ipoProceeds: 0,
    businesses: [],
    baseSlots: 12,
    research: { efficiency: 0, demand: 0, output: 0, contracts: 0, slots: 0, tax: 0, subsidiary: 0, startup: 0 },
    contracts: { active: [], offers: [], nextOffersTick: 18, completed: 0 },
    board: { directors: makeDirectors(), nextMeetingTick: 20, inbox: [], nextInboxTick: 10 },
    subsidiaries: { list: [], offers: [], slots: 5, nextSlotNetWorth: 5e12, nextOfferTick: 20 },
    startups: { stakes: [], pitches: [], slots: 4, nextPitchTick: 10, earned: 0 },
    megaprojects: { satellite: 0, deepSea: 0, fusion: 0, arcology: 0 },
    legacy: 0,
    bank: { debt: 0, savings: 0 },
    stocks: defaultStocks(),
    portfolio: {},
    portfolioCost: {},
    group: { joined: false, favorited: false, installed: false },
    vip: false,
    boost: { perm: 0, temp: 0, tempTicks: 0 },
    news: { index: 0, effect: firstNews, ticksLeft: 5, history: [{ ...firstNews, day: 1 }] },
    stats: { upgrades: 0, contractsDone: 0, ipos: 0, bestNetWorth: 0, startupEarned: 0, totalTicks: 0, founderPoints: 0 },
    books: emptyBooks(1),
    lifetime: { rev: emptyRev(), exp: emptyExp() },
    lastEcon: null,
    lastProfit: 0,
    dailyBonusAt: 0,
    freeRewardTick: 0,
    log: [],
    leaderboard: makeLeaderboard(),
    settings: { speed: 1 },
    flags: { sandbox: false, welcomed: false, freeRewardClaimed: false, leaderboardV2: true },
    lastSave: now,
    createdAt: now
  };
}

/* ---------------- Deep merge for save migration ---------------- */
function mergeDefaults(base, saved) {
  if (Array.isArray(base)) return Array.isArray(saved) ? saved : base;
  if (base && typeof base === 'object') {
    const out = { ...base };
    if (saved && typeof saved === 'object') {
      for (const k of Object.keys(saved)) {
        out[k] = k in base ? mergeDefaults(base[k], saved[k]) : saved[k];
      }
    }
    return out;
  }
  return saved === undefined || saved === null ? base : saved;
}

/* ---------------- Small helpers ---------------- */
function regionName(id) { return (REGIONS[id] || REGIONS.na).name; }
function industryName(id) { return (INDUSTRIES[id] || {}).name || id; }

function monthProgress(state) {
  const day = ((state.tick % 30) + 30) % 30 + 1;
  return { day, month: state.books.month };
}

function totalRev(b) { return REV_KEYS.reduce((s, k) => s + (b.rev[k] || 0), 0); }
function totalExp(b) { return EXP_KEYS.reduce((s, k) => s + (b.exp[k] || 0), 0); }

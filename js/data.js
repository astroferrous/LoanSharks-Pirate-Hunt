'use strict';
// Reads the three published tabs (Fleets, Bounties, Hunt Report) and builds the hunt state.
// With no sheet links in js/config.js, it uses the sample hunt from js/demo.js instead.

const LIVE = Object.values(EVENT.sheets).every(Boolean);
const CACHE_KEY = 'pirate-hunt-v1:' + Object.values(EVENT.sheets).join('|');
const norm = value => String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const RESULTS = new Set(['HIT', 'MISS', 'REPEAT']);
// A formula that breaks shows an error such as #VALUE!, #N/A or #REF! instead of its value.
// Those are never real data, so every cell read from the sheet treats them as blank.
const SHEET_ERROR = /^#(NULL!|DIV\/0!|VALUE!|REF!|NAME\?|NUM!|N\/A|ERROR!|SPILL!|CALC!|GETTING_DATA)/i;
const sheetValue = value => { const text = String(value ?? '').trim(); return SHEET_ERROR.test(text) ? '' : text; };

// ---------------------------------------------------------------- fetching
// Every tab is read as CSV: Google's "Web page" (pubhtml) links now draw their table with
// JavaScript, so there's no table in the HTML to read. A pubhtml link from js/config.js is turned
// into the same tab's CSV link (/pub?gid=...&single=true&output=csv), which Google serves to any site.
function tabURL(link) {
  const url = new URL(link);
  if (url.pathname.endsWith('/pubhtml')) url.pathname = url.pathname.replace(/\/pubhtml$/, '/pub');
  if (url.pathname.endsWith('/pub')) {
    url.searchParams.set('single', 'true');
    url.searchParams.set('output', 'csv');
    url.searchParams.delete('headers');
  }
  url.searchParams.set('_refresh', Date.now().toString());
  return url;
}
// Splits CSV text into rows of trimmed cells. Quoted cells may hold commas, quotes ("") and line breaks.
function csvRows(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(sheetValue(cell)); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(sheetValue(cell)); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell || row.length) { row.push(sheetValue(cell)); rows.push(row); }
  return rows;
}
async function fetchTab(link) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(tabURL(link), { credentials: 'omit', cache: 'no-store', signal: controller.signal });
    if (!response.ok) throw Error('Google returned HTTP ' + response.status + '.');
    const text = await response.text();
    if (/^\s*</.test(text)) throw Error('Google sent a web page instead of the tab\'s data. Check the tab is published.');
    return csvRows(text);
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------- parsing
function findHeader(rows, needed, tab) {
  const index = rows.findIndex(row => needed.every(name => row.some(cell => norm(cell) === name)));
  if (index < 0) throw Error('The published ' + tab + ' tab is missing its header row.');
  const headers = rows[index].map(norm);
  return { index, col: name => headers.indexOf(name), headers };
}
function parseFleets(rows) {
  const h = findHeader(rows, ['fleet', 'admiral'], 'Fleets');
  const fleets = [];
  for (const row of rows.slice(h.index + 1)) {
    const name = row[h.col('fleet')]?.trim();
    if (!name) continue;
    const crew = (row[h.col('crew')] || '').split(/[,;\n]/).map(s => s.trim()).filter(Boolean);
    fleets.push({ name, admiral: row[h.col('admiral')]?.trim() || '', crew });
  }
  if (fleets.length < 2) throw Error('The Fleets tab needs at least two fleets.');
  return fleets;
}
function parseBounties(rows, fleets) {
  const h = findHeader(rows, ['task', 'shots'], 'Bounties');
  const fleetCols = fleets.map(f => h.col(norm(f.name)));
  const tasks = [];
  for (const row of rows.slice(h.index + 1)) {
    const name = row[h.col('task')]?.trim();
    if (!name) continue;
    const number = text => { const n = parseFloat(String(text ?? '').replace(/,/g, '')); return Number.isFinite(n) ? n : 0; };
    tasks.push({
      name,
      category: row[h.col('category')]?.trim() || 'Bounties',
      details: row[h.col('details')]?.trim() || '',
      shots: number(row[h.col('shots')]),
      limit: number(row[h.col('limit')]) || 1,
      icon: row[h.col('icon')]?.trim() || '',
      claims: fleetCols.map(c => (c < 0 ? 0 : number(row[c]))),
    });
  }
  return tasks;
}
function parseReport(rows) {
  const h = findHeader(rows, ['fleet', 'square', 'result'], 'Hunt Report');
  const shots = [];
  for (const row of rows.slice(h.index + 1)) {
    const result = (row[h.col('result')] || '').trim().toUpperCase();
    if (!RESULTS.has(result)) continue;   // blank rows and rows the admin still has to fix
    shots.push({
      number: +row[h.col('')] || shots.length + 1,
      time: row[h.col('time')] || '',
      from: row[h.col('fleet')].trim(),
      square: row[h.col('square')].trim().toUpperCase(),
      result,
      sunk: row[h.col('sunkship')]?.trim() || '',
      sunkSquares: (row[h.col('sunksquares')] || '').toUpperCase().split(/\s+/).filter(Boolean),
    });
  }
  return shots;
}

// ---------------------------------------------------------------- the hunt
// Every fleet hunts its own pirate fleet, so each shot lands on the firing fleet's own pirate chart.
function buildBattle(raw) {
  const fleets = parseFleets(raw.fleets);
  const tasks = parseBounties(raw.bounties, fleets);
  const shots = parseReport(raw.report);
  const byName = new Map(fleets.map((f, i) => [norm(f.name), i]));
  fleets.forEach((fleet, i) => Object.assign(fleet, {
    index: i,
    colour: EVENT.colours[i % EVENT.colours.length],
    earned: tasks.reduce((sum, t) => sum + t.shots * t.claims[i], 0),
    fired: 0,
    chart: new Map(),      // square -> shot on this fleet's pirate chart
    sunk: [],              // pirate ships sunk: { ship, squares, shot }
    hits: 0,
  }));
  const shipCount = EVENT.ships.length;
  const finishers = [];
  for (const shot of shots) {
    const from = byName.get(norm(shot.from));
    if (from === undefined) continue;
    const fleet = fleets[from];
    if (fleet.finishedBy) continue;   // the sheet refuses these; ignore any that slip through
    shot.fleet = fleet;
    fleet.fired++;
    if (shot.result !== 'REPEAT') fleet.chart.set(shot.square, shot);
    if (shot.result === 'HIT') fleet.hits++;
    if (shot.sunk) fleet.sunk.push({ ship: shot.sunk, squares: shot.sunkSquares, shot });
    if (fleet.sunk.length >= shipCount) { fleet.finishedBy = shot; finishers.push(fleet); }
  }
  for (const fleet of fleets) {
    fleet.ammo = fleet.earned - fleet.fired;
    fleet.finished = Boolean(fleet.finishedBy);
  }
  // Finishers in the order they sank their last pirate, then everyone else by ships sunk, hits and fewest shots.
  const hunting = fleets.filter(f => !f.finished)
    .sort((a, b) => b.sunk.length - a.sunk.length || b.hits - a.hits || a.fired - b.fired);
  const standings = [...finishers, ...hunting];
  standings.forEach((fleet, i) => { fleet.place = i + 1; });
  return {
    fleets, tasks, standings,
    shots: shots.filter(s => s.fleet),
    winner: finishers[0] || null,
    ammoOnOffer: tasks.reduce((sum, t) => sum + t.shots * t.limit, 0),
  };
}

// ---------------------------------------------------------------- loading with a saved copy
function savedRaw() {
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (saved?.raw) { buildBattle(saved.raw); return saved; }
  } catch {}
  return null;
}
async function loadRaw() {
  if (!LIVE) return { raw: demoRaw(new URLSearchParams(location.search).get('demo')), at: null, demo: true };
  const [fleets, bounties, report] = await Promise.all(
    [EVENT.sheets.fleets, EVENT.sheets.bounties, EVENT.sheets.report].map(fetchTab));
  const raw = { fleets, bounties, report };
  buildBattle(raw);   // throws if a tab is unreadable, so a bad read never replaces a good one
  const snapshot = { raw, at: new Date().toISOString() };
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(snapshot)); } catch {}
  return snapshot;
}

// Calls render(battle, status) now, then again on every refresh.
function watchBattle(render) {
  let busy = false;
  const saved = LIVE ? savedRaw() : null;
  if (saved) render(buildBattle(saved.raw), { at: saved.at, stale: true });
  async function refresh() {
    if (busy) return;
    busy = true;
    try {
      const snap = await loadRaw();
      render(buildBattle(snap.raw), { at: snap.at, demo: snap.demo });
    } catch (error) {
      const fallback = savedRaw();
      render(fallback ? buildBattle(fallback.raw) : null, { at: fallback?.at, error: error.message || String(error) });
    } finally {
      busy = false;
    }
  }
  refresh();
  if (LIVE) {
    setInterval(() => { if (!document.hidden) refresh(); }, EVENT.refreshSeconds * 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  }
  return refresh;
}

'use strict';
// Reads the three published tabs (Fleets, Bounties, Battle Report) and builds the battle state.
// With no sheet links in js/config.js, it uses the sample battle from js/demo.js instead.

const LIVE = Object.values(EVENT.sheets).every(Boolean);
const CACHE_KEY = 'fleet-royale-v1:' + Object.values(EVENT.sheets).join('|');
const norm = value => String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const RESULTS = new Set(['HIT', 'MISS', 'REPEAT']);

// ---------------------------------------------------------------- fetching
function tabURL(link) {
  const url = new URL(link);
  if (url.pathname.endsWith('/pubhtml')) {
    url.searchParams.set('single', 'true');
    url.searchParams.set('headers', 'false');
  }
  url.searchParams.set('_refresh', Date.now().toString());
  return url;
}
function tableRows(html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  return Array.from(template.content.querySelectorAll('table tr'), row =>
    Array.from(row.cells).filter(cell => cell.tagName === 'TD').map(cell => cell.textContent.trim()));
}
async function fetchTab(link) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(tabURL(link), { credentials: 'omit', cache: 'no-store', signal: controller.signal });
    if (!response.ok) throw Error('Google returned HTTP ' + response.status + '.');
    return tableRows(await response.text());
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
  const h = findHeader(rows, ['firingfleet', 'targetfleet', 'square', 'result'], 'Battle Report');
  const shots = [];
  for (const row of rows.slice(h.index + 1)) {
    const result = (row[h.col('result')] || '').trim().toUpperCase();
    if (!RESULTS.has(result)) continue;   // blank rows and rows the admin still has to fix
    shots.push({
      number: +row[h.col('')] || shots.length + 1,
      time: row[h.col('time')] || '',
      from: row[h.col('firingfleet')].trim(),
      to: row[h.col('targetfleet')].trim(),
      square: row[h.col('square')].trim().toUpperCase(),
      result,
      sunk: row[h.col('sunkship')]?.trim() || '',
      sunkSquares: (row[h.col('sunksquares')] || '').toUpperCase().split(/\s+/).filter(Boolean),
    });
  }
  return shots;
}

// ---------------------------------------------------------------- the battle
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
    incoming: new Map(),   // square -> shot
    sunk: [],              // { ship, squares, shot }
    hitsTaken: 0,
  }));
  for (const shot of shots) {
    const from = byName.get(norm(shot.from)), to = byName.get(norm(shot.to));
    if (from === undefined || to === undefined) continue;
    shot.fromFleet = fleets[from];
    shot.toFleet = fleets[to];
    shot.fromFleet.fired++;
    if (shot.result !== 'REPEAT') shot.toFleet.incoming.set(shot.square, shot);
    if (shot.result === 'HIT') shot.toFleet.hitsTaken++;
    if (shot.sunk) shot.toFleet.sunk.push({ ship: shot.sunk, squares: shot.sunkSquares, shot });
  }
  const shipCount = EVENT.ships.length;
  for (const fleet of fleets) {
    fleet.ammo = fleet.earned - fleet.fired;
    fleet.afloat = shipCount - fleet.sunk.length;
    fleet.eliminated = fleet.sunk.length >= shipCount;
    fleet.eliminatedBy = fleet.eliminated ? fleet.sunk[shipCount - 1].shot : null;
  }
  const alive = fleets.filter(f => !f.eliminated);
  return {
    fleets, tasks, shots,
    winner: alive.length === 1 && shots.length ? alive[0] : null,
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

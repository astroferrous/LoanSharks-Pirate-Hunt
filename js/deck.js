'use strict';
// Admiral's Deck: an Admiral signs in with their fleet's passphrase and fires at their own pirates.
// Shots go to the event sheet's Apps Script (EVENT.fireUrl), which logs them and answers hit or miss.
// The pirate layouts stay in the sheet: the page only ever learns this fleet's own results.

VIEWS.deck = (() => {

const KEY = 'pirate-hunt-deck';
const root = h('div', { class: 'deck' });
let pass = '';
try { pass = localStorage.getItem(KEY) || ''; } catch {}
let data = null;        // this fleet's state from the sheet: { fleet, admiral, ammo, earned, fired, shots, finished }
let target = null;      // the square picked, waiting for Fire
let busy = false;
let message = null;     // { kind: 'error' | 'hit' | 'miss' | 'sunk' | 'info', text }
let colours = new Map();
let started = false;

// The sheet's script sends cells as displayed, so a broken formula can arrive as #VALUE! or #N/A.
// Blank those out, so a hit is never reported as sinking a ship called "#VALUE!".
function clean(answer) {
  if (!answer || typeof answer !== 'object') return answer;
  const shot = s => s && { ...s, result: sheetValue(s.result).toUpperCase(), sunk: sheetValue(s.sunk), sunkSquares: sheetValue(s.sunkSquares) };
  if (answer.shot) answer.shot = shot(answer.shot);
  if (Array.isArray(answer.shots)) {
    answer.shots = answer.shots.map(shot);
    const ships = new Set(answer.shots.filter(s => s.sunk).map(s => s.sunk.toLowerCase()));
    answer.finished = ships.size >= EVENT.ships.length;
  }
  return answer;
}

async function call(request) {
  if (!EVENT.fireUrl) return clean(await demoDeck(request));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    // A plain-text body keeps this a "simple" request, which Apps Script answers without a CORS preflight.
    const response = await fetch(EVENT.fireUrl, { method: 'POST', body: JSON.stringify(request), signal: controller.signal });
    if (!response.ok) throw Error('The sheet returned HTTP ' + response.status + '.');
    return clean(await response.json());
  } catch (error) {
    throw Error(error.name === 'AbortError' ? 'The sheet took too long to answer.' : (error.message || String(error)));
  } finally {
    clearTimeout(timer);
  }
}

async function send(request) {
  busy = true;
  draw();
  try {
    const answer = await call({ ...request, pass });
    if (answer.signedOut) signOut(answer.error);
    else {
      if (answer.fleet) data = answer;
      if (!answer.ok) message = { kind: 'error', text: answer.error || 'Something went wrong.' };
      return answer;
    }
  } catch (error) {
    message = { kind: 'error', text: 'Couldn\'t reach the cannons: ' + error.message };
  } finally {
    busy = false;
    draw();
  }
  return null;
}

async function signIn(entered) {
  pass = entered.trim();
  message = null;
  const answer = await send({ action: 'login' });
  if (answer?.ok) {
    try { localStorage.setItem(KEY, pass); } catch {}
    draw();
  }
}

function signOut(error) {
  pass = '';
  data = null;
  target = null;
  message = error ? { kind: 'error', text: error } : null;
  try { localStorage.removeItem(KEY); } catch {}
  draw();
}

async function fire() {
  if (!target || busy) return;
  const square = target;
  message = null;
  const answer = await send({ action: 'fire', square });
  if (!answer?.ok) return;
  target = null;
  const shot = answer.shot;
  message = shot.sunk
    ? { kind: 'sunk', text: square + ': HIT! You sank the pirate ' + shot.sunk + '!' + (answer.finished ? ' Every pirate ship is sunk!' : '') }
    : { kind: shot.result === 'HIT' ? 'hit' : 'miss', text: square + ': ' + (shot.result === 'HIT' ? 'HIT!' : 'Miss.') };
  draw();
  refresh();   // the Chart Room picks the shot up once the published sheet updates
}

// ---------------------------------------------------------------- drawing
// focus: after something the Admiral did, put the keyboard on the next thing to press.
function draw(focus = true) {
  fill(root, data ? deck() : login());
  const next = focus && root.querySelector('[data-focus]');
  if (next && !busy) next.focus({ preventScroll: true });
}

function login() {
  const input = h('input', { type: 'password', name: 'passphrase', autocomplete: 'off', spellcheck: 'false',
    placeholder: 'Your fleet\'s passphrase', 'aria-label': 'Passphrase', value: pass, 'data-focus': true });
  const form = h('form', { class: 'deck-login', onsubmit: e => { e.preventDefault(); if (input.value.trim()) signIn(input.value); } },
    input, h('button', { type: 'submit', class: 'big', disabled: busy }, busy ? 'Boarding…' : 'Come aboard'));
  return h('section', { class: 'panel deck-gate' },
    img('assets/images/pirate-hat.png', '', 'gate-art'),
    h('h2', {}, 'Admiral\'s Deck'),
    h('p', {}, 'Admirals fire their fleet\'s shots here. Enter the passphrase the host sent you to load your pirate chart.'),
    form,
    note(),
    EVENT.fireUrl ? '' : h('p', { class: 'demo-note' }, 'Sample hunt passphrases: ',
      DEMO_PASSPHRASES.map((p, i) => [i ? ', ' : '', h('b', {}, p), ' (' + DEMO_FLEETS[i][0] + ')']),
      '. Shots fired here last until you reload the page.'));
}

function note() {
  if (!message) return '';
  return h('p', { class: 'deck-message ' + message.kind, role: message.kind === 'error' ? 'alert' : 'status' }, message.text);
}

function deck() {
  const chart = new Map(data.shots.filter(s => s.result !== 'REPEAT').map(s => [s.square, s]));
  const sunk = data.shots.filter(s => s.sunk);
  const hits = data.shots.filter(s => s.result === 'HIT').length;
  const colour = colours.get(norm(data.fleet)) || 'var(--gold)';
  const canFire = !busy && data.ammo > 0 && !data.finished;
  const last = data.shots.length ? data.shots[data.shots.length - 1].square : null;

  return h('div', { class: 'deck-layout', style: { '--fleet': colour } },
    h('article', { class: 'panel fleet deck-chart' },
      h('header', {},
        h('div', {},
          h('h2', {}, data.fleet),
          h('div', { class: 'admiral' }, img('assets/images/pirate-hat.png', 'Admiral', 'icon'), ' Admiral ', h('b', {}, data.admiral || 'TBD'),
            ' · ', h('button', { type: 'button', class: 'link', onclick: () => signOut() }, 'Sign out'))),
        h('div', { class: 'ammo', title: 'Ammo left to fire' },
          h('div', { class: 'count' }, img('assets/images/cannonball.png', 'Ammo'), data.ammo),
          h('small', {}, data.earned + ' earned · ' + data.fired + ' fired'))),
      h('div', { class: 'board-title' }, h('b', {}, 'Your pirate chart'), h('span', {}, chart.size + ' squares shot · ' + hits + ' hits')),
      h('div', { class: 'board-wrap' },
        grid(chart, sunk, last, canFire),
        data.finished ? h('div', { class: 'sunk-overlay done' }, img('assets/images/wreck.png'), h('b', {}, 'Pirates sunk!'),
          h('span', {}, 'Every pirate ship is on the sea bed. Well hunted, Admiral.')) : ''),
      h('div', { class: 'fire-control' }, firePanel(canFire), note()),
      h('ul', { class: 'ships', 'aria-label': 'Pirate ships' }, EVENT.ships.map(ship => {
        const shot = sunk.find(s => s.sunk.toLowerCase() === ship.name.toLowerCase());
        return h('li', { class: shot ? 'sunk' : '' }, img(ship.image, ''), h('span', {}, ship.name), h('small', {}, shot ? 'Sunk' : ship.length + ' squares'));
      }))),
    h('section', { class: 'panel deck-controls' },
      h('h2', {}, 'Your latest shots'),
      data.shots.length
        ? h('ul', { class: 'shot-list' }, data.shots.slice(-8).reverse().map(s => h('li', {},
            img(s.sunk ? 'assets/images/sink-hit.png' : s.result === 'HIT' ? 'assets/images/hit.png' : 'assets/images/miss.png', '', 'pixel'),
            h('span', {}, h('b', {}, s.square), ' · ', resultText(s), s.sunk ? h('span', { class: 'sank' }, ' · sank the ' + s.sunk) : ''),
            h('span', { class: 'when' }, s.time || '#' + s.number))))
        : h('p', { class: 'empty' }, 'No shots yet. Pick a square to open fire.')));
}

function firePanel(canFire) {
  if (data.finished) return h('p', {}, 'Your hunt is over: every pirate ship is sunk.');
  if (data.ammo <= 0) return [h('p', { class: 'target-line' }, 'Out of ammo.'),
    h('p', {}, 'Earn more on the ', h('a', { href: '#bounties' }, 'Bounty Board'), '. Once the host approves a bounty, your new ammo shows here (', h('button', { type: 'button', class: 'link', onclick: () => send({ action: 'login' }) }, 'check again'), ').')];
  return [
    h('div', { class: 'fire-row' },
      h('p', { class: 'target-line' }, target ? ['Target: ', h('b', {}, target)] : 'Pick a square on your chart.'),
      h('button', { type: 'button', class: 'big fire', disabled: !canFire || !target, onclick: fire, 'data-focus': target ? true : null },
        img('assets/images/cannonball.png', ''), busy ? 'Firing…' : target ? 'Fire at ' + target : 'Fire')),
    h('p', { class: 'hint' }, 'One shot per click. A shot can\'t be taken back, and you can\'t fire at the same square twice.'),
  ];
}

function grid(chart, sunk, last, canFire) {
  const size = EVENT.gridSize;
  const board = h('div', { class: 'board deck-board', role: 'grid', 'aria-label': 'Your pirate chart' });
  board.append(h('span', { class: 'label', style: { 'grid-area': '1 / 1' } }));
  for (let c = 0; c < size; c++) board.append(h('span', { class: 'label', style: { 'grid-area': `1 / ${c + 2}` } }, String.fromCharCode(65 + c)));
  for (let r = 1; r <= size; r++) {
    board.append(h('span', { class: 'label', style: { 'grid-area': `${r + 1} / 1` } }, r));
    for (let c = 0; c < size; c++) {
      const square = String.fromCharCode(65 + c) + r;
      const shot = chart.get(square);
      const area = { 'grid-area': `${r + 1} / ${c + 2}` };
      if (shot) {
        const label = `${square}: ${shot.result === 'HIT' ? 'hit' : 'miss'}`;
        board.append(h('span', { class: 'cell ' + (shot.result === 'HIT' ? 'hit' : 'miss') + (square === last ? ' latest' : ''),
          role: 'gridcell', title: label, 'aria-label': label, style: area },
          img(shot.result === 'HIT' ? 'assets/images/hit.png' : 'assets/images/miss.png', '', 'pixel')));
      } else {
        board.append(h('button', { type: 'button', class: 'cell open' + (square === target ? ' target' : ''), style: area,
          disabled: !canFire, 'aria-pressed': String(square === target), 'aria-label': 'Target ' + square, title: square,
          onclick: () => { target = square === target ? null : square; message = null; draw(); } }));
      }
    }
  }
  board.append(...sunk.map(s => hull(s.sunk, String(s.sunkSquares || '').toUpperCase().split(/\s+/).filter(Boolean))).filter(Boolean));
  return board;
}

// Picks up shots fired from another device and ammo the host has just added, without disturbing the page.
let syncing = false;
async function sync() {
  if (syncing || busy || !pass) return;
  syncing = true;
  try {
    const answer = await call({ action: 'login', pass });
    if (answer.signedOut) signOut('Your passphrase has changed. Ask the host for the new one.');
    else if (answer.ok && !busy) {
      data = answer;
      if (target && data.shots.some(s => s.square === target)) target = null;
      draw(false);
    }
  } catch {}   // a missed sync is fine: the next refresh tries again
  finally { syncing = false; }
}

// ---------------------------------------------------------------- the tab
function render(battle) {
  colours = new Map((battle?.fleets || []).map(f => [norm(f.name), f.colour]));
  if (!started) {
    started = true;
    if (pass) signIn(pass);
    else draw(false);
  } else if (data) sync();   // leave a half-typed passphrase alone
  if (main.firstChild !== root) fill(main, root);
}

return { title: 'Admiral\'s Deck', render };
})();

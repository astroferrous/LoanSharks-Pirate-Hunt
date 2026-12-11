'use strict';
// Chart Room: the standings and every fleet's pirate chart (its own shots at its own hidden pirates).

VIEWS.warroom = (() => {

function render(battle, state) {
  status.update(state, battle);
  if (!battle) {
    fill(main, status, h('p', { class: 'empty' }, 'Loading the fleets…'));
    return;
  }
  const { fleets, shots, winner } = battle;
  const hits = shots.filter(s => s.fleet && s.result === 'HIT').length;
  const shipCount = EVENT.ships.length;
  const latest = new Map();   // fleet -> square of its newest shot
  for (const shot of shots) if (shot.fleet && shot.result !== 'REPEAT') latest.set(shot.fleet, shot.square);

  fill(main,
    status,
    winner ? victory(winner) : '',
    h('div', { class: 'scoreline' },
      h('span', {}, img('assets/images/wreck.png', '', 'icon'), ' ', h('b', {}, fleets.reduce((n, f) => n + f.sunk.length, 0)),
        ' of ', fleets.length * shipCount, ' pirate ships sunk'),
      h('span', {}, img('assets/images/cannonball.png', '', 'icon'), ' ', h('b', {}, fleets.reduce((n, f) => n + f.fired, 0)), ' shots fired'),
      h('span', {}, img('assets/images/hit.png', '', 'icon'), ' ', h('b', {}, hits), ' hits')),
    standings(battle),
    h('div', { class: 'legend' },
      h('span', {}, img('assets/images/miss.png'), ' Miss'),
      h('span', {}, img('assets/images/hit.png'), ' Hit'),
      h('span', {}, h('i', { class: 'hull-key' }), ' Sunk pirate ship'),
      h('span', {}, 'Each fleet hunts its own pirates, hidden in a different layout. Unhit ships stay hidden.')),
    h('div', { class: 'fleets', style: { '--count': fleets.length } }, fleets.map(f => fleetCard(f, latest.get(f)))),
    volleys(shots),
  );
}

function victory(fleet) {
  return h('section', { class: 'panel victory', style: fleetStyle(fleet) },
    img('assets/images/ship-in-a-bottle.png'),
    h('div', {},
      h('h2', {}, fleet.name + ' rule the seas!'),
      h('p', {}, 'First to sink their whole pirate fleet, in ' + fleet.fired + ' shots. Admiral ', h('b', {}, fleet.admiral || 'unknown'), ' takes the crown.')),
    img('assets/images/ship-in-a-bottle.png'));
}

function ordinal(n) {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  return n + (teen ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
}

function standings({ standings }) {
  const shipCount = EVENT.ships.length;
  return h('section', { class: 'panel standings' },
    h('h2', {}, 'Standings'),
    h('ol', {}, standings.map(fleet => h('li', { style: fleetStyle(fleet), class: fleet.finished ? 'finished' : '' },
      h('span', { class: 'place' }, ordinal(fleet.place)),
      fleetName(fleet),
      h('span', { class: 'progress', title: fleet.sunk.length + ' of ' + shipCount + ' pirate ships sunk' },
        Array.from({ length: shipCount }, (_, i) => h('i', { class: i < fleet.sunk.length ? 'on' : '' }))),
      h('span', { class: 'detail' }, fleet.finished
        ? 'Pirates sunk in ' + fleet.fired + ' shots'
        : fleet.sunk.length + ' of ' + shipCount + ' sunk · ' + fleet.hits + ' hits · ' + fleet.fired + ' shots')))),
    h('p', { class: 'note' }, 'First to sink every pirate ship wins. Fleets still hunting rank by ships sunk, then hits, then fewest shots.'));
}

function fleetCard(fleet, latestSquare) {
  return h('article', { class: 'panel fleet', style: fleetStyle(fleet) },
    h('header', {},
      h('div', {},
        h('h2', {}, fleet.name),
        h('div', { class: 'admiral' }, img('assets/images/pirate-hat.png', 'Admiral', 'icon'), ' Admiral ', h('b', {}, fleet.admiral || 'TBD'),
          fleet.crew.length ? ' · ' + fleet.crew.length + ' crew' : '')),
      h('div', { class: 'ammo', title: 'Ammo left to fire' },
        h('div', { class: 'count' }, img('assets/images/cannonball.png', 'Ammo'), fleet.ammo),
        h('small', {}, fleet.earned + ' earned · ' + fleet.fired + ' fired'))),
    h('div', { class: 'board-title' }, h('b', {}, 'Pirate chart'),
      h('span', {}, fleet.chart.size + ' squares shot · ' + fleet.hits + ' hits')),
    h('div', { class: 'board-wrap' },
      board(fleet, latestSquare),
      fleet.finished ? h('div', { class: 'sunk-overlay done' },
        img('assets/images/wreck.png'),
        h('b', {}, 'Pirates sunk!'),
        h('span', {}, ordinal(fleet.place) + ' place · last ship sunk at ' + fleet.finishedBy.square)) : ''),
    h('ul', { class: 'ships', 'aria-label': 'Pirate ships' }, EVENT.ships.map(ship => {
      const sunk = fleet.sunk.find(s => s.ship.toLowerCase() === ship.name.toLowerCase());
      return h('li', { class: sunk ? 'sunk' : '', title: sunk ? 'Pirate ' + ship.name + ' sunk at ' + sunk.shot.square : 'Pirate ' + ship.name + ' still afloat' },
        img(ship.image, ''), h('span', {}, ship.name), h('small', {}, sunk ? 'Sunk' : ship.length + ' squares'));
    })));
}

function board(fleet, latestSquare) {
  const size = EVENT.gridSize;
  const grid = h('div', { class: 'board', role: 'grid', 'aria-label': fleet.name + ' pirate chart' });
  grid.append(h('span', { class: 'label', style: { 'grid-area': '1 / 1' } }));
  for (let c = 0; c < size; c++) grid.append(h('span', { class: 'label', style: { 'grid-area': `1 / ${c + 2}` } }, String.fromCharCode(65 + c)));
  for (let r = 1; r <= size; r++) {
    grid.append(h('span', { class: 'label', style: { 'grid-area': `${r + 1} / 1` } }, r));
    for (let c = 0; c < size; c++) {
      const square = String.fromCharCode(65 + c) + r;
      const shot = fleet.chart.get(square);
      const cls = ['cell', shot ? (shot.result === 'HIT' ? 'hit' : 'miss') : '', square === latestSquare ? 'latest' : ''].join(' ').trim();
      const label = shot ? `${square}: ${shot.result === 'HIT' ? 'hit' : 'miss'} (shot ${shot.number})` : square;
      grid.append(h('span', { class: cls, role: 'gridcell', title: label, 'aria-label': label, style: { 'grid-area': `${r + 1} / ${c + 2}` } },
        shot ? img(shot.result === 'HIT' ? 'assets/images/hit.png' : 'assets/images/miss.png', '', 'pixel') : ''));
    }
  }
  // Sunk pirate ships are revealed as wrecked hulls under their hit markers.
  for (const wreck of fleet.sunk) {
    const cells = wreck.squares.map(sq => ({ c: sq.charCodeAt(0) - 65, r: +sq.slice(1) }));
    if (!cells.length) continue;
    const c0 = Math.min(...cells.map(p => p.c)), c1 = Math.max(...cells.map(p => p.c));
    const r0 = Math.min(...cells.map(p => p.r)), r1 = Math.max(...cells.map(p => p.r));
    grid.append(h('span', {
      class: 'hull' + (r1 > r0 ? ' down' : ''), title: 'Pirate ' + wreck.ship + ' (sunk)',
      style: { 'grid-area': `${r0 + 1} / ${c0 + 2} / ${r1 + 2} / ${c1 + 3}`, '--len': c1 - c0 + 1 },
    }));
  }
  return grid;
}

function volleys(shots) {
  const recent = shots.filter(s => s.fleet).slice(-10).reverse();
  return h('section', { class: 'panel volleys' },
    h('h2', {}, 'Latest volleys'),
    recent.length ? h('ul', { class: 'shot-list' }, recent.map(shotLine)) : h('p', { class: 'empty' }, 'No shots fired yet. Earn ammo on the Bounty Board.'),
    h('p', {}, h('a', { href: '#log' }, 'See every shot in the Hunt Log')));
}
function shotLine(shot) {
  return h('li', { style: fleetStyle(shot.fleet) },
    img(resultIcon(shot), '', 'pixel'),
    h('span', {}, fleetName(shot.fleet), ' fired at ', h('b', {}, shot.square), ' · ', resultText(shot),
      shot.sunk ? h('span', { class: 'sank' }, ' · sank the pirate ' + shot.sunk + '!') : '',
      shot.fleet.finishedBy === shot ? h('span', { class: 'sank' }, ' Pirate fleet destroyed!') : ''),
    h('span', { class: 'when' }, shot.time || '#' + shot.number));
}

return { title: 'Chart Room', render };
})();

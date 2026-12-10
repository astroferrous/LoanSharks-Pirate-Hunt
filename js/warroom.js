'use strict';
// War Room: every fleet's Damage Report (the incoming fire on its hidden board).

masthead('index.html');
const main = $('main');
let refresh;
const status = statusLine(() => refresh());
refresh = watchBattle(render);

function render(battle, state) {
  status.update(state, battle);
  if (!battle) {
    fill(main, status, h('p', { class: 'empty' }, 'Loading the fleets…'));
    return;
  }
  const { fleets, shots, winner } = battle;
  const hits = shots.filter(s => s.result === 'HIT').length;
  const afloat = fleets.filter(f => !f.eliminated).length;
  const latest = new Map();   // fleet -> square of the newest shot it took
  for (const shot of shots) if (shot.result !== 'REPEAT') latest.set(shot.toFleet, shot.square);

  fill(main, 
    state.demo ? demoNote() : '',
    status,
    winner ? victory(winner, battle) : '',
    h('div', { class: 'scoreline' },
      h('span', {}, h('b', {}, afloat), ' of ', fleets.length, ' fleets afloat'),
      h('span', {}, img('assets/images/cannonball.png', '', 'icon'), ' ', h('b', {}, shots.length), ' shots fired'),
      h('span', {}, img('assets/images/hit.png', '', 'icon'), ' ', h('b', {}, hits), ' hits'),
      h('span', {}, img('assets/images/wreck.png', '', 'icon'), ' ', h('b', {}, fleets.reduce((n, f) => n + f.sunk.length, 0)), ' ships sunk')),
    h('div', { class: 'legend' },
      h('span', {}, img('assets/images/miss.png'), ' Miss'),
      h('span', {}, img('assets/images/hit.png'), ' Hit'),
      h('span', {}, h('i', { class: 'hull-key' }), ' Sunk ship'),
      h('span', {}, 'Boards show the fire each fleet has taken. Unhit ships stay hidden.')),
    h('div', { class: 'fleets', style: { '--count': fleets.length } }, fleets.map(f => fleetCard(f, latest.get(f)))),
    volleys(shots),
  );
}

function victory(fleet, battle) {
  return h('section', { class: 'panel victory', style: fleetStyle(fleet) },
    img('assets/images/ship-in-a-bottle.png'),
    h('div', {},
      h('h2', {}, fleet.name + ' rule the seas!'),
      h('p', {}, 'The last fleet afloat after ' + battle.shots.length + ' shots. Admiral ', h('b', {}, fleet.admiral || 'unknown'), ' takes the crown.')),
    img('assets/images/ship-in-a-bottle.png'));
}

function fleetCard(fleet, latestSquare) {
  return h('article', { class: 'panel fleet', style: fleetStyle(fleet) },
    h('header', {},
      h('div', {},
        h('h2', {}, fleet.name),
        h('div', { class: 'admiral' }, img('assets/images/pirate-hat.png', 'Admiral', 'icon'), ' Admiral ', h('b', {}, fleet.admiral || 'TBD'),
          fleet.crew.length ? ' · ' + fleet.crew.length + ' crew' : '')),
      h('div', { class: 'ammo', title: 'Ammo left to fire' },
        h('div', { class: 'count' }, img('assets/images/cannonball.png', 'Ammo'), fleet.eliminated ? 0 : fleet.ammo),
        h('small', {}, fleet.earned + ' earned · ' + fleet.fired + ' fired'))),
    h('div', { class: 'board-title' }, h('b', {}, 'Damage Report'),
      h('span', {}, fleet.incoming.size + ' shots taken · ' + fleet.hitsTaken + ' hits')),
    h('div', { class: 'board-wrap' },
      board(fleet, latestSquare),
      fleet.eliminated ? h('div', { class: 'sunk-overlay' },
        img('assets/images/wreck.png'),
        h('b', {}, 'Fleet sunk'),
        h('span', {}, 'Finished off by ', fleetName(fleet.eliminatedBy.fromFleet), ' at ' + fleet.eliminatedBy.square)) : ''),
    h('ul', { class: 'ships', 'aria-label': 'Ships' }, EVENT.ships.map(ship => {
      const sunk = fleet.sunk.find(s => s.ship.toLowerCase() === ship.name.toLowerCase());
      return h('li', { class: sunk ? 'sunk' : '', title: sunk ? ship.name + ' sunk at ' + sunk.shot.square : ship.name + ' still afloat' },
        img(ship.image, ''), h('span', {}, ship.name), h('small', {}, sunk ? 'Sunk' : ship.length + ' squares'));
    })));
}

function board(fleet, latestSquare) {
  const size = EVENT.gridSize;
  const grid = h('div', { class: 'board', role: 'grid', 'aria-label': fleet.name + ' damage report' });
  grid.append(h('span', { class: 'label', style: { 'grid-area': '1 / 1' } }));
  for (let c = 0; c < size; c++) grid.append(h('span', { class: 'label', style: { 'grid-area': `1 / ${c + 2}` } }, String.fromCharCode(65 + c)));
  for (let r = 1; r <= size; r++) {
    grid.append(h('span', { class: 'label', style: { 'grid-area': `${r + 1} / 1` } }, r));
    for (let c = 0; c < size; c++) {
      const square = String.fromCharCode(65 + c) + r;
      const shot = fleet.incoming.get(square);
      const cls = ['cell', shot ? (shot.result === 'HIT' ? 'hit' : 'miss') : '', square === latestSquare ? 'latest' : ''].join(' ').trim();
      const label = shot ? `${square}: ${shot.result === 'HIT' ? 'hit' : 'miss'} by ${shot.fromFleet.name} (shot ${shot.number})` : square;
      grid.append(h('span', { class: cls, role: 'gridcell', title: label, 'aria-label': label, style: { 'grid-area': `${r + 1} / ${c + 2}` } },
        shot ? img(shot.result === 'HIT' ? 'assets/images/hit.png' : 'assets/images/miss.png', '', 'pixel') : ''));
    }
  }
  // Sunk ships are revealed as wrecked hulls under their hit markers.
  for (const wreck of fleet.sunk) {
    const cells = wreck.squares.map(sq => ({ c: sq.charCodeAt(0) - 65, r: +sq.slice(1) }));
    if (!cells.length) continue;
    const c0 = Math.min(...cells.map(p => p.c)), c1 = Math.max(...cells.map(p => p.c));
    const r0 = Math.min(...cells.map(p => p.r)), r1 = Math.max(...cells.map(p => p.r));
    grid.append(h('span', {
      class: 'hull' + (r1 > r0 ? ' down' : ''), title: wreck.ship + ' (sunk)',
      style: { 'grid-area': `${r0 + 1} / ${c0 + 2} / ${r1 + 2} / ${c1 + 3}` },
    }));
  }
  return grid;
}

function volleys(shots) {
  const recent = shots.slice(-10).reverse();
  return h('section', { class: 'panel volleys' },
    h('h2', {}, 'Latest volleys'),
    recent.length ? h('ul', { class: 'shot-list' }, recent.map(shotLine)) : h('p', { class: 'empty' }, 'No shots fired yet. Earn ammo on the Bounty Board.'),
    h('p', {}, h('a', { href: 'log.html' }, 'See every shot in the Battle Log')));
}
function shotLine(shot) {
  return h('li', { style: fleetStyle(shot.fromFleet) },
    img(resultIcon(shot), '', 'pixel'),
    h('span', {}, fleetName(shot.fromFleet), ' fired at ', fleetName(shot.toFleet), ' · ', h('b', {}, shot.square), ' · ', resultText(shot),
      shot.sunk ? h('span', { class: 'sank' }, ' · sank the ' + shot.sunk + '!') : ''),
    h('span', { class: 'when' }, shot.time || '#' + shot.number));
}

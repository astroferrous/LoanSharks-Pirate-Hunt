'use strict';
// Battle Log: every shot fired, newest first, with fleet filters.

masthead('log.html');
const main = $('main');
let refresh, latest = null;
const filter = { fleet: new URLSearchParams(location.search).get('fleet') || '', side: 'any' };
const status = statusLine(() => refresh());
refresh = watchBattle((battle, state) => { latest = [battle, state]; render(); });

function render() {
  const [battle, state] = latest;
  status.update(state, battle);
  if (!battle) { fill(main, status, h('p', { class: 'empty' }, 'Loading the battle log…')); return; }
  const { fleets, shots } = battle;
  const chosen = fleets.find(f => f.name === filter.fleet);
  const shown = shots.filter(s => !chosen ||
    (filter.side !== 'at' && s.fromFleet === chosen) || (filter.side !== 'by' && s.toFleet === chosen)).reverse();
  const chip = (label, pressed, onclick, fleet) =>
    h('button', { class: 'chip', type: 'button', 'aria-pressed': String(pressed), onclick, style: fleet ? fleetStyle(fleet) : null }, label);
  fill(main, 
    state.demo ? demoNote() : '',
    status,
    h('section', { class: 'panel' },
      h('div', { class: 'filters' },
        h('span', {}, 'Fleet:'),
        chip('All fleets', !chosen, () => { filter.fleet = ''; render(); }),
        fleets.map(f => chip(f.name, chosen === f, () => { filter.fleet = f.name; render(); }, f)),
        chosen ? [h('span', { style: { 'margin-left': '12px' } }, 'Shots:'),
          chip('Fired and taken', filter.side === 'any', () => { filter.side = 'any'; render(); }),
          chip('Fired by ' + chosen.name, filter.side === 'by', () => { filter.side = 'by'; render(); }),
          chip('Fired at ' + chosen.name, filter.side === 'at', () => { filter.side = 'at'; render(); })] : ''),
      shown.length ? h('div', { class: 'log-wrap' }, h('table', { class: 'log' },
        h('thead', {}, h('tr', {}, ['#', 'Time', 'Firing fleet', 'Target fleet', 'Square', 'Result', 'Ship sunk'].map(t => h('th', {}, t)))),
        h('tbody', {}, shown.map(shot => h('tr', {},
          h('td', { class: 'num' }, shot.number),
          h('td', {}, shot.time),
          h('td', {}, fleetName(shot.fromFleet)),
          h('td', {}, fleetName(shot.toFleet)),
          h('td', { class: 'sq' }, shot.square),
          h('td', {}, img(resultIcon(shot), '', 'pixel'), resultText(shot)),
          h('td', {}, shot.sunk ? h('span', { class: 'result-hit' }, shot.sunk + (shot.toFleet.eliminatedBy === shot ? ' · fleet sunk!' : '')) : ''))))))
        : h('p', { class: 'empty' }, shots.length ? 'No shots match this filter.' : 'No shots fired yet.')),
  );
}

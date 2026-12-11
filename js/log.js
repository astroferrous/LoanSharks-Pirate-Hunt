'use strict';
// Hunt Log: every shot fired, newest first, with a fleet filter.

VIEWS.log = (() => {
let latest = null;
const filter = { fleet: '' };

function render() {
  const [battle, state] = latest;
  status.update(state, battle);
  if (!battle) { fill(main, status, h('p', { class: 'empty' }, 'Loading the hunt log…')); return; }
  const { fleets, shots } = battle;
  const chosen = fleets.find(f => f.name === filter.fleet);
  const shown = shots.filter(s => !chosen || s.fleet === chosen).reverse();
  const chip = (label, pressed, onclick, fleet) =>
    h('button', { class: 'chip', type: 'button', 'aria-pressed': String(pressed), onclick, style: fleet ? fleetStyle(fleet) : null }, label);
  fill(main,
    status,
    h('section', { class: 'panel' },
      h('div', { class: 'filters' },
        h('span', {}, 'Fleet:'),
        chip('All fleets', !chosen, () => { filter.fleet = ''; render(); }),
        fleets.map(f => chip(f.name, chosen === f, () => { filter.fleet = f.name; render(); }, f))),
      shown.length ? h('div', { class: 'log-wrap' }, h('table', { class: 'log' },
        h('thead', {}, h('tr', {}, ['#', 'Time', 'Fleet', 'Square', 'Result', 'Pirate ship sunk'].map(t => h('th', {}, t)))),
        h('tbody', {}, shown.map(shot => h('tr', {},
          h('td', { class: 'num' }, shot.number),
          h('td', {}, shot.time),
          h('td', {}, fleetName(shot.fleet)),
          h('td', { class: 'sq' }, shot.square),
          h('td', {}, img(resultIcon(shot), '', 'pixel'), resultText(shot)),
          h('td', {}, shot.sunk ? h('span', { class: 'result-hit' }, shot.sunk + (shot.fleet.finishedBy === shot ? ' · pirate fleet destroyed!' : '')) : ''))))))
        : h('p', { class: 'empty' }, shots.length ? 'No shots match this filter.' : 'No shots fired yet.')),
  );
}

return { title: 'Hunt Log', render: (battle, state) => { latest = [battle, state]; render(); } };
})();

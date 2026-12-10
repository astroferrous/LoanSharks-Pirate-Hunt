'use strict';
// Bounty Board: the task list, how much ammo each task pays, and each fleet's claims.

masthead('bounties.html');
const main = $('main');
let refresh;
const status = statusLine(() => refresh());
refresh = watchBattle(render);

function render(battle, state) {
  status.update(state, battle);
  if (!battle) { fill(main, status, h('p', { class: 'empty' }, 'Loading the bounties…')); return; }
  const { fleets, tasks, ammoOnOffer } = battle;
  const categories = new Map();
  for (const task of tasks) {
    if (!categories.has(task.category)) categories.set(task.category, []);
    categories.get(task.category).push(task);
  }
  const fleetCols = Math.max(240, fleets.length * 120) + 'px';
  fill(main, 
    state.demo ? demoNote() : '',
    status,
    h('p', { class: 'scoreline' },
      h('span', {}, 'Every bounty pays ammo. ', h('b', {}, ammoOnOffer), ' shots are on offer to each fleet across ',
        h('b', {}, tasks.length), ' bounties.')),
    h('div', { class: 'armoury' }, fleets.map(fleet => h('section', { class: 'panel', style: fleetStyle(fleet) },
      h('h2', {}, fleet.name),
      h('dl', {},
        h('dt', {}, 'Ammo earned'), h('dd', {}, fleet.earned + ' / ' + ammoOnOffer),
        h('dt', {}, 'Shots fired'), h('dd', {}, fleet.fired),
        h('dt', {}, 'Ammo left'), h('dd', {}, img('assets/images/cannonball.png', '', 'icon'), ' ', fleet.eliminated ? '0 (sunk)' : fleet.ammo),
        h('dt', {}, 'Bounties claimed'), h('dd', {}, tasks.reduce((n, t) => n + t.claims[fleet.index], 0)))))),
    tasks.length ? '' : h('p', { class: 'panel empty' }, 'No bounties yet. Add the task list to the sheet\'s Bounties tab.'),
    [...categories].map(([name, list]) => h('section', { class: 'panel category', style: { '--fleet-cols': fleetCols, '--count': fleets.length } },
      h('h2', {}, name),
      h('div', { class: 'claims-head' }, h('span'), h('span', {}, 'Bounty'), h('span', { style: { 'text-align': 'center' } }, 'Ammo'),
        h('div', { class: 'claims' }, fleets.map(f => h('span', { style: fleetStyle(f) }, f.name)))),
      list.map(task => taskRow(task, fleets)))),
  );
}

function taskRow(task, fleets) {
  return h('div', { class: 'task' },
    img(wikiImage(task.icon), '', 'art'),
    h('div', {}, h('h3', {}, task.name), task.details ? h('p', {}, task.details) : ''),
    h('div', { class: 'reward', title: task.shots + ' shots each time, up to ' + task.limit + ' times per fleet' },
      h('b', {}, '+' + task.shots, img('assets/images/cannonball.png', 'shots')),
      h('small', {}, task.limit > 1 ? 'up to ' + task.limit + '× per fleet' : 'once per fleet')),
    h('div', { class: 'claims' }, fleets.map(fleet => {
      const n = task.claims[fleet.index];
      return h('div', { class: 'claim', style: fleetStyle(fleet), title: fleet.name + ': ' + n + ' of ' + task.limit },
        h('div', { class: 'pips' }, Array.from({ length: task.limit }, (_, i) => h('i', { class: 'pip' + (i < n ? ' on' : '') }))),
        n > task.limit ? h('span', { class: 'over' }, n + ' claimed (limit ' + task.limit + ')')
          : h('span', {}, n ? '+' + n * task.shots + ' ammo' : '—'));
    })));
}

'use strict';
// Fleets: who is on which team, with each fleet's Admiral and crew.

VIEWS.fleets = (() => {

function render(battle, state) {
  status.update(state, battle);
  if (!battle) { fill(main, status, h('p', { class: 'empty' }, 'Loading the fleets…')); return; }
  const fleets = battle.fleets;
  fill(main,
    h('div', { class: 'articles' }, h('section', { class: 'panel wide' },
      h('h2', {}, img('assets/images/jolly-roger.png'), 'The fleets'),
      fleets.length
        ? h('div', { class: 'crews' }, fleets.map(f => h('section', { style: fleetStyle(f) },
            h('h3', {}, f.name),
            h('p', { class: 'admiral' }, img('assets/images/pirate-hat.png', 'Admiral', 'icon'), ' Admiral ', h('b', {}, f.admiral || 'TBD')),
            f.crew.length
              ? h('ol', { class: 'crew-list' }, f.crew.map(name => h('li', {}, name)))
              : h('p', {}, 'Crew to be announced.'),
            h('p', { class: 'crew-count' }, (f.crew.length + (f.admiral ? 1 : 0)) + ' hunters'))))
        : h('p', { class: 'empty' }, 'The fleets will be announced soon.'))),
    status,
  );
}

return { title: 'Fleets', render };
})();

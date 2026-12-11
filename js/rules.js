'use strict';
// Articles of War: the rules, the fleet roster and the event details from js/config.js.

VIEWS.rules = (() => {

function render(battle, state) {
  status.update(state, battle);
  const fleets = battle?.fleets || [];
  const cells = EVENT.ships.reduce((n, s) => n + s.length, 0);
  const d = EVENT.details;
  fill(main, 
    h('div', { class: 'articles' },
      h('section', { class: 'panel' },
        h('h2', {}, img('assets/images/sailing.png'), 'The war'),
        h('p', {}, fleets.length || 'Three', ' fleets each hide five ships on a secret ', EVENT.gridSize + '×' + EVENT.gridSize,
          ' chart. Complete bounties to earn ammo, then fire on enemy fleets one square at a time. ',
          h('b', {}, 'The last fleet with a ship afloat wins.')),
        h('p', {}, 'There is no end date: the war lasts until only one fleet remains.')),
      h('section', { class: 'panel' },
        h('h2', {}, img('assets/images/pirate-hat.png'), 'Admirals'),
        h('ul', {},
          h('li', {}, 'Each fleet has an ', h('b', {}, 'Admiral'), ' who leads the crew and gives the firing orders.'),
          h('li', {}, 'Before the war, the Admiral secretly sends the event host their fleet\'s layout: where each ship sits and which way it points.'),
          h('li', {}, 'Ships run in a straight line across or down, must stay on the chart, and can\'t overlap. They may touch.'),
          h('li', {}, 'Once the first shot is fired, layouts are locked.'))),
      h('section', { class: 'panel wide' },
        h('h2', {}, img('assets/images/ships-wheel.png'), 'Every fleet\'s ships'),
        h('p', {}, EVENT.ships.length + ' ships covering ' + cells + ' squares. A ship sinks once every one of its squares is hit.'),
        h('div', { class: 'roster' }, EVENT.ships.map(ship => h('figure', {},
          img(ship.image, ship.name),
          h('figcaption', {}, h('b', {}, ship.name), ship.length + ' squares',
            h('div', { class: 'squares' }, Array.from({ length: ship.length }, () => h('i')))))))),
      h('section', { class: 'panel' },
        h('h2', {}, img('assets/images/cannonball.png'), 'Earning ammo'),
        h('ul', {},
          h('li', {}, 'Every bounty on the ', h('a', { href: '#bounties' }, 'Bounty Board'), ' pays ammo: one cannonball is one shot.'),
          h('li', {}, 'Some bounties pay more than one shot, and many can be claimed several times per fleet, up to their limit.'),
          battle ? h('li', {}, h('b', {}, battle.ammoOnOffer), ' shots are on offer to each fleet.') : '',
          h('li', {}, d.submissions),
          h('li', {}, 'Ammo never expires. Save it or fire it straight away.'))),
      h('section', { class: 'panel' },
        h('h2', {}, img('assets/images/hit.png', '', 'pixel'), 'Firing'),
        h('ul', {},
          h('li', {}, d.orders),
          h('li', {}, 'Each shot names a target fleet and a square, from A1 to J10. Any enemy fleet still afloat can be targeted.'),
          h('li', {}, h('b', {}, 'Alternate targets:'), ' a fleet can\'t fire at the same enemy twice in a row. Once only one enemy is left afloat, every shot goes to it.'),
          h('li', {}, h('b', {}, 'Hit'), ' or ', h('b', {}, 'miss'), ' is announced for every shot, and the Damage Report on the ',
            h('a', { href: '#war-room' }, 'War Room'), ' shows it to everyone.'),
          h('li', {}, 'When a ship sinks, its name and position are revealed.'),
          h('li', {}, 'Firing at a square already shot on that fleet is a ', h('b', {}, 'repeat'), ': the ammo is spent and nothing happens.'),
          h('li', {}, 'A fleet with every ship sunk is out of the war and can no longer fire, whatever ammo it has left.'))),
      h('section', { class: 'panel' },
        h('h2', {}, img('assets/images/ship-in-a-bottle.png'), 'Event details'),
        h('dl', { class: 'facts' },
          h('dt', {}, 'Dates'), h('dd', {}, d.dates),
          h('dt', {}, 'Buy-in'), h('dd', {}, d.buyIn),
          h('dt', {}, 'Prizes'), h('dd', {}, d.prizes))),
      fleets.length ? h('section', { class: 'panel wide' },
        h('h2', {}, img('assets/images/sailing-icon.png'), 'The fleets'),
        h('div', { class: 'crews' }, fleets.map(f => h('section', { style: fleetStyle(f) },
          h('h3', {}, f.name),
          h('p', {}, h('b', {}, 'Admiral: '), f.admiral || 'TBD'),
          h('p', {}, h('b', {}, 'Crew: '), f.crew.join(', ') || 'TBD'))))) : ''),
    status,
  );
}

return { title: 'Articles of War', render };
})();

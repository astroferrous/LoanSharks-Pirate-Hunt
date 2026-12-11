'use strict';
// Hunter's Code: the rules, the fleet roster and the event details from js/config.js.

VIEWS.rules = (() => {

function render(battle, state) {
  status.update(state, battle);
  const fleets = battle?.fleets || [];
  const cells = EVENT.ships.reduce((n, s) => n + s.length, 0);
  const d = EVENT.details;
  const deck = TABS.some(tab => tab[0] === 'deck');   // Admirals fire from the site
  fill(main,
    h('div', { class: 'articles' },
      h('div', { class: 'intro' },
      h('section', { class: 'panel' },
        h('h2', {}, img('assets/images/sailing.png'), 'The hunt'),
        h('p', {}, fleets.length || 'Three', ' fleets race to sink a pirate fleet hidden on a secret ', EVENT.gridSize + '×' + EVENT.gridSize,
          ' chart. Complete bounties to earn ammo, then fire at your pirates one square at a time. ',
          h('b', {}, 'The first fleet to sink every pirate ship wins.')),
        h('p', {}, 'Every fleet hunts its own pirates. The event host deals each fleet a different random layout and is the only one who knows where any pirate ship sits, so no fleet can help or hinder another.')),
      h('section', { class: 'panel' },
        h('h2', {}, img('assets/images/pirate-hat.png'), 'Admirals'),
        h('ul', {},
          h('li', {}, 'Each fleet has an ', h('b', {}, 'Admiral'), ' who leads the crew and gives the firing orders.'),
          deck ? h('li', {}, 'The host sends each Admiral a secret passphrase for the ', h('a', { href: '#deck' }, 'Admiral\'s Deck'),
            ', where they fire their fleet\'s shots. Keep it within your fleet.') : '',
          h('li', {}, 'The host deals the pirate layouts before the hunt. Once the first shot is fired, they never change.'),
          h('li', {}, 'Pirate ships run in a straight line across or down, stay on the chart, and never overlap. They may touch.'))),
      crewScene()),
      h('section', { class: 'panel wide' },
        h('h2', {}, img('assets/images/ships-wheel.png'), 'The pirate fleet'),
        h('p', {}, 'Every fleet hunts the same ' + EVENT.ships.length + ' pirate ships covering ' + cells + ' squares, placed differently on each chart. A ship sinks once every one of its squares is hit.'),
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
          h('li', {}, deck
            ? ['Admirals fire from the ', h('a', { href: '#deck' }, 'Admiral\'s Deck'), ': sign in with your fleet\'s passphrase, pick a square and fire. Hit or miss comes back straight away.']
            : d.orders),
          deck ? h('li', {}, 'New ammo reaches the Deck as soon as the host approves your bounty.') : '',
          h('li', {}, 'Each shot names a square on your own pirate chart, from A1 to J10.'),
          h('li', {}, h('b', {}, 'Hit'), ' or ', h('b', {}, 'miss'), ' is announced for every shot, and every fleet\'s pirate chart on the ',
            h('a', { href: '#chart-room' }, 'Chart Room'), ' is public. The layouts all differ, so another fleet\'s chart tells you nothing about yours.'),
          h('li', {}, 'Every miss is also ', h('b', { class: 'heat hot' }, 'Hot'), ', ', h('b', { class: 'heat warm' }, 'Warm'), ' or ',
            h('b', { class: 'heat cold' }, 'Cold'), ': Hot means a pirate ship is right next to it, Warm means 2 steps away, and Cold means 3 or more. ',
            'Steps go up, down, left and right, so a diagonal neighbour is 2 steps (Warm). Ships you\'ve already sunk don\'t count.'),
          h('li', {}, 'When a pirate ship sinks, its name and position are revealed.'),
          deck ? h('li', {}, 'The Deck won\'t let you fire at a square twice, and a shot can\'t be taken back.')
            : h('li', {}, 'Firing at a square you\'ve already shot is a ', h('b', {}, 'repeat'), ': the ammo is spent and nothing happens.'))),
      h('section', { class: 'panel' },
        h('h2', {}, img('assets/images/wreck.png'), 'Winning'),
        h('ul', {},
          h('li', {}, 'The first fleet whose shot sinks its last pirate ship wins. Shots count in the order they\'re logged.'),
          h('li', {}, 'The next fleets to finish take the places behind it.'),
          h('li', {}, 'At the end of the event, fleets still hunting are ranked by pirate ships sunk, then hits, then fewest shots.'))),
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

// Decoration beside the first two panels: a pirate crew on deck with their loot.
function crewScene() {
  const art = (src, cls) => h('img', { src: 'assets/images/' + src, alt: '', class: cls, loading: 'lazy' });
  return h('div', { class: 'panel crew-scene', 'aria-hidden': 'true' },
    h('span', { class: 'banner' }, 'Pirates sighted!'),
    art('jolly-roger.png', 'flag'),
    h('div', { class: 'crew' },
      art('crew-bill-teach.png'),
      art('crew-redbeard-frank.png', 'front'),
      art('crew-brimhaven-pirate.png')),
    art('treasure-chest.png', 'chest'),
    art('karamjan-rum.png', 'rum'));
}

return { title: 'Hunter\'s Code', render };
})();

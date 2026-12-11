'use strict';
// A sample battle, used until the sheet links are filled in js/config.js.
// It produces the same rows the three published tabs would, so the whole site runs on it.
// Add ?demo=final to the address to see a finished war.

const DEMO_TASKS = [
  ['CoX purple', 'Raids', 'Any unique from Chambers of Xeric.', 3, 3, 'Dexterous prayer scroll'],
  ['ToB purple', 'Raids', 'Any unique from Theatre of Blood.', 4, 2, 'Avernic defender hilt'],
  ['ToA purple', 'Raids', 'Any unique from Tombs of Amascut at 300+ invocation.', 3, 3, "Tumeken's shadow (uncharged)"],
  ['Raid pet', 'Raids', "Olmlet, Lil' Zik or Tumeken's guardian.", 5, 1, 'Olmlet'],
  ['Raid cosmetic', 'Raids', 'Any kit or dust from a raid.', 1, 3, 'Metamorphic dust'],
  ['Godsword hilt', 'God Wars', 'Any godsword hilt.', 2, 2, 'Armadyl hilt'],
  ['Nex unique', 'God Wars', 'Torva piece, Zaryte vambraces, Nihil horn or Ancient hilt.', 3, 2, 'Torva full helm (damaged)'],
  ['DT2 unique', 'Desert Treasure II', 'Any vestige or Virtus piece.', 2, 3, 'Magus vestige'],
  ['Chromium ingot', 'Desert Treasure II', 'From any Desert Treasure II boss.', 1, 1, 'Chromium ingot'],
  ['Zulrah unique', 'Bosses', 'Tanzanite fang, Magic fang, Serpentine visage or Onyx.', 1, 3, 'Tanzanite fang'],
  ['Vorkath visage', 'Bosses', 'Draconic or skeletal visage.', 2, 1, 'Draconic visage'],
  ['Hydra unique', 'Bosses', "Hydra's claw, leather, tail or a ring piece.", 2, 2, "Hydra's claw"],
  ['Cerberus crystal', 'Bosses', 'Primordial, pegasian or eternal crystal.', 1, 2, 'Primordial crystal'],
  ['Corp sigil', 'Bosses', 'Spectral, arcane or elysian sigil.', 5, 1, 'Elysian sigil'],
  ['Nightmare unique', 'Bosses', "Any unique from The Nightmare or Phosani's Nightmare.", 3, 1, 'Nightmare staff'],
  ['Venator shard', 'Bosses', 'From the Phantom Muspah.', 2, 1, 'Venator shard'],
  ['Yama unique', 'Bosses', 'Any Oathplate piece or the Soulflame horn.', 2, 2, 'Oathplate helm'],
  ['Colosseum unique', 'Bosses', 'Echo crystal, Tonalztics of ralos or a Sunfire fanatic piece.', 2, 2, 'Echo crystal'],
  ['Enhanced seed', 'Bosses', 'Enhanced crystal weapon seed from the Gauntlet.', 3, 1, 'Enhanced crystal weapon seed'],
  ['Barrows item', 'Bosses', 'Any Barrows equipment piece.', 1, 3, "Dharok's helm"],
  ['Zenyte shard', 'Bosses', 'From demonic gorillas.', 1, 1, 'Zenyte shard'],
  ['Infernal cape', 'Milestones', 'Complete the Inferno.', 5, 1, 'Infernal cape'],
  ['Boss pet', 'Milestones', 'Any non-raid boss pet.', 3, 2, 'Snakeling'],
  ['Master clue', 'Milestones', 'Complete a master clue scroll.', 1, 2, 'Clue scroll (master)'],
];
const DEMO_FLEETS = [
  ["Kraken's Wake", 'Captain Tobias', 'Redbeard Frank, Smith, Jones, Captain Barnaby, Cap\'n Izzy No-Beard'],
  ['Port Sarim Privateers', 'Captain Tock', 'Bill Teach, Ali the Barman, Ambassador Alvijar, Gerrant'],
  ['Barracuda Squadron', 'Captain Ninto', 'Trader Stan, Klarense, Wydin, Ned, Captain Shanks'],
];
// Each fleet's secret layout: [bow, heading] for every ship in EVENT.ships order.
const DEMO_LAYOUTS = [
  [['B2', 'Across'], ['I3', 'Down'], ['C6', 'Down'], ['E9', 'Across'], ['G6', 'Across']],
  [['A10', 'Across'], ['J2', 'Down'], ['D1', 'Across'], ['B4', 'Down'], ['F5', 'Down']],
  [['E3', 'Down'], ['A1', 'Across'], ['G8', 'Across'], ['A6', 'Down'], ['I1', 'Across']],
];
// Claims per task (one list per fleet) for the mid-war and final scenarios.
const DEMO_CLAIMS = {
  mid: [
    [2, 1, 2, 0, 3, 1, 1, 2, 1, 2, 1, 1, 2, 0, 1, 0, 1, 1, 0, 3, 1, 0, 1, 2],
    [1, 1, 1, 1, 2, 1, 0, 1, 0, 3, 0, 1, 1, 0, 0, 1, 1, 0, 1, 2, 0, 0, 1, 1],
    [1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 0, 0, 0, 1, 0, 2, 1, 0, 0, 1],
  ],
  final: [
    [3, 2, 3, 1, 3, 2, 2, 3, 1, 3, 1, 2, 2, 1, 1, 1, 2, 2, 1, 3, 1, 1, 2, 2],
    [2, 2, 3, 0, 3, 2, 1, 3, 1, 2, 1, 2, 1, 1, 1, 0, 2, 2, 0, 3, 1, 0, 2, 2],
    [2, 2, 2, 1, 2, 2, 1, 3, 0, 3, 0, 2, 1, 1, 0, 1, 1, 2, 0, 3, 0, 1, 1, 2],
  ],
};

function demoSquares([bow, heading], length) {
  const col = bow.charCodeAt(0) - 65, row = +bow.slice(1);
  return Array.from({ length }, (_, k) =>
    heading === 'Across' ? String.fromCharCode(65 + col + k) + row : bow[0] + (row + k));
}

function demoRaw(scenario, seedOverride) {
  const claims = DEMO_CLAIMS[scenario === 'final' ? 'final' : 'mid'];
  const size = EVENT.gridSize;
  let seed = seedOverride || (scenario === 'final' ? 1 : 5);
  const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  const fleets = DEMO_FLEETS.map((row, i) => {
    const ships = EVENT.ships.map((ship, s) => ({ name: ship.name, squares: demoSquares(DEMO_LAYOUTS[i][s], ship.length), hits: 0 }));
    // Same rule as the sheet's Check column: ships stay on the chart and never share a square.
    const owner = new Map();
    for (const ship of ships) for (const sq of ship.squares) {
      const c = sq.charCodeAt(0) - 65, r = +sq.slice(1);
      if (c < 0 || c >= size || r < 1 || r > size) throw Error(`Sample layout: ${row[0]}'s ${ship.name} runs off the chart at ${sq}.`);
      if (owner.has(sq)) throw Error(`Sample layout: ${row[0]}'s ${ship.name} overlaps the ${owner.get(sq).name} at ${sq}.`);
      owner.set(sq, ship);
    }
    const ammo = DEMO_TASKS.reduce((sum, task, t) => sum + task[3] * claims[i][t], 0);
    return { name: row[0], owner, ships, ammo, sunk: 0, taken: new Set(), leads: [] };
  });

  // Fleets take turns firing until they run dry. Each hunts around its open hits first.
  const report = [];
  let minute = 0;
  const neighbours = sq => {
    const c = sq.charCodeAt(0) - 65, r = +sq.slice(1);
    return [[c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]]
      .filter(([x, y]) => x >= 0 && x < size && y >= 1 && y <= size)
      .map(([x, y]) => String.fromCharCode(65 + x) + y);
  };
  let firing = true;
  while (firing) {
    firing = false;
    for (const attacker of fleets) {
      if (attacker.ammo <= 0 || attacker.sunk === EVENT.ships.length) continue;
      const afloat = fleets.filter(f => f !== attacker && f.sunk < EVENT.ships.length);
      if (!afloat.length) continue;
      // Alternate targets: never the same enemy twice in a row while another is afloat.
      const targets = afloat.length > 1 ? afloat.filter(f => f !== attacker.last) : afloat;
      // Pick on the weakest enemy in the final scenario, spread fire otherwise.
      const target = scenario === 'final' && attacker === fleets[0]
        ? targets.reduce((a, b) => (a.sunk >= b.sunk ? a : b))
        : targets[Math.floor(random() * targets.length)];
      let square;
      const open = [...target.taken].filter(sq => target.owner.get(sq) && target.owner.get(sq).hits < target.owner.get(sq).squares.length);
      const hunt = open.flatMap(neighbours).filter(sq => !target.taken.has(sq));
      const sharp = scenario === 'final';   // the finished war uses a sharper search so it ends
      if (hunt.length && (sharp || random() < 0.85)) square = hunt[Math.floor(random() * hunt.length)];
      if (!square) {
        const open = [];
        for (let c = 0; c < size; c++) for (let r = 1; r <= size; r++) {
          const sq = String.fromCharCode(65 + c) + r;
          if (!target.taken.has(sq)) open.push(sq);
        }
        // The sharper search tries a checkerboard first: every ship covers at least one of those squares.
        const even = open.filter(sq => (sq.charCodeAt(0) + +sq.slice(1)) % 2 === 0);
        const pool = sharp && even.length ? even : open;
        if (!pool.length) continue;
        square = pool[Math.floor(random() * pool.length)];
      }
      target.taken.add(square);
      attacker.last = target;
      attacker.ammo--;
      minute += 7 + Math.floor(random() * 50);
      const ship = target.owner.get(square);
      let result = 'MISS', sunk = '', sunkSquares = '';
      if (ship) {
        result = 'HIT';
        ship.hits++;
        if (ship.hits === ship.squares.length) {
          sunk = ship.name;
          sunkSquares = ship.squares.join(' ');
          target.sunk++;
        }
      }
      const when = new Date(Date.UTC(2026, 0, 3, 18, 0) + minute * 60000);
      const time = when.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
      report.push([String(report.length + 1), time, attacker.name, target.name, square, result, sunk, sunkSquares]);
      firing = true;
    }
    if (scenario !== 'final' && report.length > 150) break;
  }
  // Leave the mid-war battle with some ammo in hand.
  if (scenario !== 'final') report.splice(Math.max(0, report.length - 18));

  return {
    fleets: [['Fleet', 'Admiral', 'Crew'], ...DEMO_FLEETS],
    bounties: [
      ['Task', 'Category', 'Details', 'Shots', 'Limit', 'Icon', ...DEMO_FLEETS.map(f => f[0])],
      ...DEMO_TASKS.map((task, t) => [...task.map(String), ...claims.map(c => String(c[t]))]),
    ],
    report: [['#', 'Time', 'Firing fleet', 'Target fleet', 'Square', 'Result', 'Sunk ship', 'Sunk squares'], ...report],
  };
}

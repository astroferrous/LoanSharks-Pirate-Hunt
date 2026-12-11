'use strict';
// A sample hunt, used until the sheet links are filled in js/config.js.
// It produces the same rows the three published tabs would, so the whole site runs on it.
// Add ?demo=final to the address to see a finished hunt.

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
// The pirate layout each fleet hunts: [bow, heading] for every ship in EVENT.ships order. Each fleet's differs.
const DEMO_LAYOUTS = [
  [['B2', 'Across'], ['I3', 'Down'], ['C6', 'Down'], ['E9', 'Across'], ['G6', 'Across']],
  [['A10', 'Across'], ['J2', 'Down'], ['D1', 'Across'], ['B4', 'Down'], ['F5', 'Down']],
  [['E3', 'Down'], ['A1', 'Across'], ['G8', 'Across'], ['A6', 'Down'], ['I1', 'Across']],
];
// Claims per task (one list per fleet) for the mid-hunt and final scenarios.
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

// Same rule as the sheet's Heat column: squares to the nearest square of a ship still afloat, diagonals counting as 1.
function demoHeat(square, ships) {
  const c = square.charCodeAt(0), r = +square.slice(1);
  let best = 99;
  for (const ship of ships) if (!ship.sunk) for (const sq of ship.squares) {
    best = Math.min(best, Math.max(Math.abs(sq.charCodeAt(0) - c), Math.abs(+sq.slice(1) - r)));
  }
  return best <= 1 ? 'HOT' : best === 2 ? 'WARM' : 'COLD';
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
      if (c < 0 || c >= size || r < 1 || r > size) throw Error(`Sample layout: ${row[0]}'s pirate ${ship.name} runs off the chart at ${sq}.`);
      if (owner.has(sq)) throw Error(`Sample layout: ${row[0]}'s pirate ${ship.name} overlaps the ${owner.get(sq).name} at ${sq}.`);
      owner.set(sq, ship);
    }
    const ammo = DEMO_TASKS.reduce((sum, task, t) => sum + task[3] * claims[i][t], 0);
    return { name: row[0], ships, owner, ammo, sunk: 0, taken: new Set() };
  });

  // Fleets take turns firing at their own pirates until they run dry or sink them all.
  // Each hunts around its open hits first.
  const report = [];
  let minute = 0;
  const neighbours = sq => {
    const c = sq.charCodeAt(0) - 65, r = +sq.slice(1);
    return [[c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]]
      .filter(([x, y]) => x >= 0 && x < size && y >= 1 && y <= size)
      .map(([x, y]) => String.fromCharCode(65 + x) + y);
  };
  const sharp = scenario === 'final';   // the finished hunt uses a sharper search so someone finishes
  let firing = true;
  while (firing) {
    firing = false;
    for (const fleet of fleets) {
      if (fleet.ammo <= 0 || fleet.sunk === EVENT.ships.length) continue;
      let square;
      const open = [...fleet.taken].filter(sq => fleet.owner.get(sq) && fleet.owner.get(sq).hits < fleet.owner.get(sq).squares.length);
      const hunt = open.flatMap(neighbours).filter(sq => !fleet.taken.has(sq));
      if (hunt.length && (sharp || random() < 0.85)) square = hunt[Math.floor(random() * hunt.length)];
      if (!square) {
        const free = [];
        for (let c = 0; c < size; c++) for (let r = 1; r <= size; r++) {
          const sq = String.fromCharCode(65 + c) + r;
          if (!fleet.taken.has(sq)) free.push(sq);
        }
        // The sharper search tries a checkerboard first: every ship covers at least one of those squares.
        const even = free.filter(sq => (sq.charCodeAt(0) + +sq.slice(1)) % 2 === 0);
        const pool = sharp && even.length ? even : free;
        if (!pool.length) continue;
        square = pool[Math.floor(random() * pool.length)];
      }
      fleet.taken.add(square);
      fleet.ammo--;
      minute += 7 + Math.floor(random() * 50);
      const ship = fleet.owner.get(square);
      let result = 'MISS', sunk = '', sunkSquares = '', heat = '';
      if (ship) {
        result = 'HIT';
        ship.hits++;
        if (ship.hits === ship.squares.length) {
          sunk = ship.name;
          sunkSquares = ship.squares.join(' ');
          fleet.sunk++;
        }
      } else {
        heat = demoHeat(square, fleet.ships.map(s => ({ squares: s.squares, sunk: s.hits === s.squares.length })));
      }
      const when = new Date(Date.UTC(2026, 0, 3, 18, 0) + minute * 60000);
      const time = when.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
      report.push([String(report.length + 1), time, fleet.name, square, result, sunk, sunkSquares, heat]);
      firing = true;
    }
    if (scenario !== 'final' && report.length > 120) break;
  }
  // Leave the mid-hunt sample with some ammo in hand.
  if (scenario !== 'final') report.splice(Math.max(0, report.length - 18));
  // Shots fired from the Admiral's Deck on the sample hunt (this page load only).
  for (const [fleet, square, result, sunk, sunkSquares, time, heat] of DEMO_FIRED) {
    report.push([String(report.length + 1), time, fleet, square, result, sunk, sunkSquares, heat]);
  }

  return {
    fleets: [['Fleet', 'Admiral', 'Crew'], ...DEMO_FLEETS],
    bounties: [
      ['Task', 'Category', 'Details', 'Shots', 'Limit', 'Icon', ...DEMO_FLEETS.map(f => f[0])],
      ...DEMO_TASKS.map((task, t) => [...task.map(String), ...claims.map(c => String(c[t]))]),
    ],
    report: [['#', 'Time', 'Fleet', 'Square', 'Result', 'Sunk ship', 'Sunk squares', 'Heat'], ...report],
  };
}

// ---------------------------------------------------------------- Admiral's Deck on the sample hunt
// Stands in for sheet-template/fire-endpoint.gs, with the same answers and the same rules.
const DEMO_PASSPHRASES = ['kraken wake', 'port sarim', 'barracuda'];   // one per DEMO_FLEETS row
const DEMO_FIRED = [];   // [fleet, square, result, sunk ship, sunk squares, time, heat]

async function demoDeck({ action, pass, square }) {
  await new Promise(resolve => setTimeout(resolve, 300));   // feel like a round trip
  const index = DEMO_PASSPHRASES.indexOf(String(pass || '').trim().toLowerCase().replace(/\s+/g, ' '));
  if (index < 0) return { ok: false, signedOut: true, error: 'That passphrase doesn\'t match any fleet.' };
  const scenario = new URLSearchParams(location.search).get('demo');
  const read = () => {
    const b = buildBattle(demoRaw(scenario)), fleet = b.fleets[index];
    return {
      fleet: fleet.name, admiral: fleet.admiral, earned: fleet.earned, fired: fleet.fired, ammo: fleet.ammo, finished: fleet.finished,
      shots: b.shots.filter(s => s.fleet === fleet).map(s => ({
        number: s.number, time: s.time, square: s.square, result: s.result, heat: s.heat, sunk: s.sunk, sunkSquares: s.sunkSquares.join(' ') })),
    };
  };
  const before = read();
  if (action === 'login') return { ok: true, ...before };
  if (action !== 'fire') return { ok: false, error: 'Unknown action.' };
  square = String(square || '').toUpperCase().replace(/\s+/g, '');
  if (!/^[A-J](10|[1-9])$/.test(square)) return { ok: false, error: 'Pick a square from A1 to J10.' };
  if (before.finished) return { ok: false, error: 'Your pirates are already sunk.', ...before };
  if (before.ammo <= 0) return { ok: false, error: 'No ammo left. Earn more on the Bounty Board.', ...before };
  if (before.shots.some(s => s.square === square)) return { ok: false, error: 'You\'ve already fired at ' + square + '.', ...before };

  const ships = EVENT.ships.map((ship, s) => ({ name: ship.name, squares: demoSquares(DEMO_LAYOUTS[index][s], ship.length) }));
  const ship = ships.find(x => x.squares.includes(square));
  let result = 'MISS', sunk = '', sunkSquares = '', heat = '';
  if (ship) {
    result = 'HIT';
    const hit = new Set(before.shots.filter(s => s.result === 'HIT').map(s => s.square)).add(square);
    if (ship.squares.every(sq => hit.has(sq))) { sunk = ship.name; sunkSquares = ship.squares.join(' '); }
  } else {
    const gone = new Set(before.shots.map(s => s.sunk).filter(Boolean));
    heat = demoHeat(square, ships.map(s => ({ squares: s.squares, sunk: gone.has(s.name) })));
  }
  const time = new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  DEMO_FIRED.push([before.fleet, square, result, sunk, sunkSquares, time, heat]);
  return { ok: true, shot: { square, result, heat, sunk, sunkSquares }, ...read() };
}

'use strict';
// Shared page pieces: the masthead, tabs, music, status line and small helpers.

const $ = selector => document.querySelector(selector);
// The tabs. Each js/<view>.js file fills in VIEWS[view] with its title and render function.
const VIEWS = {};
// The Admiral's Deck (firing from the site) shows once fireUrl is set, and always on the sample hunt.
const TABS = [
  ['rules', 'rules', 'Hunter\'s Code', 'assets/images/pirate-hat.png'],
  ['bounties', 'bounties', 'Bounty Board', 'assets/images/cannonball.png'],
  ['chart-room', 'warroom', 'Chart Room', 'assets/images/ships-wheel.png'],
  (EVENT.fireUrl || !LIVE) && ['deck', 'deck', 'Admiral\'s Deck', 'assets/images/hit.png'],
  ['log', 'log', 'Hunt Log', 'assets/images/sailing-icon.png'],
].filter(Boolean);
// The page a visitor lands on with no #tab in the address.
const HOME_TAB = 'chart-room';
function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === false || value == null) continue;
    if (key === 'class') node.className = value;
    else if (key === 'style' && typeof value === 'object') Object.entries(value).forEach(([k, v]) => node.style.setProperty(k, v));
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat(Infinity)) if (child != null && child !== false) node.append(child.nodeType ? child : String(child));
  return node;
}
// Replace a node's contents with any mix of nodes, text and (nested) lists; '' and null are skipped.
function fill(node, ...children) {
  node.replaceChildren(...children.flat(Infinity).filter(c => c != null && c !== false && c !== ''));
}
const img = (src, alt = '', cls) => h('img', { src, alt, class: cls, loading: 'lazy' });
const shipInfo = name => EVENT.ships.find(s => s.name.toLowerCase() === String(name).toLowerCase());
// OSRS Wiki image for a task icon: either a full URL or a wiki file name without .png.
function wikiImage(name) {
  if (!name) return 'assets/images/sailing.png';
  if (/^(https?:)?\/\//.test(name) || name.includes('/')) return name;
  return 'https://oldschool.runescape.wiki/images/' + encodeURIComponent(name.replace(/ /g, '_')).replace(/%2C/g, ',') + '.png';
}
const fleetStyle = fleet => ({ '--fleet': fleet.colour });
const fleetName = fleet => h('span', { class: 'fleet-name', style: fleetStyle(fleet) }, fleet.name);
const resultIcon = shot =>
  shot.sunk ? 'assets/images/sink-hit.png' : shot.result === 'HIT' ? 'assets/images/hit.png' : 'assets/images/miss.png';
// A sunk pirate ship drawn as a wrecked hull across its squares on a .board grid.
function hull(ship, squares) {
  const cells = squares.map(sq => ({ c: sq.charCodeAt(0) - 65, r: +sq.slice(1) }));
  if (!cells.length) return null;
  const c0 = Math.min(...cells.map(p => p.c)), c1 = Math.max(...cells.map(p => p.c));
  const r0 = Math.min(...cells.map(p => p.r)), r1 = Math.max(...cells.map(p => p.r));
  return h('span', {
    class: 'hull' + (r1 > r0 ? ' down' : ''), title: 'Pirate ' + ship + ' (sunk)',
    style: { 'grid-area': `${r0 + 1} / ${c0 + 2} / ${r1 + 2} / ${c1 + 3}`, '--len': c1 - c0 + 1 },
  });
}
// A miss comes back Hot, Warm or Cold: squares to the nearest pirate ship still afloat, counting diagonals as 1.
const HEATS = {
  HOT: { word: 'Hot', far: 'a pirate ship is next to it, maybe diagonally' },
  WARM: { word: 'Warm', far: 'a pirate ship is 2 squares away' },
  COLD: { word: 'Cold', far: 'no pirate ship within 2 squares' },
};
const heatOf = shot => (shot && shot.result === 'MISS' && HEATS[shot.heat] ? shot.heat.toLowerCase() : '');
// Words for a chart square's tooltip and screen readers: "hit", "miss" or "miss, hot".
const shotWords = shot => (shot.result === 'HIT' ? 'hit' : 'miss' + (heatOf(shot) ? ', ' + heatOf(shot) : ''));
const shotClass = shot => (shot.result === 'HIT' ? 'hit' : 'miss' + (heatOf(shot) ? ' heat-' + heatOf(shot) : ''));
function resultText(shot) {
  if (shot.result === 'REPEAT') return h('span', { class: 'result-repeat' }, 'Repeat (wasted)');
  if (shot.result === 'MISS') return h('span', { class: 'result-miss' }, 'Miss',
    heatOf(shot) ? h('span', { class: 'heat ' + heatOf(shot) }, ' · ' + HEATS[shot.heat].word) : '');
  return h('span', { class: 'result-hit' }, 'Hit');
}

// Builds the header, tabs and footer once. The tabs switch views in place, so the music keeps playing.
function masthead() {
  const music = h('div', { class: 'music' });
  const header = h('header', { class: 'masthead' },
    img('assets/images/pirate-ship.png', '', 'art left'),
    h('div', { class: 'brand' },
      h('h1', {}, EVENT.name),
      h('div', { class: 'tagline' }, EVENT.tagline)),
    img('assets/images/kraken.png', '', 'art'),
    music);
  const nav = h('nav', { class: 'event-tabs', 'aria-label': EVENT.name },
    TABS.map(([id, , label, icon]) => h('a', { href: '#' + id, 'data-tab': id }, img(icon), label)));
  nav.style.setProperty('--tabs', TABS.length);
  document.body.prepend(header, nav);
  document.body.append(h('footer', {},
    'Game art by Jagex, images from the ', h('a', { href: 'https://oldschool.runescape.wiki/' }, 'Old School RuneScape Wiki'),
    '. Music: Sea Shanty 2.'));
  setUpMusic(music);
  return nav;
}

// Music is always off until the visitor clicks Play. While it plays, a slider sets the volume.
function setUpMusic(box) {
  const audio = new Audio('assets/audio/sea-shanty-2.mp3');
  audio.loop = true;
  audio.preload = 'none';
  const key = 'pirate-hunt-volume';
  let volume = 0.3;
  try { const saved = parseFloat(localStorage.getItem(key)); if (saved >= 0 && saved <= 1) volume = saved; } catch {}
  audio.volume = volume;

  const button = h('button', { type: 'button', 'aria-pressed': 'false' }, 'Play music');
  const slider = h('input', { type: 'range', min: '0', max: '100', step: '1', value: String(Math.round(volume * 100)),
    'aria-label': 'Music volume', title: 'Volume' });
  const sliderBox = h('label', { class: 'volume', hidden: true }, img('assets/images/music.png', '', 'icon pixel'), slider);
  box.append(button, sliderBox);

  const show = () => {
    const playing = !audio.paused;
    button.textContent = playing ? 'Stop music' : 'Play music';
    button.setAttribute('aria-pressed', String(playing));
    sliderBox.hidden = !playing;
  };
  audio.addEventListener('play', show);
  audio.addEventListener('pause', show);
  button.addEventListener('click', () => { if (audio.paused) audio.play().catch(show); else audio.pause(); });
  slider.addEventListener('input', () => {
    audio.volume = slider.value / 100;
    slider.style.setProperty('--level', slider.value + '%');
    try { localStorage.setItem(key, String(audio.volume)); } catch {}
  });
  slider.style.setProperty('--level', slider.value + '%');
  try { localStorage.removeItem('fleet-royale-music'); sessionStorage.removeItem('fleet-royale-music-at'); } catch {}
}

// "Sheet checked at …" line with a Refresh button. Returns the element to place.
function statusLine(refresh) {
  const text = h('span');
  const button = h('button', { type: 'button', onclick: () => refresh() }, 'Refresh');
  const line = h('div', { class: 'status' }, text, button);
  line.update = (status, battle) => {
    text.replaceChildren();
    line.hidden = Boolean(status.demo);
    if (status.error) {
      text.append(h('span', { class: 'error' }, 'Couldn\'t load the latest hunt news: ' + status.error + ' '),
        status.at ? 'Showing the copy from ' + new Date(status.at).toLocaleString() + '.' : '');
    } else if (status.at) {
      text.append('Sheet checked at ' + new Date(status.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) +
        ' · Refreshes every ' + (EVENT.refreshSeconds === 60 ? 'minute' : EVENT.refreshSeconds + ' seconds') + (status.stale ? ' · Updating…' : ''));
    }
    void battle;
  };
  return line;
}

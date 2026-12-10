'use strict';
// Shared page pieces: the masthead, tabs, music, status line and small helpers.

const $ = selector => document.querySelector(selector);
// The four tabs. Each js/<view>.js file fills in VIEWS[view] with its title and render function.
const VIEWS = {};
const TABS = [
  ['war-room', 'warroom', 'War Room', 'assets/images/ships-wheel.png'],
  ['bounties', 'bounties', 'Bounty Board', 'assets/images/cannonball.png'],
  ['log', 'log', 'Battle Log', 'assets/images/sailing-icon.png'],
  ['rules', 'rules', 'Articles of War', 'assets/images/pirate-hat.png'],
];
function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === false || value == null) continue;
    if (key === 'class') node.className = value;
    else if (key === 'style' && typeof value === 'object') Object.entries(value).forEach(([k, v]) => node.style.setProperty(k, v));
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat()) if (child != null && child !== false) node.append(child.nodeType ? child : String(child));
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
function resultText(shot) {
  if (shot.result === 'REPEAT') return h('span', { class: 'result-repeat' }, 'Repeat (wasted)');
  if (shot.result === 'MISS') return h('span', { class: 'result-miss' }, 'Miss');
  return h('span', { class: 'result-hit' }, 'Hit');
}

// Builds the header, tabs and footer once. The tabs switch views in place, so the music keeps playing.
function masthead() {
  const music = h('button', { class: 'music', type: 'button' }, 'Play music');
  const header = h('header', { class: 'masthead' },
    img('assets/images/pirate-ship.png', '', 'art left'),
    h('div', { class: 'brand' },
      h('h1', {}, EVENT.name),
      h('div', { class: 'tagline' }, EVENT.tagline)),
    img('assets/images/kraken.png', '', 'art'),
    music);
  const nav = h('nav', { class: 'event-tabs', 'aria-label': EVENT.name },
    TABS.map(([id, , label, icon]) => h('a', { href: '#' + id, 'data-tab': id }, img(icon), label)));
  document.body.prepend(header, nav);
  document.body.append(h('footer', {},
    'Game art by Jagex, images from the ', h('a', { href: 'https://oldschool.runescape.wiki/' }, 'Old School RuneScape Wiki'),
    '. Music: Sea Shanty 2.'));
  setUpMusic(music);
  return nav;
}

function setUpMusic(button) {
  const audio = new Audio('assets/audio/sea-shanty-2.mp3');
  audio.loop = true;
  audio.volume = 0.3;
  const key = 'fleet-royale-music';
  const show = () => { button.textContent = audio.paused ? 'Play music' : 'Mute music'; };
  try {
    const at = +sessionStorage.getItem(key + '-at');
    if (at > 0) audio.addEventListener('loadedmetadata', () => { audio.currentTime = at % (audio.duration || Infinity); }, { once: true });
  } catch {}
  addEventListener('pagehide', () => { try { sessionStorage.setItem(key + '-at', String(audio.currentTime)); } catch {} });
  button.addEventListener('click', () => {
    if (audio.paused) audio.play().then(show, show); else { audio.pause(); show(); }
    try { localStorage.setItem(key, audio.paused ? 'off' : 'on'); } catch {}
  });
  // Resume if the visitor had it on; browsers only allow it after their first click.
  try {
    if (localStorage.getItem(key) === 'on') {
      const resume = () => { audio.play().then(show, () => {}); document.removeEventListener('pointerdown', resume); };
      audio.play().then(show, () => document.addEventListener('pointerdown', resume));
    }
  } catch {}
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
      text.append(h('span', { class: 'error' }, 'Couldn\'t load the latest battle news: ' + status.error + ' '),
        status.at ? 'Showing the copy from ' + new Date(status.at).toLocaleString() + '.' : '');
    } else if (status.at) {
      text.append('Sheet checked at ' + new Date(status.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) +
        ' · Refreshes every ' + (EVENT.refreshSeconds === 60 ? 'minute' : EVENT.refreshSeconds + ' seconds') + (status.stale ? ' · Updating…' : ''));
    }
    void battle;
  };
  return line;
}

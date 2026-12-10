'use strict';
// One page, four tabs: the War Room, Bounty Board, Battle Log and Articles of War.
// Switching tabs only swaps the view, so the music and the loaded battle carry on.

const nav = masthead();
const main = $('main');
let refresh, latest = null;
const status = statusLine(() => refresh());

function currentTab() {
  const id = location.hash.slice(1);
  return TABS.find(tab => tab[0] === id) || TABS[0];
}
function show() {
  const [id, view] = currentTab();
  for (const link of nav.querySelectorAll('a')) {
    if (link.dataset.tab === id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.title = VIEWS[view].title + ' · ' + EVENT.name;
  if (latest) VIEWS[view].render(...latest);
  else fill(main, status, h('p', { class: 'empty' }, 'Loading the fleets…'));
}

show();
refresh = watchBattle((battle, state) => { latest = [battle, state]; show(); });
addEventListener('hashchange', () => { show(); scrollTo(0, 0); });

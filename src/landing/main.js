import './landing.css';
import './access.js';

// The hero roll "edits itself" as you scroll: near-duplicates are cut, then the picks
// earn their gold numbers in carousel order, then the caption + song arrive.
// Without JS, or with reduced motion, the page shows the finished edit.

const hero = document.querySelector('[data-hero]');
const roll = document.querySelector('[data-roll]');
const tiles = [...roll.querySelectorAll('li')];
const dups = tiles.filter((t) => t.dataset.kind === 'dup');
const picks = tiles.filter((t) => t.dataset.kind === 'pick').sort((a, b) => a.dataset.pick - b.dataset.pick);
const post = document.querySelector('[data-post]');
const status = document.querySelector('[data-status]');
const countDups = document.querySelector('[data-count-dups]');
const countPicks = document.querySelector('[data-count-picks]');
const animate = document.documentElement.classList.contains('js');

const between = (from, to, i, n) => from + ((to - from) * i) / Math.max(1, n - 1);
const dupAt = dups.map((_, i) => between(0.06, 0.4, i, dups.length));
const pickAt = picks.map((_, i) => between(0.47, 0.76, i, picks.length));

function setPicked(tile, on) {
  if (on === tile.classList.contains('is-picked')) return;
  tile.classList.toggle('is-picked', on);
  if (on) {
    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = tile.dataset.pick;
    tile.appendChild(badge);
  } else {
    tile.querySelector('.badge')?.remove();
  }
}

// Phones and portrait tablets show bigger tiles while the edit runs, then compact the roll to make
// room for the caption card. View Transitions animate the reflow, but only when the roll's size
// really changes (on wide screens it doesn't, and a needless transition just flickers the tiles).
tiles.forEach((t, i) => (t.style.viewTransitionName = `roll-${i + 1}`));
let isFinished = null;
let transition = null;
function setFinished(on) {
  if (on === isFinished) return;
  const first = isFinished === null;
  isFinished = on;
  const apply = () => {
    roll.classList.toggle('is-compact', on);
    post.classList.toggle('is-shown', on);
  };
  const before = roll.getBoundingClientRect().width;
  roll.classList.toggle('is-compact', on);
  const resizes = Math.abs(roll.getBoundingClientRect().width - before) > 1;
  roll.classList.toggle('is-compact', !on);
  if (!first && resizes && animate && document.startViewTransition && !transition) {
    transition = document.startViewTransition(apply);
    transition.finished.finally(() => {
      transition = null;
      // the scroll may have crossed back while it ran: settle on the current state
      roll.classList.toggle('is-compact', isFinished);
      post.classList.toggle('is-shown', isFinished);
    });
  } else {
    apply();
  }
}

let lastWord = '';
function setStatus(word, done = false) {
  if (word === lastWord) return;
  lastWord = word;
  status.textContent = word;
  status.classList.toggle('done', done);
}

function render(p) {
  let cut = 0;
  dups.forEach((t, i) => {
    const on = p >= dupAt[i];
    t.classList.toggle('is-cut', on);
    if (on) cut++;
  });
  let picked = 0;
  picks.forEach((t, i) => {
    const on = p >= pickAt[i];
    setPicked(t, on);
    if (on) picked++;
  });
  // Hysteresis: Safari's toolbar resizes the viewport mid-scroll, which nudges `p`. Finish at 0.84,
  // un-finish only below 0.78, so the roll can't flip back and forth (the old end-of-scroll jitter).
  const finished = isFinished ? p >= 0.78 : p >= 0.84;
  roll.classList.toggle('is-done', p >= 0.78);
  setFinished(finished);
  countDups.textContent = cut;
  countPicks.textContent = picked;

  if (p < 0.04) setStatus('Reading your roll…');
  else if (p < 0.44) setStatus('Hunting duplicates…');
  else if (p < 0.78) setStatus('Picking your best…');
  else if (!finished) setStatus('Writing the caption…');
  else setStatus('Ready to post.', true);
}

if (!animate) {
  render(1);
} else {
  let frame = 0;
  const update = () => {
    frame = 0;
    const travel = hero.offsetHeight - window.innerHeight;
    const p = travel > 0 ? Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / travel)) : 1;
    render(p);
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  update();
}

// Hide the floating "Try it free" bar where the page already shows that action.
const dock = document.querySelector('.lp-dock');
const ownCta = document.querySelectorAll('.closer, .pricing');
if (dock && 'IntersectionObserver' in window) {
  const visible = new Set();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
    dock.classList.toggle('is-hidden', visible.size > 0);
  });
  ownCta.forEach((el) => io.observe(el));
}

// "Everything you need" demo: the caption tone tabs switch between three example captions.
const CAPTIONS = {
  heartfelt: 'Some summers you photograph. Some you just live. This one was both. 🌅 #summerdump #goldenhour #withfriends',
  witty: 'Tram rides: survived. Dinner: demolished. Sunset: clearly posing for us. ☀️ #summerdump #photodump #nofilterneeded',
  poetic: 'Salt on our skin, gold on the water, and a city that kept its lights on for us. 🌊 #goldenhour #summerdump #slowtravel',
};
const demo = document.querySelector('[data-caption-demo]');
if (demo) {
  const tabs = [...demo.querySelectorAll('[role="tab"]')];
  const panel = demo.querySelector('[role="tabpanel"]');
  const select = (tab, focus = false) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    panel.textContent = CAPTIONS[tab.dataset.tone];
    panel.setAttribute('aria-labelledby', tab.id);
    if (focus) tab.focus();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (step) select(tabs[(i + step + tabs.length) % tabs.length], true);
    });
  });
}

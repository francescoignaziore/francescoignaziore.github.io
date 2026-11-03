const favTab = document.getElementById('favTab');
const favPanel = document.getElementById('favPanel');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const rand = (a, b) => a + Math.random() * (b - a);

function tabCenter() {
  const r = favTab.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

// Like letting go of slips of paper: each line is released at the tab, floats
// up, then drifts down swaying side to side and settles gently where it lands.
function drift(t) {
  favPanel.querySelectorAll('.fav-label p').forEach((el) => {
    el.getAnimations().forEach((a) => a.cancel());
    const r = el.getBoundingClientRect();
    const dx = t.x - (r.left + r.width / 2);
    const dy = t.y - (r.top + r.height / 2);
    const peak = -rand(120, 190);
    const sway = rand(22, 38) * (Math.random() < 0.5 ? -1 : 1);
    const tilt = rand(-3, 3);
    const ease = 'cubic-bezier(.45,0,.55,1)';
    el.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(0.5)`, opacity: 0, easing: 'cubic-bezier(.2,.7,.4,1)' },
      { transform: `translate(${dx * 0.6}px, ${peak}px) rotate(${sway * 0.2}deg)`, opacity: 1, offset: 0.18, easing: ease },
      { transform: `translate(${sway}px, ${peak * 0.72}px) rotate(${sway * 0.35}deg)`, offset: 0.36, easing: ease },
      { transform: `translate(${-sway * 0.75}px, ${peak * 0.46}px) rotate(${-sway * 0.28}deg)`, offset: 0.55, easing: ease },
      { transform: `translate(${sway * 0.45}px, ${peak * 0.22}px) rotate(${sway * 0.16}deg)`, offset: 0.73, easing: ease },
      { transform: `translate(${-sway * 0.15}px, ${peak * 0.06}px) rotate(${tilt - sway * 0.05}deg)`, offset: 0.88, easing: ease },
      { transform: `translate(0, 0) rotate(${tilt}deg)`, opacity: 1 },
    ], { duration: rand(2300, 2900), delay: rand(0, 450), fill: 'both' });
  });
}

// One-shot: clicking the tab removes it and drops the favourites, which then stay put
if (favTab && favPanel) {
  favTab.addEventListener('click', () => {
    const from = tabCenter(); // measure before the tab is gone
    document.querySelector('.edge-tab')?.remove();
    favTab.remove();
    favPanel.classList.add('is-open');
    if (!calm) drift(from);
  }, { once: true });
}

// Publications: clicking a "?" draws a line out to a thought cloud with a one-line summary
document.querySelectorAll('.has-thought').forEach((row) => {
  const q = row.querySelector('.pub-q');
  const thought = row.querySelector('.pub-thought');
  q.setAttribute('role', 'button');
  q.setAttribute('tabindex', '0');
  q.setAttribute('aria-hidden', 'false');
  q.setAttribute('aria-label', 'What is this paper about?');
  const plus = row.querySelector('.pt-plus-hit');
  const close = () => {
    thought.classList.remove('is-open', 'is-expanded');
    plus?.setAttribute('aria-expanded', 'false');
  };
  const toggle = (e) => {
    e.stopPropagation();
    if (thought.classList.contains('is-open')) return close();
    // only one cloud open at a time
    document.querySelectorAll('.pub-thought.is-open').forEach((t) => t.closest('.has-thought')._closeThought?.());
    thought.classList.add('is-open');
  };
  row._closeThought = close;
  plus?.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = thought.classList.toggle('is-expanded');
    plus.setAttribute('aria-expanded', String(open));
  });
  q.addEventListener('click', toggle);
  q.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(e); }
  });
  document.addEventListener('click', (e) => {
    if (!thought.contains(e.target)) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });
});

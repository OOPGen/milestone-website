/* Scroll reveals and the hand-over between pages.

   Reveals: this file only marks what is still below the screen (data-rv) and
   says when it arrives (data-in); styles/motion.css decides how each kind
   moves. Nothing already on screen is ever hidden, and without this script
   everything simply shows.

   Page changes: browsers with cross-document view transitions draw the purple
   curtain from CSS alone. For the rest, a click here draws the same curtain
   and index.html lifts it on the next page. */

// kind: selectors. Not everything moves: forms, lists of links and small print do not.
const REVEAL = {
  rise: '.label, .welcome h2, .welcome-body > *, .pillars-head h2, .prog-head > :not(.label), .prog-text, .why-head > *, .life-text > *, .words h2, .join-head > :not(.label), .join ol li, .news-head > *, .values h2, .values li, .belief-text > *, .people > div, .chart-head > *, .chart li[id], .method-text h2, .method-text li, .places h2, .places dl div, .path h2, .road li, .enquire-side, .needs h2, .day > *, .outside-text > *, .outfits h2, .clubs h2, .clubs dl div, .con-form > h2',
  card: '.pillars li, .why li',
  focus: '.welcome blockquote, .words dl > div, .facing p, .footer-tag span',
  mask: '.welcome-photo, .prog-photo, .join-photo, .belief-photo img, .method-photo img, .people > img, .outside img',
  settle: '.life > a, .gal li, .outfits li, .news-grid article, .paper-posts article:not(:first-child), .con-place img',
};
const STEP = 80, MOST = 6; // ms between neighbours, and how many wait their turn

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;

function reveal() {
  if (calm.matches || !('IntersectionObserver' in window)) return;
  const waiting = new Set();
  const done = el => { waiting.delete(el); el.removeAttribute('data-rv'); el.removeAttribute('data-in'); el.style.removeProperty('--wait-in'); };

  const show = els => {
    const turn = new Map();
    for (const el of els) {
      observer.unobserve(el);
      const n = turn.get(el.parentNode) ?? 0;
      turn.set(el.parentNode, n + 1);
      el.style.setProperty('--wait-in', `${Math.min(n, MOST) * STEP}ms`);
      el.setAttribute('data-in', '');
      const over = e => { if (e.target === el && !e.pseudoElement) { el.removeEventListener('animationend', over); done(el); } };
      el.addEventListener('animationend', over);
      waiting.delete(el);
    }
    if (!waiting.size) stop();
  };
  const observer = new IntersectionObserver(
    seen => show(seen.filter(s => s.isIntersecting).map(s => s.target)), { rootMargin: '99999px 0px -7% 0px' }); // whatever a quick scroll has already passed counts too

  // the keyboard can arrive before the scroll does
  const onFocus = e => { const el = e.target.closest?.('[data-rv]:not([data-in])'); if (el) show([el]); };
  const onCalm = () => { if (calm.matches) { [...document.querySelectorAll('[data-rv]')].forEach(done); stop(); } };
  function stop() {
    observer.disconnect();
    document.removeEventListener('focusin', onFocus);
    calm.removeEventListener('change', onCalm);
  }

  // read every position first, then write, so the page is measured only once
  const below = [];
  for (const [kind, selector] of Object.entries(REVEAL)) {
    for (const el of document.querySelectorAll(selector)) if (el.getBoundingClientRect().top > innerHeight) below.push([el, kind]);
  }
  for (const [el, kind] of below) { el.setAttribute('data-rv', kind); waiting.add(el); observer.observe(el); }
  document.addEventListener('focusin', onFocus);
  calm.addEventListener('change', onCalm);
}

function pageChanges() {
  const native = 'CSSViewTransitionRule' in window;
  let timer;
  const settle = () => { clearTimeout(timer); root.classList.remove('leaving', 'curtain-out'); };

  document.addEventListener('click', e => {
    if (calm.matches || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href]');
    if (!a || a.target || a.hasAttribute('download') || a.origin !== location.origin || a.pathname === location.pathname) return;
    root.classList.add('leaving'); // the page starts to dim at once, while the next one loads
    clearTimeout(timer);
    timer = setTimeout(settle, 6000); // if the next page never comes
    if (native) return;
    e.preventDefault();
    root.classList.add('curtain-out');
    try { sessionStorage.setItem('curtain', '1'); } catch { /* the next page just opens */ }
    setTimeout(() => location.assign(a.href), 360);
  });
  // the Back button can bring this page back exactly as it was left
  addEventListener('pageshow', e => e.persisted && settle());
}

export function startMotion() { reveal(); pageChanges(); }

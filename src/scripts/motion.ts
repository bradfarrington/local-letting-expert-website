// Scroll reveals and number counters.
//
// Search-engine safe by design:
// - Nothing is hidden in the HTML. Only elements that start below the
//   screen are hidden, and only by this script, so a crawler that renders
//   the whole page at once (Googlebot uses a very tall window) sees
//   everything, and so does anyone without JavaScript.
// - Counters never touch the real text. "15+" stays "15+" in the page at
//   all times; the counting number is drawn on top by CSS (::after, from a
//   data attribute), which search engines don't read.
// - Crawlers, Lighthouse and reduced-motion users get no motion at all.

const BOT = /bot|crawl|spider|slurp|lighthouse|headless|google|bing|yandex|baidu|duckduck|facebookexternalhit|embedly|preview/i;

// Groups of elements that reveal on scroll. Items inside one group that
// come into view together are staggered.
const REVEAL = [
  '.intro__text', '.intro__img', '.proof__quote', '.proof__stats > div',
  '.panel', '.homes__intro', '.carousel',
  '.reviews__head', '.reviews__viewport',
  '.cta__inner',
  '.section-title', '.pointlist__head', '.pointlist__item', '.cols3 > div',
  '.notice', '.facts > div', '.docs', '.rooms', '.fees-note',
  '.gallery h2', '.gallery__grid > li', '.more-homes h2', '.more-homes .results > li', '.more-homes__list > li',
  '.contact__details', '.contact__form-wrap',
  '.prose > *',
].join(',');

export function canAnimate(): boolean {
  return (
    'IntersectionObserver' in window &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
    !BOT.test(navigator.userAgent) &&
    !navigator.webdriver
  );
}

export function initMotion(): void {
  if (!canAnimate()) return;
  document.documentElement.classList.add('motion');
  initReveals();
  initCounters();
}

function initReveals(): void {
  const vh = window.innerHeight;
  // Only hide what is still below the screen; anything already visible
  // (or above, on a reload part-way down) is left exactly as it is.
  const els = [...document.querySelectorAll<HTMLElement>(REVEAL)].filter(
    (el) => el.getBoundingClientRect().top > vh * 0.92,
  );
  if (!els.length) return;

  const io = new IntersectionObserver(
    (entries) => {
      const shown = entries.filter((e) => e.isIntersecting).map((e) => e.target as HTMLElement);
      shown.forEach((el, i) => {
        el.style.setProperty('--reveal-delay', `${Math.min(i, 5) * 90}ms`);
        el.classList.add('is-in');
        io.unobserve(el);
        // drop the inline delay once it has played, so hover effects aren't delayed
        el.addEventListener('transitionend', () => el.style.removeProperty('--reveal-delay'), { once: true });
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  );

  for (const el of els) {
    el.classList.add('reveal');
    io.observe(el);
  }
}

// <dd data-counter>15+</dd>: counts up from 0 to the number in the text,
// keeping its prefix, suffix and decimal places.
function initCounters(): void {
  const els = document.querySelectorAll<HTMLElement>('[data-counter]');
  if (!els.length) return;

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        count(e.target as HTMLElement);
      }
    },
    { threshold: 0.6 },
  );
  els.forEach((el) => io.observe(el));
}

function count(el: HTMLElement): void {
  const m = (el.textContent ?? '').trim().match(/^(\D*)(\d+(?:\.(\d+))?)(.*)$/);
  if (!m) return;
  const [, prefix, num, decimals = '', suffix] = m;
  const target = parseFloat(num);
  const places = decimals.length;
  const duration = 1400;
  const from = 0;
  const show = (v: number) => el.setAttribute('data-counter-now', prefix + v.toFixed(places) + suffix);

  show(from);
  el.classList.add('is-counting');
  const t0 = performance.now();
  const tick = (now: number) => {
    const p = Math.min(1, (now - t0) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    show(from + (target - from) * eased);
    if (p < 1) requestAnimationFrame(tick);
    else {
      el.classList.remove('is-counting');
      el.removeAttribute('data-counter-now');
    }
  };
  requestAnimationFrame(tick);
}

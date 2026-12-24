// Property carousel. The markup is a native scroll-snap row; this adds
// the centred active card, prev/next arrows (tablet+), dots and looping.

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export function initCarousel(el: HTMLElement): void {
  const track = el.querySelector<HTMLElement>('.lle-carousel__track');
  const prev = el.querySelector<HTMLButtonElement>('.lle-carousel__btn--prev');
  const next = el.querySelector<HTMLButtonElement>('.lle-carousel__btn--next');
  const dotsWrap = el.querySelector<HTMLElement>('.lle-carousel__dots');
  if (!track || !prev || !next || !dotsWrap) return;

  const cards = Array.from(track.children) as HTMLElement[];
  if (cards.length < 2) return;

  let active = -1;
  // while the script is moving the track, scroll events must not change the active card
  let lockUntil = 0;
  const behavior = (): ScrollBehavior => (reduceMotion.matches ? 'auto' : 'smooth');

  const dots = cards.map((card, i) => {
    const street = card.querySelector('.lle-listing__street')?.textContent ?? `property ${i + 1}`;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lle-carousel__dot';
    b.setAttribute('aria-label', `Show ${street}`);
    b.innerHTML = '<span></span>';
    b.addEventListener('click', () => goTo(i));
    dotsWrap.appendChild(b);
    return b;
  });

  const centreOffset = (i: number) =>
    cards[i].offsetLeft - (track.clientWidth - cards[i].offsetWidth) / 2;

  function goTo(i: number, instant = false) {
    const n = cards.length;
    i = ((i % n) + n) % n; // loop round
    setActive(i);
    lockUntil = performance.now() + (instant ? 150 : 700);
    track!.scrollTo({ left: centreOffset(i), behavior: instant ? 'auto' : behavior() });
  }

  function setActive(i: number) {
    if (i === active) return;
    active = i;
    const wide = window.innerWidth >= 768;
    cards.forEach((c, k) => {
      c.classList.toggle('is-active', k === i);
      // side cards are taken out of the tab order on wider screens
      const link = c.querySelector('a');
      if (link) link.tabIndex = k === i || !wide ? 0 : -1;
    });
    dots.forEach((d, k) => d.setAttribute('aria-current', k === i ? 'true' : 'false'));
  }

  function nearest(): number {
    const mid = track!.scrollLeft + track!.clientWidth / 2;
    let best = 0;
    let bestDist = Infinity;
    cards.forEach((c, k) => {
      const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
      if (d < bestDist) { bestDist = d; best = k; }
    });
    return best;
  }

  let ticking = false;
  track.addEventListener('scroll', () => {
    if (ticking || performance.now() < lockUntil) return;
    ticking = true;
    requestAnimationFrame(() => { setActive(nearest()); ticking = false; });
  }, { passive: true });

  prev.addEventListener('click', () => goTo(active - 1));
  next.addEventListener('click', () => goTo(active + 1));

  // on wider screens, clicking a side card centres it instead of following the link
  track.addEventListener('click', (e) => {
    const card = (e.target as Element).closest<HTMLElement>('.lle-listing');
    if (!card || window.innerWidth < 768) return;
    const i = cards.indexOf(card);
    if (i !== active) { e.preventDefault(); goTo(i); }
  });

  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(active - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(active + 1); }
  });

  // keep the active card centred when the layout changes
  new ResizeObserver(() => goTo(active, true)).observe(track);

  prev.hidden = false;
  next.hidden = false;
  dotsWrap.hidden = false;
  el.classList.add('is-enhanced');

  const start = Math.min(parseInt(el.dataset.start ?? '0', 10) || 0, cards.length - 1);
  setActive(start);
  // centre once styles have loaded (in dev, Vite injects CSS after scripts run)
  if (document.readyState === 'complete') goTo(start, true);
  else window.addEventListener('load', () => goTo(active, true), { once: true });
}

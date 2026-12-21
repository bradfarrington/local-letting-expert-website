// Live Google reviews (api/reviews.ts) for elements marked [data-google-reviews]:
//   "quote"  the large quote: cycles through her latest reviews
//   "proof"  the homepage strip: a short review and her Google rating
// Each element already shows Michael H.'s quote; it's only replaced once
// Google answers. Nothing is fetched until a reviews section is near the screen.
// Text is set with textContent only: review text never becomes HTML.

interface Review {
  rating: number;
  text: string;
  when: string;
  author: string;
  authorUri: string;
  uri: string;
}
interface Reviews {
  available: boolean;
  rating: number | null;
  count: number;
  mapsUri: string;
  reviews: Review[];
}

let request: Promise<Reviews | null> | null = null;
const load = () =>
  (request ??= fetch('/api/reviews/')
    .then((r) => (r.ok ? (r.json() as Promise<Reviews>) : null))
    .catch(() => null));

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const link = (href: string, text: string, cls?: string) => {
  const a = el('a', cls, text);
  a.href = href;
  a.rel = 'noopener';
  return a;
};
const stars = (n: number) => '★★★★★'.slice(0, Math.round(n)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(n));
const formatRating = (n: number) => n.toFixed(1);

/** Up to `max` characters, cut at a sentence (or word) end. */
function excerpt(text: string, max: number): { text: string; cut: boolean } {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return { text: t, cut: false };
  const part = t.slice(0, max);
  const sentence = part.match(/^.*[.!?](?=\s)/)?.[0];
  return { text: sentence && sentence.length > max * 0.5 ? sentence : part.replace(/\s+\S*$/, '') + '…', cut: true };
}

/** "Read on Google Maps" attribution, required wherever Places data is shown. */
function attribution(data: Reviews) {
  const p = el('p', 'greviews__source');
  p.append(
    el('span', 'greviews__stars', stars(data.rating ?? 5)),
    ` ${formatRating(data.rating ?? 5)} from ${data.count} reviews on `,
    link(data.mapsUri || 'https://www.google.com/maps/search/?api=1&query=Local+Letting+Expert+Tamworth', 'Google Maps'),
  );
  return p;
}

function renderQuote(root: HTMLElement, data: Reviews) {
  const reviews = data.reviews.filter((r) => r.rating >= 4);
  if (!reviews.length) return;
  const quote = root.querySelector('blockquote p');
  const caption = root.querySelector('figcaption');
  if (!quote || !caption) return;

  let i = 0;
  const show = () => {
    const r = reviews[i];
    const { text, cut } = excerpt(r.text, 320);
    quote.textContent = `“${text}”`;
    caption.replaceChildren(
      r.authorUri ? link(r.authorUri, r.author, 'greviews__author') : el('strong', 'greviews__author', r.author),
      ` ${stars(r.rating)}${r.when ? ` · ${r.when}` : ''}`,
      ...(cut && r.uri ? [' · ', link(r.uri, 'Read the full review')] : []),
    );
    counter.textContent = `${i + 1} of ${reviews.length}`;
  };

  const nav = el('div', 'greviews__nav');
  const counter = el('span', 'greviews__count');
  counter.setAttribute('aria-live', 'polite');
  if (reviews.length > 1) {
    const prev = el('button', 'greviews__btn', '←');
    const next = el('button', 'greviews__btn', '→');
    prev.type = next.type = 'button';
    prev.setAttribute('aria-label', 'Previous review');
    next.setAttribute('aria-label', 'Next review');
    prev.addEventListener('click', () => { i = (i - 1 + reviews.length) % reviews.length; show(); });
    next.addEventListener('click', () => { i = (i + 1) % reviews.length; show(); });
    nav.append(prev, counter, next);
  }
  root.querySelector('figure')?.append(nav, attribution(data));
  root.classList.add('is-live');
  show();
}

function renderProof(root: HTMLElement, data: Reviews) {
  // her rating as a third stat
  const stat = root.querySelector<HTMLElement>('[data-google-rating]');
  if (stat && data.rating) {
    stat.querySelector('dd')!.textContent = formatRating(data.rating);
    const dt = stat.querySelector('dt')!;
    dt.replaceChildren(`Google rating, ${data.count} reviews`);
    stat.hidden = false;
  }
  // the shortest good review with text as the mini quote
  const r = [...data.reviews].filter((x) => x.rating >= 4).sort((a, b) => a.text.length - b.text.length)[0];
  const quote = root.querySelector('.proof__quote blockquote p');
  const caption = root.querySelector('.proof__quote figcaption');
  const avatar = root.querySelector('.proof__avatar');
  if (!r || !quote || !caption) return;
  quote.textContent = `“${excerpt(r.text, 110).text}”`;
  caption.replaceChildren(`${r.author}, Google review · `, link(data.mapsUri || r.uri, 'Google Maps'));
  if (avatar) avatar.textContent = r.author.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

let started = false;
export function initGoogleReviews() {
  if (started) return;
  started = true;
  const roots = [...document.querySelectorAll<HTMLElement>('[data-google-reviews]')];
  if (!roots.length || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(
    async (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const data = await load();
      if (!data?.available) return;
      for (const root of roots) {
        if (root.dataset.googleReviews === 'quote') renderQuote(root, data);
        else if (root.dataset.googleReviews === 'proof') renderProof(root, data);
      }
    },
    { rootMargin: '400px 0px' },
  );
  roots.forEach((r) => io.observe(r));
}

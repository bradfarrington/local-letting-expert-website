// Client-side filtering and sorting for /properties/.
// Filters live in the URL (?area=Tamworth&bedrooms=2) so results can be shared,
// and the old WordPress search links (area, min_price, max_price) still work.

import { initLocationSearch, matchesLocation } from './location-search';

const FIELDS = ['area', 'min_price', 'max_price', 'bedrooms', 'type', 'sort', 'hide_let'] as const;

export function initFilters(): void {
  const form = document.querySelector<HTMLFormElement>('[data-filters]');
  const list = document.querySelector<HTMLElement>('[data-results]');
  const count = document.querySelector<HTMLElement>('[data-count]');
  const empty = document.querySelector<HTMLElement>('[data-empty]');
  const sort = document.querySelector<HTMLSelectElement>('[data-sort]');
  const hideLet = document.querySelector<HTMLInputElement>('[data-hide-let]');
  const clear = document.querySelector<HTMLButtonElement>('[data-clear]');
  if (!form || !list || !count || !empty || !sort || !hideLet) return;

  const cards = Array.from(list.children) as HTMLElement[];
  const field = (name: string) => form.elements.namedItem(name) as HTMLSelectElement | HTMLInputElement | null;

  // restore from URL
  const params = new URLSearchParams(location.search);
  for (const name of FIELDS) {
    const v = params.get(name);
    if (v === null) continue;
    if (name === 'sort') { sort.value = v; sort.dispatchEvent(new Event('change')); }
    else if (name === 'hide_let') hideLet.checked = v === '1';
    else {
      const el = field(name);
      if (el instanceof HTMLInputElement) el.value = v;
      else if (el && [...el.options].some((o) => o.value === v)) {
        el.value = v;
        el.dispatchEvent(new Event('change')); // let the custom dropdown update
      }
    }
  }

  function apply() {
    const area = field('area')?.value ?? '';
    const min = Number(field('min_price')?.value) || 0;
    const max = Number(field('max_price')?.value) || Infinity;
    const beds = Number(field('bedrooms')?.value) || 0;
    const type = field('type')?.value ?? '';

    let shown = 0;
    for (const c of cards) {
      const d = c.dataset;
      const rent = Number(d.rent);
      const ok =
        matchesLocation(area, d.search ?? '', d.postcode ?? '') &&
        rent >= min && rent <= max &&
        Number(d.beds) >= beds &&
        (!type || d.type === type) &&
        !(hideLet.checked && d.status === 'let-agreed');
      c.hidden = !ok;
      if (ok) shown++;
    }

    // sort (DOM order, so it also reads correctly to screen readers)
    const by = sort.value;
    const sorted = [...cards].sort((a, b) => {
      if (by === 'price-asc') return Number(a.dataset.rent) - Number(b.dataset.rent);
      if (by === 'price-desc') return Number(b.dataset.rent) - Number(a.dataset.rent);
      return (b.dataset.listed ?? '').localeCompare(a.dataset.listed ?? '');
    });
    list.append(...sorted);

    count.textContent = `${shown} ${shown === 1 ? 'home' : 'homes'}`;
    empty.hidden = shown > 0;

    // keep the URL in step (filters only: no personal data)
    const q = new URLSearchParams();
    for (const name of ['area', 'min_price', 'max_price', 'bedrooms', 'type']) {
      const v = field(name)?.value;
      if (v) q.set(name, v);
    }
    if (by !== 'newest') q.set('sort', by);
    if (hideLet.checked) q.set('hide_let', '1');
    const qs = q.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
  }

  form.addEventListener('change', (e) => {
    if ((e.target as HTMLElement).id !== 'f-area') apply(); // the location box applies itself
  });
  initLocationSearch(apply);
  form.addEventListener('submit', (e) => { e.preventDefault(); apply(); });
  sort.addEventListener('change', apply);
  hideLet.addEventListener('change', apply);
  clear?.addEventListener('click', () => {
    form.reset();
    hideLet.checked = false;
    if (sort.value !== 'newest') { sort.value = 'newest'; sort.dispatchEvent(new Event('change')); }
    apply();
    field('area')?.focus();
  });

  apply();
}

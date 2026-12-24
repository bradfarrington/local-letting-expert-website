// Location search box with suggestions (WAI-ARIA combobox with list autocomplete).
// Suggestions are towns, postcode districts and streets from the listings.
// Matching itself happens in property-filters.ts; this only helps people type.

export interface Suggestion {
  /** What goes in the box */
  value: string;
  /** Shown beside it, e.g. "Tamworth · 4 homes" */
  hint: string;
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const compact = (s: string) => s.toLowerCase().replace(/\s+/g, '');

export function initLocationSearch(onCommit: () => void): void {
  const input = document.querySelector<HTMLInputElement>('[data-location-input]');
  const list = document.querySelector<HTMLUListElement>('[data-location-list]');
  const clear = document.querySelector<HTMLButtonElement>('[data-location-clear]');
  if (!input || !list) return;

  const all: Suggestion[] = JSON.parse(input.dataset.suggestions ?? '[]');
  let shown: Suggestion[] = [];
  let active = -1;

  const isOpen = () => input.getAttribute('aria-expanded') === 'true';

  function syncClear() {
    if (clear) clear.hidden = input!.value === '';
  }

  function render() {
    const q = norm(input!.value);
    const qc = compact(input!.value);
    shown = q
      ? all.filter((s) => {
          const v = norm(s.value);
          return v.startsWith(q) || v.split(/[ ,]+/).some((w) => w.startsWith(q)) || compact(s.value).startsWith(qc);
        })
      : all;
    shown = shown.slice(0, 8);
    list!.innerHTML = '';
    shown.forEach((s, i) => {
      const li = document.createElement('li');
      li.id = `loc-opt-${i}`;
      li.className = 'lle-cselect__option lle-loc__option';
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      li.innerHTML = '<span></span><small></small>';
      li.querySelector('span')!.textContent = s.value;
      li.querySelector('small')!.textContent = s.hint;
      li.addEventListener('mousedown', (e) => e.preventDefault());
      li.addEventListener('click', () => pick(i));
      li.addEventListener('mousemove', () => setActive(i));
      list!.appendChild(li);
    });
    active = -1;
    input!.removeAttribute('aria-activedescendant');
    if (shown.length && document.activeElement === input) open();
    else close();
  }

  function setActive(i: number) {
    if (!shown.length) return;
    active = (i + shown.length) % shown.length;
    list!.querySelectorAll('li').forEach((li, j) => {
      li.classList.toggle('is-active', j === active);
      li.setAttribute('aria-selected', String(j === active));
    });
    input!.setAttribute('aria-activedescendant', `loc-opt-${active}`);
    list!.children[active]?.scrollIntoView({ block: 'nearest' });
  }

  function open() {
    list!.hidden = false;
    input!.setAttribute('aria-expanded', 'true');
    input!.parentElement!.classList.add('is-open');
  }

  function close() {
    list!.hidden = true;
    input!.setAttribute('aria-expanded', 'false');
    input!.removeAttribute('aria-activedescendant');
    input!.parentElement!.classList.remove('is-open');
    active = -1;
  }

  function pick(i: number) {
    input!.value = shown[i].value;
    close();
    syncClear();
    onCommit();
  }

  let timer = 0;
  input.addEventListener('input', () => {
    render();
    syncClear();
    window.clearTimeout(timer);
    timer = window.setTimeout(onCommit, 250); // filter as you type
  });
  input.addEventListener('focus', render);
  input.addEventListener('blur', () => window.setTimeout(close, 0));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!isOpen()) render(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Enter') {
      if (isOpen() && active >= 0) { e.preventDefault(); pick(active); }
      else { close(); } // the form's submit handler applies the filter
    }
    else if (e.key === 'Escape') {
      if (isOpen()) { e.preventDefault(); close(); }
      else if (input.value) { input.value = ''; syncClear(); onCommit(); }
    }
  });

  clear?.addEventListener('click', () => {
    input.value = '';
    syncClear();
    onCommit();
    input.focus();
  });

  syncClear();
}

/** Does a card match the location query? Town, street, or postcode (spaces ignored). */
export function matchesLocation(query: string, haystack: string, postcode: string): boolean {
  const q = norm(query);
  if (!q) return true;
  if (norm(haystack).includes(q)) return true;
  const qc = compact(query);
  return qc.length >= 2 && compact(postcode).startsWith(qc);
}

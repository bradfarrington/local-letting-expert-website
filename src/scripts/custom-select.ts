// Custom dropdowns that look the same in every browser.
//
// Progressive enhancement: the native <select data-custom-select> stays in the
// form (visually hidden) and remains the source of truth, so form submission,
// `change` listeners and no-JS all keep working. This adds a "select-only
// combobox" on top, following the WAI-ARIA Authoring Practices pattern:
// Up/Down/Home/End move, Enter/Space choose, Escape closes, typing jumps.

let uid = 0;

const CHEVRON =
  '<svg class="lle-cselect__chevron" width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';

export function enhanceSelects(root: ParentNode = document): void {
  root.querySelectorAll<HTMLSelectElement>('select[data-custom-select]').forEach(enhance);
}

function enhance(select: HTMLSelectElement): void {
  if (select.dataset.enhanced) return;
  select.dataset.enhanced = '1';
  const id = select.id || `cselect-${++uid}`;
  select.id = id;

  const label = document.querySelector<HTMLLabelElement>(`label[for="${id}"]`);
  if (label && !label.id) label.id = `${id}-label`;

  const wrap = document.createElement('div');
  wrap.className = 'lle-cselect';
  if (select.dataset.customSelect === 'compact') wrap.classList.add('lle-cselect--compact');
  select.parentNode!.insertBefore(wrap, select);
  wrap.appendChild(select);
  select.classList.add('lle-cselect__native');
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');

  const box = document.createElement('div');
  box.className = 'lle-cselect__box';
  box.id = `${id}-box`;
  box.tabIndex = 0;
  box.setAttribute('role', 'combobox');
  box.setAttribute('aria-haspopup', 'listbox');
  box.setAttribute('aria-expanded', 'false');
  box.setAttribute('aria-controls', `${id}-list`);
  if (label) box.setAttribute('aria-labelledby', label.id);
  if (select.required) box.setAttribute('aria-required', 'true');
  box.innerHTML = `<span class="lle-cselect__value"></span>${CHEVRON}`;
  const valueEl = box.querySelector<HTMLElement>('.lle-cselect__value')!;

  const list = document.createElement('ul');
  list.className = 'lle-cselect__list';
  list.id = `${id}-list`;
  list.setAttribute('role', 'listbox');
  if (label) list.setAttribute('aria-labelledby', label.id);
  list.tabIndex = -1;
  list.hidden = true;

  // options (disabled ones, like "Choose one", are placeholders only)
  const opts = Array.from(select.options)
    .map((o, i) => ({ o, i }))
    .filter(({ o }) => !o.disabled);
  const items = opts.map(({ o }, k) => {
    const li = document.createElement('li');
    li.id = `${id}-opt-${k}`;
    li.className = 'lle-cselect__option';
    li.setAttribute('role', 'option');
    li.dataset.value = o.value;
    li.textContent = o.textContent;
    li.addEventListener('mousedown', (e) => e.preventDefault()); // keep focus on the box
    li.addEventListener('click', () => { choose(k); close(); });
    li.addEventListener('mousemove', () => setActive(k, false));
    list.appendChild(li);
    return li;
  });

  wrap.append(box, list);

  let active = -1;
  let typed = '';
  let typedTimer = 0;

  const isOpen = () => box.getAttribute('aria-expanded') === 'true';
  const selectedIndex = () => opts.findIndex(({ o }) => o.value === select.value && o.selected);

  function render() {
    const current = select.options[select.selectedIndex];
    valueEl.textContent = current ? current.textContent : '';
    wrap.classList.toggle('is-placeholder', !!current?.disabled);
    const sel = selectedIndex();
    items.forEach((li, k) => li.setAttribute('aria-selected', String(k === sel)));
  }

  function setActive(k: number, scroll = true) {
    active = Math.max(0, Math.min(items.length - 1, k));
    items.forEach((li, j) => li.classList.toggle('is-active', j === active));
    box.setAttribute('aria-activedescendant', items[active].id);
    if (scroll) items[active].scrollIntoView({ block: 'nearest' });
  }

  function open() {
    if (isOpen()) return;
    // close any other open dropdown
    document.querySelectorAll<HTMLElement>('.lle-cselect.is-open .lle-cselect__box').forEach((b) => b !== box && b.blur());
    list.hidden = false;
    wrap.classList.add('is-open');
    box.setAttribute('aria-expanded', 'true');
    // open upwards if there isn't room below
    const r = box.getBoundingClientRect();
    wrap.classList.toggle('is-opening-up', window.innerHeight - r.bottom < Math.min(list.scrollHeight, 300) + 16 && r.top > window.innerHeight - r.bottom);
    setActive(Math.max(0, selectedIndex()));
  }

  function close() {
    if (!isOpen()) return;
    list.hidden = true;
    wrap.classList.remove('is-open');
    box.setAttribute('aria-expanded', 'false');
    box.removeAttribute('aria-activedescendant');
  }

  function choose(k: number) {
    const { o } = opts[k];
    if (select.value !== o.value || !o.selected) {
      o.selected = true;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
    wrap.classList.remove('is-invalid');
    render();
  }

  function typeAhead(ch: string) {
    window.clearTimeout(typedTimer);
    typed += ch.toLowerCase();
    typedTimer = window.setTimeout(() => (typed = ''), 600);
    const start = isOpen() ? active : selectedIndex();
    const order = [...items.keys()].map((n) => (n + start + (typed.length === 1 ? 1 : 0)) % items.length);
    const hit = order.find((n) => (items[n].textContent ?? '').toLowerCase().startsWith(typed));
    if (hit === undefined) return;
    if (isOpen()) setActive(hit);
    else choose(hit);
  }

  box.addEventListener('click', () => (isOpen() ? close() : open()));
  box.addEventListener('blur', () => close());
  label?.addEventListener('click', (e) => { e.preventDefault(); box.focus(); });

  box.addEventListener('keydown', (e) => {
    const k = e.key;
    if (!isOpen()) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(k)) { e.preventDefault(); open(); return; }
      if (k === 'Home') { e.preventDefault(); choose(0); return; }
      if (k === 'End') { e.preventDefault(); choose(items.length - 1); return; }
    } else {
      if (k === 'ArrowDown') { e.preventDefault(); setActive(active + 1); return; }
      if (k === 'ArrowUp') { e.preventDefault(); setActive(active - 1); return; }
      if (k === 'Home') { e.preventDefault(); setActive(0); return; }
      if (k === 'End') { e.preventDefault(); setActive(items.length - 1); return; }
      if (k === 'PageDown') { e.preventDefault(); setActive(active + 8); return; }
      if (k === 'PageUp') { e.preventDefault(); setActive(active - 8); return; }
      if (k === 'Enter' || k === ' ') { e.preventDefault(); choose(active); close(); return; }
      if (k === 'Escape') { e.preventDefault(); close(); return; }
      if (k === 'Tab') { choose(active); close(); return; }
    }
    if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) typeAhead(k);
  });

  // keep in step when code changes the native select (URL restore, form reset)
  select.addEventListener('change', render);
  select.form?.addEventListener('reset', () => setTimeout(render));

  // required + empty: replace the browser bubble (it would point at the
  // hidden native select) with our own message, and focus the box
  const error = document.createElement('p');
  error.className = 'lle-cselect__error';
  error.id = `${id}-error`;
  error.textContent = 'Please choose an option.';
  error.hidden = true;
  wrap.appendChild(error);
  select.addEventListener('invalid', (e) => {
    e.preventDefault();
    wrap.classList.add('is-invalid');
    error.hidden = false;
    box.setAttribute('aria-invalid', 'true');
    box.setAttribute('aria-describedby', error.id);
    // if this is the first problem in the form, focus it (after the browser
    // has moved focus to the next invalid field it can handle itself)
    if (select.form?.querySelector(':invalid') === select) setTimeout(() => box.focus());
  });
  select.addEventListener('change', () => {
    if (select.value) {
      wrap.classList.remove('is-invalid');
      error.hidden = true;
      box.removeAttribute('aria-invalid');
      box.removeAttribute('aria-describedby');
    }
  });

  render();
}

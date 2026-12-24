// Full-screen menu below 1024px. Without JS the nav is a plain list.

export function initMenu(): void {
  const root = document.documentElement;
  const openBtn = document.querySelector<HTMLButtonElement>('.lle-menu-btn');
  const nav = document.getElementById('site-menu');
  if (!openBtn || !nav) return;
  const closeBtn = nav.querySelector<HTMLButtonElement>('.lle-site-nav__close');

  const isOpen = () => root.classList.contains('is-menu-open');

  function open() {
    root.classList.add('is-menu-open');
    openBtn!.setAttribute('aria-expanded', 'true');
    nav!.setAttribute('role', 'dialog');
    nav!.setAttribute('aria-modal', 'true');
    (nav!.querySelector<HTMLElement>('.lle-site-nav__list a') ?? closeBtn)?.focus();
  }

  function close(returnFocus: boolean) {
    if (!isOpen()) return;
    root.classList.remove('is-menu-open');
    openBtn!.setAttribute('aria-expanded', 'false');
    nav!.removeAttribute('role');
    nav!.removeAttribute('aria-modal');
    if (returnFocus) openBtn!.focus();
  }

  openBtn.addEventListener('click', open);
  closeBtn?.addEventListener('click', () => close(true));
  nav.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a')) close(false);
  });

  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') { close(true); return; }
    if (e.key !== 'Tab') return;
    // keep focus inside the open menu
    const items = nav.querySelectorAll<HTMLElement>('a, button');
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  // growing into the inline-nav layout drops the overlay
  window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => {
    if (e.matches) close(false);
  });
}

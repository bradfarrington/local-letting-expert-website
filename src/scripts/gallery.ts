// In-page photo viewer using <dialog>. Without JS the gallery links
// simply open the full-size image.

export function initGallery(): void {
  const grid = document.querySelector<HTMLElement>('[data-gallery]');
  const dialog = document.querySelector<HTMLDialogElement>('[data-viewer]');
  if (!grid || !dialog || typeof dialog.showModal !== 'function') return;

  const img = dialog.querySelector<HTMLImageElement>('[data-viewer-img]')!;
  const caption = dialog.querySelector<HTMLElement>('[data-viewer-caption]')!;
  const links = Array.from(grid.querySelectorAll<HTMLAnchorElement>('a[data-index]'));
  let current = 0;

  function show(i: number) {
    current = (i + links.length) % links.length;
    const link = links[current];
    const thumb = link.querySelector('img');
    img.src = link.href;
    img.alt = thumb?.alt ?? '';
    caption.textContent = `${current + 1} / ${links.length} · ${thumb?.alt ?? ''}`;
  }

  links.forEach((link, i) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      show(i);
      dialog.showModal();
    });
  });

  dialog.querySelector('[data-viewer-close]')?.addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-viewer-prev]')?.addEventListener('click', () => show(current - 1));
  dialog.querySelector('[data-viewer-next]')?.addEventListener('click', () => show(current + 1));

  // click on the backdrop closes
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });

  // return focus to the photo that opened the viewer
  dialog.addEventListener('close', () => links[current]?.focus());
}

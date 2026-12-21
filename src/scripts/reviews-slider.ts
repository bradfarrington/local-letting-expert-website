// Reviews slider: arrows that move one card at a time (shown only when the
// row overflows), and "Read more" for reviews clamped to a few lines.
export function initReviews(root: HTMLElement) {
  const track = root.querySelector<HTMLElement>('.reviews__track');
  const controls = root.querySelector<HTMLElement>('.reviews__controls');
  if (!track || !controls) return;
  const [prev, next] = controls.querySelectorAll<HTMLButtonElement>('.reviews__btn');

  const step = () => {
    const card = track.querySelector<HTMLElement>('.review');
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return card ? card.offsetWidth + gap : track.clientWidth;
  };
  const update = () => {
    const overflow = track.scrollWidth - track.clientWidth > 2;
    controls.hidden = !overflow;
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
  };
  controls.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.reviews__btn');
    if (btn) track.scrollBy({ left: Number(btn.dataset.dir) * step(), behavior: 'smooth' });
  });
  track.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(track);

  // "Read more" where the text is clamped
  root.querySelectorAll<HTMLElement>('.review').forEach((card) => {
    const text = card.querySelector<HTMLElement>('.review__text');
    const more = card.querySelector<HTMLButtonElement>('.review__more');
    if (!text || !more) return;
    if (text.scrollHeight - text.clientHeight > 2) more.hidden = false;
    more.addEventListener('click', () => {
      const open = card.classList.toggle('is-open');
      more.textContent = open ? 'Show less' : 'Read more';
    });
  });
  update();
}

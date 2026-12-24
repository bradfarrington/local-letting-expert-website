// Sends forms marked [data-enquiry] to /api/enquiry without leaving the page,
// then shows a success message in place of the form, or the errors next to
// the fields. Without JS the form posts normally and lands on /enquiry-sent/.

type Result = { ok: boolean; message?: string; errors?: Record<string, string> };

export function initEnquiryForms(): void {
  document.querySelectorAll<HTMLFormElement>('form[data-enquiry]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      void submit(form);
    });
  });
}

async function submit(form: HTMLFormElement) {
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const status = ensureStatus(form);
  clearErrors(form);

  const label = button?.textContent ?? '';
  if (button) { button.disabled = true; button.textContent = 'Sending…'; }
  status.hidden = true;

  let result: Result;
  try {
    const res = await fetch(form.action, {
      method: 'POST',
      body: new FormData(form),
      headers: { Accept: 'application/json' },
    });
    result = res.headers.get('content-type')?.includes('json')
      ? await res.json()
      : { ok: false, message: 'Our form isn’t available just now.' };
  } catch {
    result = { ok: false, message: 'We couldn’t connect. Please check your connection and try again.' };
  }

  if (button) { button.disabled = false; button.textContent = label; }

  if (result.ok) {
    const done = document.createElement('div');
    done.className = 'lle-form-done';
    done.tabIndex = -1;
    done.setAttribute('role', 'status');
    done.innerHTML = `<p class="lle-form-done__title"></p><p class="lle-form-done__text"></p>`;
    done.querySelector('.lle-form-done__title')!.textContent = form.dataset.successTitle || 'Thank you, message sent';
    done.querySelector('.lle-form-done__text')!.textContent =
      form.dataset.successText || 'We’ve got your message and will be in touch soon, usually the same day.';
    form.replaceWith(done);
    done.focus();
    return;
  }

  // field errors
  let first: HTMLElement | null = null;
  for (const [name, msg] of Object.entries(result.errors ?? {})) {
    const field = form.elements.namedItem(name) as HTMLElement | null;
    if (!(field instanceof HTMLElement)) continue;
    const target = field.closest('.lle-cselect')?.querySelector<HTMLElement>('.lle-cselect__box') ?? field;
    target.setAttribute('aria-invalid', 'true');
    const p = document.createElement('p');
    p.className = 'lle-field-error';
    p.id = `${field.id || name}-err`;
    p.textContent = msg;
    (field.closest('.lle-cselect') ?? field).insertAdjacentElement('afterend', p);
    target.setAttribute('aria-describedby', p.id);
    first ??= target;
  }

  status.textContent = result.message || 'Sorry, something went wrong. Please try again, or give us a call.';
  status.hidden = false;
  (first ?? status).focus();
}

function ensureStatus(form: HTMLFormElement): HTMLElement {
  let el = form.querySelector<HTMLElement>('.lle-form-status');
  if (!el) {
    el = document.createElement('p');
    el.className = 'lle-form-status';
    el.setAttribute('role', 'alert');
    el.tabIndex = -1;
    el.hidden = true;
    form.appendChild(el);
  }
  return el;
}

function clearErrors(form: HTMLFormElement) {
  form.querySelectorAll('.lle-field-error').forEach((el) => el.remove());
  form.querySelectorAll('[aria-invalid="true"]').forEach((el) => {
    el.removeAttribute('aria-invalid');
    el.removeAttribute('aria-describedby');
  });
}

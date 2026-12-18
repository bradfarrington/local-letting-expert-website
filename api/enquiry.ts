// POST /api/enquiry: website enquiries (contact, viewing requests, property alerts).
//
// A Vercel Node.js function that sits alongside the static Astro site.
// It emails each enquiry to Laura and sends the person a short acknowledgement.
//
// Email is sent by whichever is configured in Vercel → Settings → Environment Variables:
//   SMTP (e.g. her Microsoft 365 mailbox):
//     SMTP_HOST=smtp.office365.com  SMTP_PORT=587  SMTP_USER=info@…  SMTP_PASS=…
//   or Resend:
//     RESEND_API_KEY=re_…  ENQUIRY_FROM="Local Letting Expert <enquiries@locallettingexpert.com>"
// Optional:
//   ENQUIRY_TO        where enquiries go (default info@locallettingexpert.com)
//   ENQUIRY_FROM      sender; with SMTP it must be the mailbox itself (default SMTP_USER)
//   ENQUIRY_AUTOREPLY set to "off" to stop the acknowledgement email
//   ENQUIRY_DRY_RUN   set to "1" to log emails instead of sending (local testing only)
//
// Everything lives in this one file on purpose: Vercel turns each file in /api
// into a function, and keeping it self-contained avoids module-resolution surprises.

import nodemailer from 'nodemailer';

const SITE = {
  name: 'Local Letting Expert',
  phone: '07383 867 588',
  url: 'https://locallettingexpert.com',
};

const TYPES: Record<string, string> = {
  valuation: 'Valuation request',
  landlord: 'Landlord enquiry',
  tenant: 'Looking to rent',
  repair: 'Repair report',
  other: 'General enquiry',
  viewing: 'Viewing request',
  'similar-homes': 'Similar homes request',
  alerts: 'Property alerts sign-up',
};

// Contact-form types need a message; viewing-style requests don't.
const NEEDS_MESSAGE = new Set(['valuation', 'landlord', 'tenant', 'repair', 'other']);

const LIMITS = { name: 100, email: 200, phone: 40, property: 200, message: 5000, enquiry: 30 };

const env = (key: string) => (process.env[key] ?? '').trim();

// ---------- best-effort rate limit (per instance; Vercel Firewall can add a hard limit) ----------
const hits = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 5;
}

// ---------- helpers ----------
const oneLine = (s: string) => s.replace(/[\r\n]+/g, ' ').trim();
const isEmail = (s: string) => /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/.test(s);
const isPhone = (s: string) => {
  const digits = s.replace(/\D/g, '');
  return /^[+\d][\d\s()-]*$/.test(s) && digits.length >= 7 && digits.length <= 15;
};
const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

type Fields = { enquiry: string; name: string; email: string; phone: string; property: string; message: string };
type Errors = Partial<Record<keyof Fields, string>>;

function read(form: FormData): Fields & { trap: string } {
  const get = (k: keyof typeof LIMITS) => String(form.get(k) ?? '').trim().slice(0, LIMITS[k]);
  return {
    enquiry: get('enquiry'),
    name: oneLine(get('name')),
    email: oneLine(get('email')),
    phone: oneLine(get('phone')),
    property: oneLine(get('property')),
    message: get('message'),
    trap: String(form.get('company') ?? ''),
  };
}

export function validate(f: Fields): Errors {
  const e: Errors = {};
  if (!TYPES[f.enquiry]) e.enquiry = 'Please choose what your enquiry is about.';
  if (f.enquiry === 'alerts') {
    if (!isEmail(f.email)) e.email = 'Please enter a valid email address.';
    return e;
  }
  if (!f.name) e.name = 'Please enter your name.';
  if (f.email && !isEmail(f.email)) e.email = 'Please enter a valid email address.';
  if (f.phone && !isPhone(f.phone)) e.phone = 'Please enter a valid phone number.';
  if (!f.email && !f.phone) e.phone = 'Please give us a phone number or email address.';
  if (NEEDS_MESSAGE.has(f.enquiry) && !f.message) e.message = 'Please add a message.';
  return e;
}

// ---------- email ----------
type Mail = { to: string; from: string; replyTo?: string; subject: string; text: string; html: string };

async function send(mail: Mail): Promise<void> {
  if (env('ENQUIRY_DRY_RUN') === '1') {
    console.log('[enquiry] DRY RUN\n' + JSON.stringify({ ...mail, html: undefined }, null, 2));
    return;
  }
  if (env('SMTP_HOST')) {
    const port = Number(env('SMTP_PORT') || 587);
    const transport = nodemailer.createTransport({
      host: env('SMTP_HOST'),
      port,
      secure: port === 465, // 587 uses STARTTLS
      requireTLS: port !== 465,
      auth: { user: env('SMTP_USER'), pass: env('SMTP_PASS') },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
    await transport.sendMail(mail);
    return;
  }
  if (env('RESEND_API_KEY')) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: mail.from,
        to: [mail.to],
        reply_to: mail.replyTo,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
      }),
    });
    if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
    return;
  }
  throw new Error('No email transport configured (set SMTP_* or RESEND_API_KEY)');
}

function sender(): string {
  const from = env('ENQUIRY_FROM') || env('SMTP_USER');
  if (!from) throw new Error('Set ENQUIRY_FROM (or SMTP_USER)');
  return from.includes('<') ? from : `${SITE.name} website <${from}>`;
}

export function buildEnquiryEmail(f: Fields): Pick<Mail, 'subject' | 'text' | 'html'> {
  const label = TYPES[f.enquiry];
  const who = f.enquiry === 'alerts' ? f.email : f.name;
  const subject = oneLine(`${label}: ${f.property ? `${f.property} – ` : ''}${who}`).slice(0, 200);
  const rows: [string, string][] = [
    ['Enquiry', label],
    ['Name', f.name],
    ['Email', f.email],
    ['Phone', f.phone],
    ['Property', f.property],
  ].filter(([, v]) => v) as [string, string][];
  const text =
    rows.map(([k, v]) => `${k}: ${v}`).join('\n') +
    (f.message ? `\n\nMessage:\n${f.message}` : '') +
    `\n\n— Sent from the contact form on ${SITE.url}`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#333B48">
<h2 style="color:#0A1322;font-weight:600;margin:0 0 16px">${escapeHtml(label)}</h2>
<table cellpadding="6" style="border-collapse:collapse">${rows
    .map(([k, v]) => `<tr><td style="color:#5A6170;vertical-align:top">${k}</td><td><strong>${escapeHtml(v)}</strong></td></tr>`)
    .join('')}</table>
${f.message ? `<p style="margin:20px 0 6px;color:#5A6170">Message</p><p style="white-space:pre-wrap;margin:0">${escapeHtml(f.message)}</p>` : ''}
<p style="margin-top:28px;font-size:13px;color:#8E95A2">Sent from the website form. Reply to this email to answer ${escapeHtml(f.name || 'them')} directly.</p>
</div>`;
  return { subject, text, html };
}

function buildAutoReply(f: Fields): Pick<Mail, 'subject' | 'text' | 'html'> {
  const alerts = f.enquiry === 'alerts';
  const subject = alerts ? 'You’re signed up for property alerts' : 'Thanks for getting in touch';
  const greeting = f.name ? `Hi ${f.name.split(' ')[0]},` : 'Hello,';
  const body = alerts
    ? 'Thanks for signing up. We’ll let you know when new homes to rent come up, often before they’re advertised.'
    : 'Thanks for your message. We’ve received it and will get back to you as soon as we can, usually the same day.';
  const text = `${greeting}\n\n${body}\n\nIf it’s urgent, call us on ${SITE.phone}.\n\n${SITE.name}\n${SITE.url}`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#333B48;line-height:1.6">
<p>${escapeHtml(greeting)}</p><p>${body}</p><p>If it’s urgent, call us on <strong>${SITE.phone}</strong>.</p>
<p style="margin-top:24px">${SITE.name}<br><a href="${SITE.url}" style="color:#0A1322">${SITE.url.replace('https://', '')}</a></p></div>`;
  return { subject, text, html };
}

// ---------- responses ----------
function page(title: string, body: string, status: number): Response {
  // Minimal fallback page for browsers without JavaScript.
  return new Response(
    `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} | ${SITE.name}</title><style>body{font-family:system-ui,sans-serif;max-width:560px;margin:80px auto;padding:0 20px;color:#333B48;line-height:1.6}h1{color:#0A1322;font-weight:400}a{color:#0A1322}</style></head><body><h1>${title}</h1>${body}</body></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
  );
}

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

// ---------- handler ----------
export async function POST(request: Request): Promise<Response> {
  const wantsJson = (request.headers.get('accept') ?? '').includes('application/json');
  const back = request.headers.get('referer') || '/contact-us/';
  const fail = (status: number, message: string, errors?: Errors) =>
    wantsJson
      ? json({ ok: false, message, errors }, status)
      : page('Sorry, something went wrong', `<p>${escapeHtml(message)}</p><p><a href="${escapeHtml(back)}">Go back</a> or call us on ${SITE.phone}.</p>`, status);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, 'We couldn’t read that form. Please try again.');
  }

  const f = read(form);

  // Spam trap: real people never see or fill the "company" field.
  const success = () =>
    wantsJson ? json({ ok: true }) : Response.redirect(new URL('/enquiry-sent/', request.url), 303);
  if (f.trap) return success();

  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
  if (rateLimited(ip)) return fail(429, 'You’ve sent a few messages in a short time. Please wait a few minutes, or call us.');

  const errors = validate(f);
  if (Object.keys(errors).length) {
    return fail(422, Object.values(errors).join(' '), errors);
  }

  try {
    const from = sender();
    const to = env('ENQUIRY_TO') || 'info@locallettingexpert.com';
    await send({ ...buildEnquiryEmail(f), from, to, replyTo: f.email || undefined });

    if (f.email && env('ENQUIRY_AUTOREPLY') !== 'off') {
      // An acknowledgement failing shouldn't fail the enquiry itself.
      await send({ ...buildAutoReply(f), from, to: f.email, replyTo: to }).catch((err) =>
        console.error('[enquiry] auto-reply failed:', err instanceof Error ? err.message : err),
      );
    }
  } catch (err) {
    console.error('[enquiry] send failed:', err instanceof Error ? err.message : err);
    return fail(502, `Sorry, we couldn’t send your message just now. Please call us on ${SITE.phone}.`);
  }

  return success();
}

export function GET(): Response {
  return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
}

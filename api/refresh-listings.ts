// GET /api/refresh-listings/ (trailing slash: the site redirects without it): rebuilds the site when Laura's Alto listings change,
// and once at the start of each year so the copyright year moves on.
//
// The site is static, so listings only update when it's rebuilt. Each
// production build saves a fingerprint of the listings it used (each
// property's id and last-changed time) to the shared Blob store. This
// function reads the same list from Alto and, if it differs, calls the
// Vercel deploy hook. A build that fails leaves the old fingerprint, so the
// next check tries again.
//
// Called hourly by GitHub Actions (.github/workflows/refresh-listings.yml)
// and daily by Vercel cron (vercel.json) as a fallback.
//
// Environment (Vercel → Settings → Environment Variables):
//   ALTO_DATAFEED_ID, ALTO_USERNAME, ALTO_PASSWORD   the Alto feed
//   BLOB_READ_WRITE_TOKEN                            shared token + fingerprint store
//   DEPLOY_HOOK_URL                                  Settings → Git → Deploy Hooks (branch main)
//   CRON_SECRET                                      callers send "Authorization: Bearer <it>"
//
// Self-contained on purpose, like api/enquiry.ts. The token handling mirrors
// src/lib/alto.ts: Alto issues one token an hour and refuses the username and
// password while it's active, so the token is shared through the Blob store.

import { get, put } from '@vercel/blob';

const TOKEN_BLOB = 'alto/token.json';
const FINGERPRINT_BLOB = 'alto/fingerprint.json';
const TOKEN_TTL_MS = 3 * 60 * 60 * 1000; // try a saved token until Alto rejects it (see src/lib/alto.ts)

const env = (k: string) => process.env[k]?.trim() || '';
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');

async function readBlob<T>(pathname: string, token: string): Promise<T | null> {
  try {
    const res = await get(pathname, { access: 'private', token, useCache: false });
    return res?.statusCode === 200 ? (JSON.parse(await new Response(res.stream).text()) as T) : null;
  } catch {
    return null;
  }
}

async function writeBlob(pathname: string, body: unknown, token: string) {
  await put(pathname, JSON.stringify(body), {
    access: 'private',
    token,
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json',
    cacheControlMaxAge: 60,
  });
}

interface SavedToken { feed: string; token: string; at: number }

/** GETs from the Alto feed, sharing the hourly token with the builds. */
function altoClient(feed: string, username: string, password: string, blobToken: string) {
  let token: string | null | undefined; // undefined: not loaded yet

  const loadShared = async () => {
    const t = await readBlob<SavedToken>(TOKEN_BLOB, blobToken);
    return t && t.feed === feed && t.token && Date.now() - t.at < TOKEN_TTL_MS ? t.token : null;
  };

  return async function altoGet(url: string): Promise<string> {
    if (token === undefined) token = await loadShared();
    let rechecked = false;
    for (let attempt = 0; attempt < 3; attempt++) {
      const using = token;
      const res = await fetch(url.replace(/^http:/, 'https:'), {
        headers: { Authorization: `Basic ${using ? b64(using) : b64(`${username}:${password}`)}` },
      });
      const issued = res.headers.get('token')?.trim();
      if (issued) {
        token = issued;
        await writeBlob(TOKEN_BLOB, { feed, token: issued, at: Date.now() }, blobToken);
      }
      if (res.status === 401 && using && !issued) {
        token = null; // expired: ask with the username and password
        continue;
      }
      if (res.status === 401 && !using && !rechecked) {
        rechecked = true; // a build may have just been issued the token
        token = await loadShared();
        if (token) continue;
      }
      if (!res.ok) throw new Error(`Alto feed: ${res.status} ${res.statusText} for ${url}`);
      return res.text();
    }
    throw new Error(`Alto feed: still unauthorised (${url})`);
  };
}

/** prop_id@lastchanged for every listing in the feed, sorted: the same as the builds save. */
async function currentFingerprint(altoGet: (url: string) => Promise<string>, feed: string) {
  const branches = await altoGet(`https://webservices.vebra.com/export/${feed}/v13/branch`);
  const branchUrls = [...branches.matchAll(/<url>([^<]+)<\/url>/g)].map((m) => m[1].trim().replace(/\/$/, ''));
  const versions: string[] = [];
  for (const b of branchUrls) {
    const list = await altoGet(`${b}/property`); // '' (204) for a branch with no properties
    for (const p of list.matchAll(/<property>([\s\S]*?)<\/property>/g)) {
      const id = p[1].match(/<prop_id>([^<]*)<\/prop_id>/)?.[1]?.trim();
      const changed = p[1].match(/<lastchanged>([^<]*)<\/lastchanged>/)?.[1]?.trim() ?? '';
      if (id) versions.push(`${id}@${changed}`);
    }
  }
  return { fingerprint: versions.sort().join(','), count: versions.length };
}

export async function GET(request: Request): Promise<Response> {
  const secret = env('CRON_SECRET');
  if (!secret) return json({ error: 'CRON_SECRET is not set' }, 500);
  if (request.headers.get('authorization') !== `Bearer ${secret}`) return json({ error: 'Unauthorised' }, 401);

  const missing = ['ALTO_DATAFEED_ID', 'ALTO_USERNAME', 'ALTO_PASSWORD', 'BLOB_READ_WRITE_TOKEN', 'DEPLOY_HOOK_URL'].filter((k) => !env(k));
  if (missing.length) return json({ error: `Not set: ${missing.join(', ')}` }, 500);

  const feed = env('ALTO_DATAFEED_ID');
  const blobToken = env('BLOB_READ_WRITE_TOKEN');
  try {
    const altoGet = altoClient(feed, env('ALTO_USERNAME'), process.env.ALTO_PASSWORD!, blobToken);
    const now = await currentFingerprint(altoGet, feed);
    const built = await readBlob<{ fingerprint: string; at: number }>(FINGERPRINT_BLOB, blobToken);
    // The copyright year (footer and page source) is set at build time, so
    // the first check of a new year rebuilds even if no listing changed.
    const newYear = !!built && new Date(built.at).getUTCFullYear() !== new Date().getUTCFullYear();
    if (built?.fingerprint === now.fingerprint && !newYear) return json({ changed: false, listings: now.count });

    const hook = await fetch(env('DEPLOY_HOOK_URL'), { method: 'POST' });
    if (!hook.ok) return json({ error: `Deploy hook: ${hook.status} ${hook.statusText}` }, 502);
    const reason = built?.fingerprint === now.fingerprint ? 'new year (copyright date)' : `Alto listings changed (${now.count} in the feed)`;
    console.log(`[refresh-listings] ${reason}: rebuild started.`);
    return json({ changed: true, newYear, listings: now.count, rebuilding: true });
  } catch (err) {
    console.error('[refresh-listings]', err);
    return json({ error: (err as Error).message }, 502);
  }
}

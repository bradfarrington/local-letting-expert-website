// Alto (Vebra) Client Feed Export API, v13.
//
// Runs at build time only. Reads Laura's listings from Alto and maps them to
// the site's Listing shape. Guide and schemas:
//   https://webservices.vebra.com/export/xsd/v13/Client_Feed_API_v13_UserGuide.pdf
//   https://webservices.vebra.com/export/xsd/v13/propertyexport.xsd
//
// Credentials (from Alto) live in environment variables, never in the repo:
//   ALTO_DATAFEED_ID, ALTO_USERNAME, ALTO_PASSWORD
//
// Auth: the first request sends Basic base64(username:password); the response
// carries a `Token` header that is valid for an hour and must be used until it
// expires (Basic base64(token)). While a token is active, Alto refuses the
// username and password (401) and issues no new one. So every build, local or
// on Vercel, must share the one token: it's kept in a private Vercel Blob
// (BLOB_READ_WRITE_TOKEN) and on disk (node_modules/.cache, kept by Vercel's
// build cache), and the newest valid copy wins.

import { XMLParser } from 'fast-xml-parser';
import { get as blobGet, put as blobPut } from '@vercel/blob';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { Listing, PropertyType } from './listings';

const API_VERSION = 13;
const TOKEN_FILE = 'node_modules/.cache/alto/token.json';
const TOKEN_BLOB = 'alto/token.json';
/** What the last production build saw (prop_id@lastchanged, sorted). api/refresh-listings.ts compares against it. */
export const FINGERPRINT_BLOB = 'alto/fingerprint.json';
// Alto tokens last about an hour, but Alto refuses a new sign-in until the old
// one has really expired, so a saved token is always tried first and only a
// 401 retires it. This limit just skips tokens that are clearly stale.
const TOKEN_TTL_MS = 3 * 60 * 60 * 1000;

export interface AltoCredentials {
  datafeedId: string;
  username: string;
  password: string;
  /** Vercel Blob read-write token for the shared token store, if set. */
  blobToken?: string;
}

export function altoCredentials(): AltoCredentials | null {
  const env = { ...process.env, ...import.meta.env } as Record<string, string | undefined>;
  const datafeedId = env.ALTO_DATAFEED_ID?.trim();
  const username = env.ALTO_USERNAME?.trim();
  const password = env.ALTO_PASSWORD;
  if (!datafeedId || !username || !password) return null;
  return { datafeedId, username, password, blobToken: env.BLOB_READ_WRITE_TOKEN?.trim() || undefined };
}

// ---------- token store ----------

interface SavedToken {
  feed: string;
  token: string;
  /** when Alto issued it (ms) */
  at: number;
}

/** Where builds keep the current Alto token: a shared Vercel Blob, plus a disk copy. */
class TokenStore {
  constructor(private feed: string, private blobToken?: string) {}

  private valid = (t: Partial<SavedToken> | null): t is SavedToken =>
    !!t && t.feed === this.feed && typeof t.token === 'string' && !!t.token && Date.now() - (t.at ?? 0) < TOKEN_TTL_MS;

  private async readDisk(): Promise<SavedToken | null> {
    try {
      return JSON.parse(await readFile(TOKEN_FILE, 'utf8'));
    } catch {
      return null;
    }
  }

  private async readBlob(): Promise<SavedToken | null> {
    if (!this.blobToken) return null;
    try {
      const res = await blobGet(TOKEN_BLOB, { access: 'private', token: this.blobToken, useCache: false });
      return res?.statusCode === 200 ? JSON.parse(await new Response(res.stream).text()) : null;
    } catch (err) {
      console.warn('[alto] Could not read the shared token store:', (err as Error).message);
      return null;
    }
  }

  private async writeBlob(t: SavedToken | Record<string, never>) {
    if (!this.blobToken) return;
    try {
      await blobPut(TOKEN_BLOB, JSON.stringify(t), {
        access: 'private',
        token: this.blobToken,
        allowOverwrite: true,
        addRandomSuffix: false,
        contentType: 'application/json',
        cacheControlMaxAge: 60,
      });
    } catch (err) {
      console.warn('[alto] Could not write the shared token store:', (err as Error).message);
    }
  }

  private async writeDisk(t: SavedToken | Record<string, never>) {
    await mkdir(dirname(TOKEN_FILE), { recursive: true });
    await writeFile(TOKEN_FILE, JSON.stringify(t));
  }

  /** The newest token still in date, from either copy; the other copy is brought up to date. */
  async load(): Promise<string | null> {
    const [blob, disk] = await Promise.all([this.readBlob(), this.readDisk()]);
    const best = [blob, disk].filter(this.valid).sort((a, b) => b.at - a.at)[0];
    if (!best) return null;
    if (!this.valid(blob) || blob.at < best.at) await this.writeBlob(best);
    if (!this.valid(disk) || disk.at < best.at) await this.writeDisk(best).catch(() => {});
    return best.token;
  }

  async save(token: string) {
    const t = { feed: this.feed, token, at: Date.now() };
    await Promise.all([this.writeBlob(t), this.writeDisk(t).catch(() => {})]);
  }

  /** Forget a token Alto has rejected (only if it's still the stored one). */
  async clear(token: string) {
    const [blob, disk] = await Promise.all([this.readBlob(), this.readDisk()]);
    if (blob?.token === token) await this.writeBlob({});
    if (disk?.token === token) await this.writeDisk({}).catch(() => {});
  }
}

/** Records which listing versions the live site was built from (production builds only). */
async function saveFingerprint(creds: AltoCredentials, versions: string[]) {
  if (!creds.blobToken) return;
  try {
    await blobPut(FINGERPRINT_BLOB, JSON.stringify({ fingerprint: [...versions].sort().join(','), at: Date.now() }), {
      access: 'private',
      token: creds.blobToken,
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: 'application/json',
      cacheControlMaxAge: 60,
    });
  } catch (err) {
    console.warn('[alto] Could not save the listings fingerprint:', (err as Error).message);
  }
}

// ---------- HTTP ----------

const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');

class AltoClient {
  private token: string | null = null;
  private loaded = false;
  private store: TokenStore;

  constructor(private creds: AltoCredentials) {
    this.store = new TokenStore(creds.datafeedId, creds.blobToken);
  }

  get base() {
    return `https://webservices.vebra.com/export/${this.creds.datafeedId}/v${API_VERSION}`;
  }

  /** GET a feed URL. Returns the XML text, or null for 204 No Content. */
  async get(url: string): Promise<string | null> {
    if (!this.loaded) {
      this.token = await this.store.load();
      this.loaded = true;
    }

    let recheckedStore = false;
    for (let attempt = 0; attempt < 3; attempt++) {
      const token = this.token;
      const auth = token !== null ? b64(token) : b64(`${this.creds.username}:${this.creds.password}`);
      const res = await fetch(url, { headers: { Authorization: `Basic ${auth}` } });

      const newToken = res.headers.get('token')?.trim();
      if (newToken) {
        this.token = newToken;
        await this.store.save(newToken);
      }

      if (res.status === 401 && token !== null && !newToken) {
        // token expired: forget it and ask for a new one with the username and password
        await this.store.clear(token);
        if (this.token === token) this.token = null;
        continue;
      }
      if (res.status === 401 && token === null && !recheckedStore) {
        // another build may have just been issued the token: use it if so
        recheckedStore = true;
        const shared = await this.store.load();
        if (shared) {
          this.token = shared;
          continue;
        }
      }
      if (res.status === 204) return null;
      if (!res.ok) {
        const hint =
          // Alto refuses the username and password while a token it issued in
          // the last hour is still active, and sends no new one until it expires.
          res.status === 401
            ? '. Either ALTO_USERNAME / ALTO_PASSWORD are wrong, or a token issued in the last hour is active' +
              ' but missing from the shared token store (is BLOB_READ_WRITE_TOKEN set?). Alto issues no new' +
              ' token until it expires, so wait up to an hour and redeploy. The live site keeps the last good build meanwhile.'
          : res.status === 403 || res.status === 404 ? ' (check ALTO_DATAFEED_ID)'
          : '';
        throw new Error(`Alto feed: ${res.status} ${res.statusText} for ${url}${hint}`);
      }
      return res.text();
    }
    throw new Error(`Alto feed: still unauthorised after renewing the token (${url})`);
  }
}

// ---------- XML ----------

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@',
  textNodeName: '#text',
  htmlEntities: true, // the feed escapes £, € and ² as &#163; etc.
  parseTagValue: false, // keep everything as strings; we convert explicitly
  trimValues: true,
  isArray: (name, _path, _leaf, isAttribute) => !isAttribute && ['branch', 'property', 'paragraph', 'bullet', 'file', 'type', 'userfeature'].includes(name),
});

type Node = Record<string, any>;

/** Text content of an element that may carry attributes or be nil. */
const text = (v: unknown): string => {
  if (v == null) return '';
  if (typeof v === 'object') return text((v as Node)['#text']);
  return String(v).trim();
};
const num = (v: unknown): number => {
  const n = Number(text(v).replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
};
const bool = (v: unknown) => text(v).toLowerCase() === 'true';

// ---------- mapping ----------

/** Lettings web_status codes (old 0–4 and new 100–104). Anything else is not shown. */
const STATUS: Record<number, { status: Listing['status']; label?: string }> = {
  0: { status: 'to-let' },
  100: { status: 'to-let' },
  2: { status: 'let-agreed', label: 'Under offer' },
  102: { status: 'let-agreed', label: 'Under offer' },
  3: { status: 'let-agreed', label: 'Reserved' },
  103: { status: 'let-agreed', label: 'Reserved' },
  4: { status: 'let-agreed', label: 'Let agreed' },
  104: { status: 'let-agreed', label: 'Let agreed' },
};

/** database attribute: 2 = UK residential lettings, 41 = UK short-term lettings */
const LETTINGS_DATABASES = new Set([2, 41]);

const FURNISHED: Record<number, Listing['furnishing']> = {
  0: 'furnished',
  1: 'part furnished',
  2: 'unfurnished',
};

function propertyType(types: string[], blurb: string): PropertyType {
  const t = types.join(' ').toLowerCase();
  const shared = /\broom\b|house ?share|shared house|hmo|multiple occupancy|flat ?share/.test(t);
  // a self-contained bedsit in an HMO is often typed as the HMO: the text says which
  if (/bed ?sit|studio/.test(t) || (shared && /\bbed ?sits?\b|\bstudio\b/i.test(blurb))) return 'bedsit';
  if (shared) return 'room';
  if (/flat|apartment|maisonette|penthouse|duplex/.test(t)) return 'flat';
  return 'house';
}

/** "Burton-On-Trent" → "Burton-on-Trent", "Stratford-Upon-Avon" → "Stratford-upon-Avon". */
const tidyTown = (t: string) => t.replace(/-(On|Upon|Under|Le|In|By|De|En)-/g, (m) => m.toLowerCase());

/** Bullets that only repeat what the page already shows (beds and baths, council tax band). */
const repeatsSpecs = (b: string) =>
  /^\d+ (double |single )?bed(room)?s?[,&\s]+(and )?\d+ bath(room)?s?$/i.test(b) || /^council tax band [a-h]$/i.test(b);

/** Lines that start with a bullet mark (Alto sometimes turns • into ?). */
const BULLET_LINE = /^\s*[?•·*\-–]\s+/;

/**
 * Photo file names Laura gives in Alto ("Bedroom 1.2.png") as a short caption
 * ("Bedroom 1"); camera and phone names ("IMG_1234", "WhatsApp Image …") give "".
 */
export function photoCaption(name: string): string {
  const c = name
    .replace(/\.(jpe?g|png|webp|heic|gif)$/i, '')
    .replace(/(\s\d+)\.\d+$/, '$1') // "Bedroom 1.2" → "Bedroom 1" (a second shot of it)
    .replace(/[_]+/g, ' ')
    .trim();
  if (/^(photo|image|picture|img|dsc|pxl|whatsapp|screenshot|mvimg)\b|^(photo|image|picture|img)?[\s-]*\d*$/i.test(c)) return '';
  return c;
}

/** How well a photo, by its caption, works as the cover (higher is better). */
function coverScore(caption: string): number {
  const c = caption.toLowerCase();
  if (/exterior|front|outside|building|view|street|aerial/.test(c)) return 4;
  if (/living|lounge|reception|sitting|dining|open plan/.test(c)) return 3;
  if (/kitchen/.test(c)) return 2;
  if (/bath|wc|toilet|en-?suite|shower|cloak|utility|hall|landing|floor ?plan/.test(c)) return 0;
  return 1;
}

/** Alto keeps photos in upload (often file name) order; put the best captioned one first. */
function withBestCover(photos: AltoFile[]): AltoFile[] {
  const scored = photos.map((f, i) => ({ f, i, score: coverScore(photoCaption(f.caption)) }));
  if (!scored.length || scored.every((s) => !photoCaption(s.f.caption))) return photos; // no names to go on
  const best = scored.reduce((a, b) => (b.score > a.score ? b : a));
  if (best.score <= scored[0].score) return photos;
  return [best.f, ...photos.filter((_, i) => i !== best.i)];
}

/** EPC band from the energy efficiency rating (SAP points). */
function epcBand(rating: number): string | undefined {
  if (rating <= 0) return undefined;
  if (rating >= 92) return 'A';
  if (rating >= 81) return 'B';
  if (rating >= 69) return 'C';
  if (rating >= 55) return 'D';
  if (rating >= 39) return 'E';
  if (rating >= 21) return 'F';
  return 'G';
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const isoDate = (v: unknown) => {
  const s = text(v);
  return /^\d{4}-\d{2}-\d{2}/.test(s) && !s.startsWith('0001') ? s.slice(0, 10) : undefined;
};

/** Split the free-text description into paragraphs. */
function paragraphs(raw: string): string[] {
  return raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .split(/\r?\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

/** First sentence of a paragraph, if it's a sensible length for a heading. */
function firstSentence(p: string): string | null {
  const m = p.match(/^(.{20,180}?[.!?])(\s|$)/);
  return m ? m[1] : null;
}

const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/** A short factual line for listing cards, e.g. "Furnished two-bedroom flat". */
function summaryLine(type: PropertyType, beds: number, furnishing: Listing['furnishing']): string {
  const f = furnishing ? furnishing[0].toUpperCase() + furnishing.slice(1) + ' ' : '';
  if (type === 'room') return `${f}room in a shared house`;
  if (type === 'bedsit') return `${f}bedsit`;
  const kind = type === 'flat' ? 'flat' : 'house';
  const n = NUMBER_WORDS[beds] ?? String(beds);
  return beds > 0 ? `${f}${n}-bedroom ${kind}`.replace(/^./, (c) => c.toUpperCase()) : `${f}${kind}`;
}

export interface AltoFile {
  url: string;
  caption: string;
}

/** A mapped listing plus the raw photo URLs (turned into optimised images by listings.ts). */
export interface AltoListing extends Omit<Listing, 'photos'> {
  altoId: number;
  photoFiles: AltoFile[];
  floorplanFiles: AltoFile[];
}

function mapProperty(p: Node): AltoListing | null {
  const database = num(p['@database']);
  if (!LETTINGS_DATABASES.has(database) && !(p.commercial && text(p.commercial.transaction) === 'rental')) return null;

  const st = STATUS[num(p.web_status)];
  if (!st) return null; // let, not marketed, or a sales status

  const a = p.address ?? {};
  const street = text(a.street) || text(a.display).split(',')[0] || 'Property';
  const town = tidyTown(text(a.town) || text(a.locality));
  const postcode = text(a.postcode).toUpperCase();

  // price: pw / pcm / pppw / pq / pa
  const rent = String(p.price?.['@rent'] ?? 'pcm').toLowerCase();
  let price = num(p.price);
  let priceQualifier: Listing['priceQualifier'] = rent === 'pcm' ? 'pcm' : 'pw';
  if (rent === 'pa') { price = Math.round(price / 12); priceQualifier = 'pcm'; }
  if (rent === 'pq') { price = Math.round(price / 3); priceQualifier = 'pcm'; }

  // room-by-room paragraphs (type 0 = standard; 1 = EPC, 2 = disclaimer). Lines
  // that start with a bullet mark are really key features, so they move there,
  // and other text in a paragraph with no measurements joins the description.
  const bulletFeatures: string[] = [];
  const extraText: string[] = [];
  const rooms = (p.paragraphs?.paragraph ?? [])
    .filter((r: Node) => !r['@type'] || r['@type'] === '0')
    .map((r: Node) => {
      const lines = text(r.text).split(/<br\s*\/?>|\r?\n/i).map((l) => l.replace(/<[^>]+>/g, '').trim()).filter(Boolean);
      const bullets = lines.filter((l) => BULLET_LINE.test(l)).map((l) => l.replace(BULLET_LINE, '').trim());
      const rest = lines.filter((l) => !BULLET_LINE.test(l));
      const size = text(r.dimensions?.mixed) || text(r.dimensions?.imperial) || text(r.dimensions?.metric) || undefined;
      bulletFeatures.push(...bullets);
      if (bullets.length && !size) {
        extraText.push(...rest);
        return null;
      }
      return { name: text(r.name), size, text: rest.join(' ') || undefined };
    })
    .filter((r: { name: string } | null): r is { name: string; size?: string; text?: string } => !!r?.name);

  const features = [...new Set([...(p.bullets?.bullet ?? []).map(text), ...bulletFeatures])].filter(
    (f) => f && !repeatsSpecs(f),
  );
  const blurb = [...features, text(p.description), ...extraText].join(' ');

  const types = (p.type ?? []).map(text).filter(Boolean);
  const type = propertyType(types, blurb);
  const beds = num(p.bedrooms);
  const bathCount = num(p.bathrooms);
  // 0 bathrooms, or the text says it's shared: shared for a room or bedsit; otherwise not filled in
  const sharedBath = (type === 'room' || type === 'bedsit') && (bathCount === 0 || /shared bath(room)?/i.test(blurb));
  const baths = sharedBath ? null : bathCount > 0 ? bathCount : undefined;
  // floor area, for whole homes only (a room's figure is usually the whole house)
  const areas: Node[] = [].concat(p.area ?? []);
  const sqftArea = areas.find((ar) => String(ar['@unit']).toLowerCase() === 'sqft');
  const sqmArea = areas.find((ar) => String(ar['@unit']).toLowerCase() === 'sqm');
  const sqft =
    type === 'room' || type === 'bedsit'
      ? 0
      : num(sqftArea?.max) || num(sqftArea?.min) || Math.round((num(sqmArea?.max) || num(sqmArea?.min)) * 10.764);
  const furnishing = FURNISHED[num(p.furnished)];

  // description: the first sentence becomes the page heading
  const desc = [...paragraphs(text(p.description)), ...extraText];
  const lead = desc.length ? firstSentence(desc[0]) : null;
  const headline = lead ?? `${summaryLine(type, beds, furnishing)} to rent on ${street}, ${town}.`;
  if (lead) {
    desc[0] = desc[0].slice(lead.length).trim();
    if (!desc[0]) desc.shift();
  }

  const files: Node[] = (p.files?.file ?? []).filter((f: Node) => text(f.url));
  const filesOfType = (t: number) =>
    files
      .filter((f) => num(f['@type']) === t)
      .map((f) => ({ url: text(f.url).replace(/^http:/, 'https:'), caption: text(f.name) }));
  const documents = [
    ...filesOfType(11).map((f) => ({ label: 'Virtual tour', url: f.url })),
    ...filesOfType(7).map((f) => ({ label: 'Brochure (PDF)', url: f.url })),
    ...filesOfType(9).map((f) => ({ label: 'Energy performance certificate', url: f.url })),
  ];

  // one extra for cards: from Alto's fields, or else the features and description
  const says = (re: RegExp) => re.test(blurb);
  const billsIncluded = says(/bills (are )?included|all bills|inclusive of (all )?bills/i);
  const parking = (p.parking != null && bool(p.parking)) || says(/\bparking (space|available|included)|allocated parking|off[- ]road parking|driveway|garage\b|parking spaces?/i);
  const garden = (p.garden != null && bool(p.garden)) || says(/\b(rear|front|private|enclosed|south[- ]facing)? ?garden\b/i);
  const balcony = says(/\bbalcony\b/i);
  const extra = billsIncluded ? 'bills included' : parking ? 'parking' : garden ? 'garden' : balcony ? 'balcony' : undefined;

  const ctBand = text(p.council_tax?.band);
  const lat = num(p.latitude);
  const lng = num(p.longitude);

  return {
    altoId: num(p['@id']),
    slug: slugify([street, town, postcode].filter(Boolean).join(' ')),
    street,
    town,
    postcode,
    title: [street, town].filter(Boolean).join(', '),
    summary: summaryLine(type, beds, furnishing),
    headline,
    description: desc,
    features,
    rooms: rooms.length ? rooms : undefined,
    documents: documents.length ? documents : undefined,
    feesNote: text(p.lettingsfee) || text(p.rentalfees) || undefined,
    type,
    price,
    priceQualifier,
    deposit: num(p.let_bond) || undefined,
    beds,
    baths,
    receptions: num(p.receptions) || undefined,
    sqft: sqft || undefined,
    epc: epcBand(num(p.hip?.energy_performance?.energy_efficiency?.current)),
    councilTax: ctBand && ctBand !== 'TBC' ? ctBand : undefined,
    furnishing,
    availableFrom: isoDate(p.available),
    extra,
    status: st.status,
    statusLabel: st.label,
    listedAt: isoDate(p.uploaded) ?? isoDate(p.instructed) ?? new Date().toISOString().slice(0, 10),
    lat: lat || undefined,
    lng: lng || undefined,
    photoFiles: withBestCover(filesOfType(0)),
    floorplanFiles: filesOfType(2),
  };
}

// ---------- fetching ----------

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

/** Every current lettings listing in the feed, across all branches. */
export async function fetchAltoListings(creds: AltoCredentials): Promise<AltoListing[]> {
  const client = new AltoClient(creds);

  // The first call gets (or reuses) the token; run it alone before going parallel.
  const branchXml = await client.get(`${client.base}/branch`);
  const branches: Node[] = branchXml ? parser.parse(branchXml).branches?.branch ?? [] : [];

  const propertyUrls: string[] = [];
  const seenVersions: string[] = [];
  for (const b of branches) {
    // Branch URLs end in the client ID (e.g. /branch/45425), not <branchid>.
    const branchUrl = text(b.url).replace(/^http:/, 'https:').replace(/\/$/, '');
    if (!branchUrl) continue;
    const xml = await client.get(`${branchUrl}/property`);
    const list: Node[] = xml ? parser.parse(xml).properties?.property ?? [] : [];
    propertyUrls.push(...list.map((p) => text(p.url) || `${branchUrl}/property/${text(p.prop_id)}`));
    seenVersions.push(...list.map((p) => `${text(p.prop_id)}@${text(p.lastchanged)}`));
  }
  if (process.env.VERCEL_ENV === 'production') await saveFingerprint(creds, seenVersions);

  const mapped = await mapLimit(propertyUrls, 4, async (url) => {
    const xml = await client.get(url.replace(/^http:/, 'https:'));
    return xml ? mapProperty(parser.parse(xml).property?.[0] ?? {}) : null;
  });
  const listings = mapped.filter((l): l is AltoListing => l !== null);

  // Slugs are street-town-postcode like the old site; add the Alto id where two clash.
  const seen = new Map<string, number>();
  for (const l of listings) seen.set(l.slug, (seen.get(l.slug) ?? 0) + 1);
  for (const l of listings) if (seen.get(l.slug)! > 1) l.slug = `${l.slug}-${l.altoId}`;

  return listings;
}

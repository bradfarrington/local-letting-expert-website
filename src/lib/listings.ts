// The one place the site gets its property listings from.
//
// With the Alto credentials set (ALTO_DATAFEED_ID, ALTO_USERNAME,
// ALTO_PASSWORD), listings come from Laura's Alto feed at build time and the
// photos are downloaded and resized into the build. Without them (local work),
// it falls back to the dummy listings.

import { getImage, inferRemoteSize } from 'astro:assets';
import { dummyListings } from '../data/dummy-listings';
import { altoCredentials, fetchAltoListings, photoCaption, type AltoFile } from './alto';

export interface Photo {
  /** local photos: path without the size suffix, e.g. /assets/img/listings/<slug>/1 */
  base?: string;
  /** feed photos: optimised image URLs at each size */
  urls?: { 640: string; 1280: string };
  /** original pixel size (the largest file is min(1280, width) wide) */
  width: number;
  height: number;
  alt: string;
}

export interface Room {
  name: string;
  /** e.g. "3.20m x 2.90m (10'6\" x 9'6\")" */
  size?: string;
  text?: string;
}

export type PropertyType = 'room' | 'bedsit' | 'flat' | 'house';

export interface Listing {
  /** URL slug, matching the live site's /properties/<slug>/ */
  slug: string;
  street: string;
  town: string;
  postcode: string;
  /** Short title used on cards, e.g. "Church Street, Tamworth" */
  title: string;
  /** One line for cards */
  summary: string;
  /** Opening sentence on the property page */
  headline: string;
  description: string[];
  features: string[];
  /** room-by-room details, if Alto has them */
  rooms?: Room[];
  /** links such as a virtual tour, brochure or EPC */
  documents?: { label: string; url: string }[];
  floorplans?: Photo[];
  /** fees or other material information text from Alto */
  feesNote?: string;
  type: PropertyType;
  price: number;
  priceQualifier: 'pw' | 'pcm';
  deposit?: number;
  beds: number;
  /** null for a shared bathroom, undefined if not known */
  baths?: number | null;
  receptions?: number;
  sqft?: number;
  epc?: string;
  councilTax?: string;
  furnishing?: 'furnished' | 'part furnished' | 'unfurnished';
  /** ISO date, or undefined for "available now" */
  availableFrom?: string;
  /** One extra spec for cards, e.g. "parking" */
  extra?: string;
  status: 'to-let' | 'let-agreed';
  /** label for a listing that isn't available, e.g. "Under offer" (default "Let agreed") */
  statusLabel?: string;
  /** ISO date the listing went live (for "newest" sorting) */
  listedAt: string;
  lat?: number;
  lng?: number;
  photos: Photo[];
}

// Every page calls getListings(); fetch the feed once per build (and at most
// every 10 minutes in the dev server).
let cache: { at: number; listings: Promise<Listing[]> } | null = null;
const CACHE_MS = 10 * 60 * 1000;

export function getListings(): Promise<Listing[]> {
  if (!cache || (import.meta.env.DEV && Date.now() - cache.at > CACHE_MS)) {
    const listings = loadListings().then((all) => all.sort((a, b) => b.listedAt.localeCompare(a.listedAt)));
    listings.catch(() => (cache = null)); // don't cache a failure
    cache = { at: Date.now(), listings };
  }
  return cache.listings;
}

async function loadListings(): Promise<Listing[]> {
  const creds = altoCredentials();
  if (!creds) {
    // Until the Alto details are set in Vercel, every build (production
    // included) uses the dummy listings. Set them before go-live (NOTES.md).
    console.warn('[listings] No Alto credentials, so using the DUMMY listings.');
    return [...dummyListings];
  }
  // If the feed fails the build fails too, and Vercel keeps the last good version live.
  const feed = await fetchAltoListings(creds);
  const listings = await Promise.all(
    feed.map(async ({ photoFiles, floorplanFiles, altoId: _id, ...l }) => {
      // no "photo N" here: the gallery and viewer already number them
      const photos = await toPhotos(photoFiles, () => l.title);
      const floorplans = await toPhotos(floorplanFiles, (i) => `Floorplan of ${l.title}${floorplanFiles.length > 1 ? ` (${i + 1})` : ''}`);
      return { ...l, photos, floorplans: floorplans.length ? floorplans : undefined };
    }),
  );
  // Cards and pages need a cover photo, so a listing added in Alto before its
  // photos is left off the site until they're uploaded.
  return listings.filter((l) => {
    if (l.photos.length) return true;
    console.warn(`[listings] Leaving out ${l.title}: no photos in Alto yet.`);
    return false;
  });
}


async function toPhotos(files: AltoFile[], fallbackAlt: (i: number) => string): Promise<Photo[]> {
  const photos = await Promise.all(
    files.map(async (f, i): Promise<Photo | null> => {
      try {
        const size = await inferRemoteSize(f.url);
        const ratio = size.height / size.width;
        const at = async (w: number) => {
          const width = Math.min(w, size.width);
          return (await getImage({ src: f.url, width, height: Math.round(width * ratio), format: 'webp', quality: 78 })).src;
        };
        const width = Math.min(1280, size.width);
        return {
          urls: { 640: await at(640), 1280: await at(1280) },
          width,
          height: Math.round(width * ratio),
          alt: photoCaption(f.caption) ? `${photoCaption(f.caption)}, ${fallbackAlt(i).split(',')[0]}` : fallbackAlt(i),
        };
      } catch (err) {
        console.warn(`[listings] Skipping a photo that couldn't be read: ${f.url}`, err);
        return null;
      }
    }),
  );
  return photos.filter((p): p is Photo => p !== null);
}

export async function getLatestListings(limit = 6): Promise<Listing[]> {
  const all = await getListings();
  return all.filter((l) => l.status === 'to-let').slice(0, limit);
}

// ---------- formatting helpers ----------

export const gbp = (n: number) => '£' + n.toLocaleString('en-GB');

export const formatPrice = (l: Listing) => gbp(l.price);

export const qualifierLong = (l: Listing) => (l.priceQualifier === 'pw' ? 'per week' : 'per month');

/** Monthly equivalent, used for filtering and sorting */
export const monthlyRent = (l: Listing) =>
  l.priceQualifier === 'pw' ? Math.round((l.price * 52) / 12) : l.price;

export function specLine(l: Listing): string {
  // a room or bedsit is one bedroom by definition: say whether the bathroom is shared
  const single = l.type === 'room' || l.type === 'bedsit';
  const parts = single ? [] : [`${l.beds} bed`];
  if (l.baths === null) parts.push('shared bath');
  else if (l.baths) parts.push(single ? 'own bath' : `${l.baths} bath`);
  if (l.extra) parts.push(l.extra);
  // Title Case for the tags: "2 Bed · 2 Bath · Parking", "Own Bath · Bills Included"
  return parts.map((p) => p.replace(/\b[a-z]/g, (c) => c.toUpperCase())).join(' · ');
}

export function availability(l: Listing): string {
  if (l.status === 'let-agreed') return statusLabel(l);
  if (!l.availableFrom || new Date(l.availableFrom) <= new Date()) return 'Available now';
  return (
    'Available ' +
    new Date(l.availableFrom).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  );
}

export const statusLabel = (l: Listing) => l.statusLabel ?? 'Let agreed';

export const typeLabel: Record<PropertyType, string> = {
  room: 'Room',
  bedsit: 'Bedsit',
  flat: 'Flat',
  house: 'House',
};

// ---------- images ----------

export const photoSrc = (p: Photo, size: 640 | 1280 = 1280) => p.urls?.[size] ?? `${p.base}-${size}.webp`;

export const photoSrcset = (p: Photo) =>
  p.width <= 640
    ? `${photoSrc(p, 640)} ${p.width}w`
    : `${photoSrc(p, 640)} 640w, ${photoSrc(p, 1280)} ${Math.min(1280, p.width)}w`;

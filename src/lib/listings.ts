// The one place the site gets its property listings from.
//
// For now it returns dummy data. When the Alto feed credentials arrive,
// fetch and map the feed in getListings() (credentials in Vercel env vars)
// and every page that lists properties keeps working unchanged.

import { dummyListings } from '../data/dummy-listings';

export interface Photo {
  /** path without the size suffix, e.g. /assets/img/listings/<slug>/1 */
  base: string;
  /** original pixel size (the largest file is min(1280, width) wide) */
  width: number;
  height: number;
  alt: string;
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
  type: PropertyType;
  price: number;
  priceQualifier: 'pw' | 'pcm';
  deposit?: number;
  beds: number;
  /** null for a shared bathroom */
  baths: number | null;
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
  /** ISO date the listing went live (for "newest" sorting) */
  listedAt: string;
  lat?: number;
  lng?: number;
  photos: Photo[];
}

export async function getListings(): Promise<Listing[]> {
  return [...dummyListings].sort((a, b) => b.listedAt.localeCompare(a.listedAt));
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
  const parts = [`${l.beds} bed`, l.baths === null ? 'shared bath' : `${l.baths} bath`];
  if (l.extra) parts.push(l.extra);
  return parts.join(' · ');
}

export function availability(l: Listing): string {
  if (l.status === 'let-agreed') return 'Let agreed';
  if (!l.availableFrom || new Date(l.availableFrom) <= new Date()) return 'Available now';
  return (
    'Available ' +
    new Date(l.availableFrom).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  );
}

export const typeLabel: Record<PropertyType, string> = {
  room: 'Room',
  bedsit: 'Bedsit',
  flat: 'Flat',
  house: 'House',
};

// ---------- images ----------

export const photoSrc = (p: Photo, size: 640 | 1280 = 1280) => `${p.base}-${size}.webp`;

export const photoSrcset = (p: Photo) =>
  `${p.base}-640.webp 640w, ${p.base}-1280.webp ${Math.min(1280, p.width)}w`;

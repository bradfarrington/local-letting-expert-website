// The one place the site gets its property listings from.
//
// For now it returns dummy data. When the Alto feed credentials arrive,
// fetch and map the feed in here (credentials in Vercel env vars) and
// every page that lists properties keeps working unchanged.

import { dummyListings } from '../data/dummy-listings';

export interface Listing {
  /** URL slug, matching the live site's /properties/<slug>/ */
  slug: string;
  street: string;
  town: string;
  /** Street + town as shown on cards, e.g. "Church Street, Tamworth" */
  title: string;
  summary: string;
  price: number;
  /** "pw" or "pcm" */
  priceQualifier: 'pw' | 'pcm';
  beds: number;
  /** null for a shared bathroom */
  baths: number | null;
  /** One extra spec for the card, e.g. "parking" or "947 sq ft" */
  extra?: string;
  status: 'to-let' | 'let-agreed';
  photo: {
    /** path without size suffix, e.g. /assets/img/listings/church-street */
    base: string;
    width: number;
    height: number;
    alt: string;
  };
}

export async function getListings(): Promise<Listing[]> {
  return dummyListings;
}

export async function getLatestListings(limit = 6): Promise<Listing[]> {
  const all = await getListings();
  return all.filter((l) => l.status === 'to-let').slice(0, limit);
}

export function formatPrice(l: Listing): string {
  return '£' + l.price.toLocaleString('en-GB');
}

export function specLine(l: Listing): string {
  const parts = [
    `${l.beds} bed`,
    l.baths === null ? 'shared bath' : `${l.baths} bath`,
  ];
  if (l.extra) parts.push(l.extra);
  return parts.join(' · ');
}

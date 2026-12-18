// DUMMY DATA — replaced by the Alto feed (see src/lib/listings.ts).
// The first three use the live site's slugs and photos; the rest are made up.

import type { Listing } from '../lib/listings';

const img = (name: string, alt: string, height = 720) => ({
  base: `/assets/img/listings/${name}`,
  width: 960,
  height,
  alt,
});

export const dummyListings: Listing[] = [
  {
    slug: 'church-street-tamworth-b79-7bx',
    street: 'Church Street', town: 'Tamworth', title: 'Church Street, Tamworth',
    summary: 'Furnished town-centre bedsit, bills included',
    price: 210, priceQualifier: 'pw', beds: 1, baths: 1, extra: 'parking', status: 'to-let',
    photo: img('church-street', 'Furnished bedsit with a double bed and wardrobe, Church Street, Tamworth'),
  },
  {
    slug: 'waterfront-walk-birmingham-b1-1sn',
    street: 'Waterfront Walk', town: 'Birmingham', title: 'Waterfront Walk, Birmingham',
    summary: 'City-centre apartment with a balcony over the canal',
    price: 1500, priceQualifier: 'pcm', beds: 2, baths: 2, extra: '947 sq ft', status: 'to-let',
    photo: img('waterfront-walk', 'Open-plan living and dining room, Waterfront Walk, Birmingham'),
  },
  {
    slug: 'kingsley-road-burton-on-trent-de14-2se',
    street: 'Kingsley Road', town: 'Burton', title: 'Kingsley Road, Burton',
    summary: 'Room in a shared house, close to transport links',
    price: 80, priceQualifier: 'pw', beds: 1, baths: null, status: 'to-let',
    photo: img('kingsley-road', 'Single room with a pine bed frame, Kingsley Road, Burton upon Trent', 1280),
  },
  {
    slug: 'lichfield-street-tamworth',
    street: 'Lichfield Street', town: 'Tamworth', title: 'Lichfield Street, Tamworth',
    summary: 'One-bed flat with a Juliet balcony, a short walk to the castle',
    price: 825, priceQualifier: 'pcm', beds: 1, baths: 1, extra: 'unfurnished', status: 'to-let',
    photo: img('lichfield-street', 'Double bedroom with balcony doors, Lichfield Street, Tamworth'),
  },
  {
    slug: 'ashby-road-tamworth',
    street: 'Ashby Road', town: 'Tamworth', title: 'Ashby Road, Tamworth',
    summary: 'Modern two-bed apartment with fitted wardrobes and allocated parking',
    price: 950, priceQualifier: 'pcm', beds: 2, baths: 1, extra: 'parking', status: 'to-let',
    photo: img('ashby-road', 'Main bedroom with mirrored fitted wardrobes, Ashby Road, Tamworth'),
  },
  {
    slug: 'bolebridge-street-tamworth',
    street: 'Bolebridge Street', town: 'Tamworth', title: 'Bolebridge Street, Tamworth',
    summary: 'Bright one-bed flat close to the station, available now',
    price: 750, priceQualifier: 'pcm', beds: 1, baths: 1, extra: 'furnished', status: 'to-let',
    photo: img('bolebridge-street', 'Bedroom with a round mirror and town view, Bolebridge Street, Tamworth'),
  },
];

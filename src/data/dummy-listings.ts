// DUMMY DATA, replaced by the Alto feed (see src/lib/listings.ts).
//
// The first three are Laura's real current listings, copied from the live
// site (text, photos, slugs). The last three are made up and reuse
// Waterfront Walk photos as placeholders.

import type { Listing, Photo } from '../lib/listings';

const photo = (slug: string, n: number, alt: string, width = 1440, height = 1080): Photo => ({
  base: `/assets/img/listings/${slug}/${n}`,
  width,
  height,
  alt,
});

export const dummyListings: Listing[] = [
  // ---------- real listings (from the live site) ----------
  {
    slug: 'church-street-tamworth-b79-7bx',
    street: 'Church Street', town: 'Tamworth', postcode: 'B79 7BX',
    title: 'Church Street, Tamworth',
    summary: 'Furnished town-centre bedsit, bills included',
    headline: 'A fully furnished bedsit in the middle of Tamworth, with bills and parking included.',
    description: [
      'Right in the heart of Tamworth on Church Street, this fully furnished bedsit puts you a short walk from shops, cafés and transport links. The room is laid out to make the most of the space, with a double bed, a seating area, a kitchenette and a shower room.',
      'All bills are included, so there’s one simple payment each week. Parking is available too, which is rare this close to the town centre. It would suit a single professional or anyone who wants an easy, central place to live.',
    ],
    features: [
      'Town centre location', 'Fully furnished bedsit', 'Bills included', 'Parking available',
      '1 bedroom, 1 bathroom', 'House in multiple occupation', 'Close to shops and cafés',
      'Easy access to transport', 'Ideal for a single occupant',
    ],
    type: 'bedsit', price: 210, priceQualifier: 'pw', deposit: 600,
    beds: 1, baths: 1, furnishing: 'furnished', extra: 'bills included',
    status: 'to-let', listedAt: '2026-10-14', lat: 52.634129, lng: -1.693708,
    photos: [
      photo('church-street-tamworth-b79-7bx', 1, 'Bedsit with a double bed, bedside lamps and open wardrobe'),
      photo('church-street-tamworth-b79-7bx', 2, 'The bedsit seen from the doorway, with sofa, bed and window'),
      photo('church-street-tamworth-b79-7bx', 3, 'Kitchenette with wooden cupboards, sink and microwave'),
      photo('church-street-tamworth-b79-7bx', 4, 'Shower room with corner shower and toilet'),
      photo('church-street-tamworth-b79-7bx', 5, 'Red-brick Georgian building on Church Street beside St Editha’s church tower'),
    ],
  },
  {
    slug: 'waterfront-walk-birmingham-b1-1sn',
    street: 'Waterfront Walk', town: 'Birmingham', postcode: 'B1 1SN',
    title: 'Waterfront Walk, Birmingham',
    summary: 'City-centre apartment with a balcony over the canal',
    headline: 'A two-bedroom city-centre apartment with a balcony over the Birmingham canal.',
    description: [
      'Built in 2006, this modern apartment has 947 square feet of living space. A large open-plan living and dining area leads to two double bedrooms, with an en suite to the main bedroom and a separate family bathroom.',
      'Waterfront Walk combines city living with the calm of the canal. Shops, restaurants and parks are all within easy walking distance, and the building has a 24-hour concierge and two allocated parking spaces.',
    ],
    features: [
      'City-centre apartment', 'Two large double bedrooms', 'En suite to main bedroom',
      'Large open-plan living area', 'Balcony overlooking the canal', 'Two allocated parking spaces',
      '24-hour concierge', 'Walking distance to amenities', 'Council Tax band E',
    ],
    type: 'flat', price: 1500, priceQualifier: 'pcm', deposit: 1730,
    beds: 2, baths: 2, receptions: 1, sqft: 947, epc: 'C', councilTax: 'E', extra: '947 sq ft',
    status: 'to-let', listedAt: '2026-07-20', lat: 52.475491, lng: -1.907523,
    photos: [
      photo('waterfront-walk-birmingham-b1-1sn', 1, 'Open-plan living and dining room with oak floors and a grey sofa'),
      photo('waterfront-walk-birmingham-b1-1sn', 2, 'Double bedroom with glass doors onto the canal balcony'),
      photo('waterfront-walk-birmingham-b1-1sn', 3, 'Main bedroom with mirrored fitted wardrobes'),
      photo('waterfront-walk-birmingham-b1-1sn', 4, 'Second double bedroom with a round mirror and city view'),
      photo('waterfront-walk-birmingham-b1-1sn', 5, 'Bathroom with bath, shower screen and heated towel rail'),
    ],
  },
  {
    slug: 'kingsley-road-burton-on-trent-de14-2se',
    street: 'Kingsley Road', town: 'Burton', postcode: 'DE14 2SE',
    title: 'Kingsley Road, Burton',
    summary: 'Room in a shared house, close to transport links',
    headline: 'A single room in a well-kept shared house, close to shops and transport.',
    description: [
      'A well-presented single room in shared accommodation on Kingsley Road. Residents share a bathroom, and the house is close to local amenities and public transport links.',
    ],
    features: ['Single room', 'Shared bathroom', 'Shared reception room', 'Close to local amenities', 'Near public transport'],
    type: 'room', price: 80, priceQualifier: 'pw', deposit: 400,
    beds: 1, baths: null, receptions: 1, epc: 'C',
    status: 'to-let', listedAt: '2026-06-09', lat: 52.821672, lng: -1.633867,
    photos: [
      photo('kingsley-road-burton-on-trent-de14-2se', 1, 'Single room with a pine bed frame and grey feature wall', 810, 1080),
      photo('kingsley-road-burton-on-trent-de14-2se', 2, 'Single room with a chest of drawers beneath the window', 810, 1080),
    ],
  },

  // ---------- made-up listings (placeholder content) ----------
  {
    slug: 'lichfield-street-tamworth',
    street: 'Lichfield Street', town: 'Tamworth', postcode: 'B79 7QE',
    title: 'Lichfield Street, Tamworth',
    summary: 'One-bed flat with a Juliet balcony, a short walk to the castle',
    headline: 'A bright one-bedroom flat a few minutes’ walk from Tamworth Castle.',
    description: [
      'Placeholder description. A one-bedroom flat with a Juliet balcony, an open-plan kitchen and living room, and a modern shower room. Unfurnished, with electric heating and secure entry.',
    ],
    features: ['Juliet balcony', 'Open-plan kitchen and living room', 'Unfurnished', 'Secure entry'],
    type: 'flat', price: 825, priceQualifier: 'pcm', deposit: 950,
    beds: 1, baths: 1, epc: 'C', councilTax: 'A', furnishing: 'unfurnished', extra: 'unfurnished',
    availableFrom: '2027-01-15', status: 'to-let', listedAt: '2026-12-10', lat: 52.6337, lng: -1.6981,
    photos: [photo('lichfield-street-tamworth', 1, 'Double bedroom with balcony doors')],
  },
  {
    slug: 'ashby-road-tamworth',
    street: 'Ashby Road', town: 'Tamworth', postcode: 'B79 8AH',
    title: 'Ashby Road, Tamworth',
    summary: 'Modern two-bed apartment with fitted wardrobes and allocated parking',
    headline: 'A modern two-bedroom apartment with allocated parking, north of the town centre.',
    description: ['Placeholder description. Two double bedrooms, fitted wardrobes, a family bathroom and an allocated parking space.'],
    features: ['Two double bedrooms', 'Fitted wardrobes', 'Allocated parking'],
    type: 'flat', price: 950, priceQualifier: 'pcm', deposit: 1096,
    beds: 2, baths: 1, epc: 'B', councilTax: 'B', extra: 'parking',
    status: 'let-agreed', listedAt: '2026-11-28', lat: 52.6452, lng: -1.6843,
    photos: [photo('ashby-road-tamworth', 1, 'Main bedroom with mirrored fitted wardrobes')],
  },
  {
    slug: 'bolebridge-street-tamworth',
    street: 'Bolebridge Street', town: 'Tamworth', postcode: 'B79 7PA',
    title: 'Bolebridge Street, Tamworth',
    summary: 'Bright one-bed flat close to the station, available now',
    headline: 'A furnished one-bedroom flat close to Tamworth station.',
    description: ['Placeholder description. Furnished one-bedroom flat with a separate kitchen, close to the station and town centre.'],
    features: ['Furnished', 'Close to the station', 'Separate kitchen'],
    type: 'flat', price: 750, priceQualifier: 'pcm', deposit: 865,
    beds: 1, baths: 1, epc: 'D', councilTax: 'A', furnishing: 'furnished', extra: 'furnished',
    status: 'to-let', listedAt: '2026-12-02', lat: 52.6346, lng: -1.6879,
    photos: [photo('bolebridge-street-tamworth', 1, 'Bedroom with a round mirror and town view')],
  },
];

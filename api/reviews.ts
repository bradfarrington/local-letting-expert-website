// GET /api/reviews/: Laura's Google rating and latest reviews, live from Google.
//
// Uses Google's Places API (New), Place Details. Google returns the rating,
// the number of reviews and up to 5 reviews (Google chooses which). Google's
// terms don't allow storing Places content, so it's fetched when a page asks
// for it (src/scripts/google-reviews.ts, only once the section is on screen)
// and never cached or built into the pages. The pages show Michael H.'s quote
// until it arrives, or if it can't.
//
// Environment (Vercel → Settings → Environment Variables):
//   GOOGLE_PLACES_API_KEY  Google Cloud key, restricted to the Places API (New)
//   GOOGLE_PLACE_ID        optional: her Google Business Profile's place ID. If
//                          it's not set, it's looked up by name (a free "IDs
//                          only" Text Search) and logged, so it can be pinned.
//
// Self-contained on purpose, like api/enquiry.ts.

const env = (k: string) => process.env[k]?.trim() || '';
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

interface PlaceReview {
  rating?: number;
  text?: { text?: string };
  originalText?: { text?: string };
  relativePublishTimeDescription?: string;
  publishTime?: string;
  googleMapsUri?: string;
  authorAttribution?: { displayName?: string; uri?: string };
}

// Her profile, as Google names it (Google Knowledge Graph id /g/11mf07pbwf).
const PLACE_QUERY = 'Local Letting Expert, Kepler, Lichfield Road Industrial Estate, Tamworth B79 7XE';

let foundPlaceId = '';
async function findPlaceId(key: string): Promise<string> {
  if (foundPlaceId) return foundPlaceId;
  const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'places.id' },
    body: JSON.stringify({ textQuery: PLACE_QUERY, regionCode: 'GB' }),
  });
  if (!res.ok) throw new Error(`Google Text Search: ${res.status} ${(await res.text()).slice(0, 200)}`);
  const id = ((await res.json()) as { places?: { id: string }[] }).places?.[0]?.id ?? '';
  if (id) console.log(`[reviews] Found her place ID: ${id}. Set GOOGLE_PLACE_ID to it to skip this lookup.`);
  return (foundPlaceId = id);
}

export async function GET(): Promise<Response> {
  const key = env('GOOGLE_PLACES_API_KEY');
  if (!key) return json({ available: false }, 503);

  try {
    const placeId = env('GOOGLE_PLACE_ID') || (await findPlaceId(key));
    if (!placeId) return json({ available: false }, 502);
    const res = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=en-GB&regionCode=GB`, {
      headers: {
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': 'rating,userRatingCount,googleMapsUri,reviews',
      },
    });
    if (!res.ok) {
      console.error('[reviews] Google Places:', res.status, (await res.text()).slice(0, 300));
      return json({ available: false }, 502);
    }
    const place = (await res.json()) as {
      rating?: number;
      userRatingCount?: number;
      googleMapsUri?: string;
      reviews?: PlaceReview[];
    };
    const reviews = (place.reviews ?? [])
      .map((r) => ({
        rating: r.rating ?? 0,
        text: (r.text?.text ?? r.originalText?.text ?? '').trim(),
        when: r.relativePublishTimeDescription ?? '',
        author: r.authorAttribution?.displayName ?? 'Google user',
        authorUri: r.authorAttribution?.uri ?? '',
        uri: r.googleMapsUri ?? '',
      }))
      .filter((r) => r.text);
    return json({
      available: true,
      rating: place.rating ?? null,
      count: place.userRatingCount ?? 0,
      mapsUri: place.googleMapsUri ?? '',
      reviews,
    });
  } catch (err) {
    console.error('[reviews]', err);
    return json({ available: false }, 502);
  }
}

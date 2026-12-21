// Laura's reviews, shown in the reviews slider (src/components/Reviews.astro)
// and the homepage strip. Updated by hand: copy new reviews from her Google
// Business Profile, newest first. Use real reviews only, word for word.

export const googleRating = {
  /** as shown on her Google Business Profile; update with the reviews */
  rating: 5.0,
  count: 50,
  checked: '2026-12-21',
  /** her Google Business Profile (opens Google with her reviews) */
  url: 'https://share.google/utEYeuIUapKuWygxE',
};

export interface Review {
  name: string;
  /** word for word */
  text: string;
  /** 1–5 */
  rating: number;
  /** month and year, e.g. "November 2026" (Google shows "3 weeks ago": convert it) */
  date?: string;
  /** optional, e.g. "First-time landlord" */
  detail?: string;
  source: 'Google' | 'Website';
}

export const reviews: Review[] = [
  {
    name: 'Michael H.',
    text: 'As a first-time landlord, I wasn’t sure where to start. But the team at Local Letting Expert took care of everything, from finding tenants to managing repairs. Couldn’t ask for better support!',
    rating: 5,
    detail: 'First-time landlord, Tamworth',
    source: 'Website',
  },
];

# Local Letting Expert — website

Concept D, built with [Astro](https://astro.build) as a static site. Deployed from GitHub to Vercel. Vercel detects Astro automatically, so no settings are needed.

## Commands

```sh
npm install
npm run dev       # http://localhost:4321  (Astro 7 runs it in the background: `npx astro dev stop` to stop)
npm run build     # outputs to dist/
npm run preview   # serve the production build
```

Device preview (Fold 344 → desktop 1920), dev only: http://localhost:4321/dev/preview/. It is removed from production builds (see `astro.config.mjs`).

> Keep this project **out of iCloud-synced folders** (Desktop/Documents). iCloud syncing `node_modules` made builds take 5+ minutes instead of 4 seconds.

## Structure

```
src/pages/index.astro          homepage
src/layouts/Base.astro         <head>, SEO, schema, footer
src/components/                HomeHero, SiteNav, MenuButton, HomesCarousel, ListingCard, Footer
src/data/site.ts               phone, email, nav links: change business details here
src/lib/listings.ts            the ONE place listings come from (dummy now, Alto later)
src/data/dummy-listings.ts     dummy listings
src/scripts/                   menu + carousel (progressive enhancement)
src/styles/main.css            all styles, mobile-first
public/assets/img/             WebP images, two sizes each (srcset)
vercel.json                    trailing-slash URLs, 301s for old WordPress pages, cache headers
```

Breakpoints: phone base, tablet 768–1366 (split hero from 1024), desktop 1367+. Must not overflow at 344px.

## URLs

These match the live WordPress site, so links and rankings carry over: `/properties/<slug>/`, `/landlords/`, `/tenants/`, `/about/`, `/contact-us/`, `/privacy-policy/`. The old blog posts and `/news-guides/` redirect (301) to `/landlords/`.

## Alto listings (to do)

When the Alto feed credentials arrive, fetch and map the feed inside `getListings()` in `src/lib/listings.ts`. Keep the credentials in Vercel environment variables, never in the repo. Every page that lists properties then picks up real data. To refresh listings, rebuild on a schedule, e.g. a Vercel cron that hits a deploy hook.

## Still needed from Laura

Landlord fees, redress scheme, client money protection and deposit scheme details. Letting agents are legally required to publish these, and the footer already links to them.

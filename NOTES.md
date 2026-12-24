# Where we're up to: pick back up here

_Last updated 21 December 2026._

> **Homepage-only mode is ON** (since 18 Dec 2026, so Laura can review the homepage on its own domain). Every page except the homepage, the properties list and property pages (added 19 Dec 2026, to review the Alto listings), 404 and the form thank-you page is left out of the build, so it 404s online. The dev server still shows all of them. To publish everything, set `HOMEPAGE_ONLY = false` in `astro.config.mjs` and push.

## Done
- **Pages (18):** Home, Properties (filters + location search), a property page per listing, Landlords, Tenants, About, Contact, Tenant fees, Complaints procedure, Privacy policy, 404, Enquiry sent.
- **Design:** Concept D, responsive from 344px to 1920px. Custom accessible dropdowns, self-hosted Urbanist font, Laura's new LL logo, and LL + key favicons (navy, switching to gold in dark mode).
- **Forms:** Contact, viewing request and property alerts all post to `api/enquiry.ts`. It sends through SMTP (her Microsoft 365 mailbox) or Resend, whichever is set in Vercel. It's tested, but **not live until the environment variables are set**.
- **URLs:** they match her current WordPress site. The old blog posts and `/news-guides/` redirect (301) to `/landlords/` (in `vercel.json`).
- **Repo:** github.com/bradfarrington/local-letting-expert-website, branch `main`.

## Next steps, in order
1. **Connect Vercel** (if not done): import the repo. Astro is detected automatically, so no build settings are needed.
2. **Switch the forms on:** in Vercel → Settings → Environment Variables, set `SMTP_HOST=smtp.office365.com`, `SMTP_PORT=587`, `SMTP_USER=info@locallettingexpert.com` and `SMTP_PASS` (Brad enters the password, never in the repo or chat). Redeploy, then send a test enquiry from each form on the preview link.
   - If SMTP fails with an authentication error, SMTP AUTH is probably off for the mailbox (turn it on in GoDaddy's Email & Office dashboard), or two-step sign-in is blocking it.
   - Fallback: Resend (`RESEND_API_KEY` + `ENQUIRY_FROM`, plus its DNS records at GoDaddy). No code change.
   - Microsoft is retiring password-based SMTP (final date to be announced in the second half of 2027), so plan to move to Resend before then.
3. **Launch extras: done 20 Dec 2026.** `sitemap.xml` is written from the pages actually built (homepage-only mode respected, noindex pages left out; an inline integration in `astro.config.mjs`). `public/robots.txt` points to it. `laura.thedigicraft.co.uk` sends `X-Robots-Tag: noindex` (in `vercel.json`) so the review domain stays out of Google. Default share image: `public/assets/img/share-1200x630.jpg` (hero photo + logo). Lighthouse (mobile) on home, properties and a property page: Performance 98–99, Accessibility 100, Best practices 100, SEO 100.
3b. **Reviews** (21 Dec 2026): a reviews slider (`src/components/Reviews.astro`) on the homepage (below the homes) and Landlords, plus a "Google rating" stat in the homepage strip. **Updated by hand** in `src/data/reviews.ts` (her rating and each review, word for word, newest first; the number of reviews isn't shown anywhere, at Brad's request, 24 Dec 2026). Her Google profile: 5.0 from 50 reviews, https://share.google/utEYeuIUapKuWygxE. Automatic syncing of all reviews is possible later with Google's Business Profile API (free; Laura adds Brad as a Manager, Brad applies for API access, one-off sign-in for a refresh token); a live Places API version was built and removed (it only returns 5 reviews; see git history, commit 653196d).
4. **Landlord fees page** (`/landlord-fees/`): waiting on Laura's fees. The footer already links to it, and it 404s until then.
5. **Alto listings feed:** live since 19 Dec 2026 (Alto details set in Vercel, Production only; tick Preview too if preview deploys should show real listings).
   - `src/lib/alto.ts` reads the Alto Client Feed Export API (v13, XML). `getListings()` uses it when `ALTO_DATAFEED_ID`, `ALTO_USERNAME` and `ALTO_PASSWORD` are set. It downloads and resizes photos at build time, and shows rooms, floorplans, documents and the fees note on property pages. Statuses: To let shows; Under offer, Reserved and Let agreed get a badge; Let and Not marketed are hidden.
   - Tested against the real feed on 19 Dec 2026: 3 listings (Church Street, Waterfront Walk, Kingsley Road), all with photos and a PDF brochure. Brad's local `.env` holds the details (gitignored). The feed is one branch, Tamworth (firm 84157, branch 1, client ID 45425). Its URLs use the client ID, not the branch ID. Photos come from `alto5-alto-media.s3.amazonaws.com`.
   - A listing with no photos in Alto yet is left off the site (the build log warns), instead of breaking the build.
   - Without the credentials every build, production included, uses the dummy listings (the build log warns). **The Alto details must be set in Vercel before go-live.**
   - Alto tokens last an hour. While one is active, Alto rejects the username and password (401) and won't issue another (tested 19 Dec 2026). So every build shares one token: it's kept in a private Vercel Blob store (`local-letting-expert-alto-token`, London; `BLOB_READ_WRITE_TOKEN`, set automatically on Vercel and copied into the local `.env`) plus a disk copy in `node_modules/.cache/alto/`. The newest valid copy wins. A local build without `BLOB_READ_WRITE_TOKEN` can still block Vercel builds for up to an hour (the build error says so); the live site keeps the last good build.
   - **Listings refresh** (built 20 Dec 2026): each production build saves a fingerprint of the listings (`alto/fingerprint.json` in the Blob store). `api/refresh-listings.ts` compares Alto's current list against it and calls the deploy hook only if something changed (a failed build leaves the old fingerprint, so the next check retries). It's called hourly 6am–10pm by GitHub Actions (`.github/workflows/refresh-listings.yml`) and daily at 06:00 UTC by Vercel cron (`vercel.json`, which works on the Hobby plan). Needs, on Vercel: `DEPLOY_HOOK_URL` (Settings → Git → Deploy Hooks, branch `main`) and `CRON_SECRET`. On GitHub: secret `CRON_SECRET` (same value) and variable `SITE_URL` (change it to `https://locallettingexpert.com` at go-live). Tested locally against the real feed (changed → hook called; unchanged → nothing).
   - Saved tokens are used until Alto rejects them (not cut off early): Alto keeps a token valid for about an hour and refuses new sign-ins until then, so cutting it off early locked everyone out for the last few minutes (seen 20 Dec 2026).
   - End-to-end test 20 Dec 2026: GitHub workflow → refresh check → deploy hook → rebuild → new fingerprint saved.
   - **A dev server started before `BLOB_READ_WRITE_TOKEN` was in `.env` keeps Alto's token to itself** and locks every build out for up to an hour (happened 20 Dec 2026). Restart dev servers after changing `.env`.
6. **Go live:** first check the Alto details are set in Vercel (Production) and the latest deploy shows her real listings, not the dummy ones. Then: Laura reviews the preview, then point `locallettingexpert.com` at Vercel (DNS at GoDaddy). **Don't touch the MX records**, because her Microsoft 365 email depends on them.

## Waiting on Laura
- [ ] Landlord fees, including VAT
- [ ] Client money protection: the scheme is **Client Money Protect** (National Trading Standards agent checker, 24 Dec 2026). Membership number CMP015115 (its agent search, 24 Dec 2026). Still need a copy of her CMP certificate, which agents must publish on their website.
- [x] Deposit scheme: the DPS, custodial (from her Letting Agency Agreement v1.0 on her current site, 24 Dec 2026).
- [x] Tenant maintenance portal: Alto's PropertyFile, https://completed.propertyfile.co.uk/ (21 Dec 2026). "Report a repair" links there.
- [ ] The Property Ombudsman membership number (scheme set 21 Dec 2026; the number shows a "To confirm" marker). TPO's register (tpos.co.uk/register-of-businesses/) blocks automated searches: look it up in a browser.
- [ ] **New office address** (she's moving; 21 Dec 2026). The address, maps and postal details are hidden everywhere (`showAddress: false` in `src/data/site.ts`). Put the new address there and set it to `true`. Old notes: **19 Kepler** (what she told Brad; now on the site) or **47 Kepler** (her Google profile, Zoopla, The Property Ombudsman and her current site all say 47).
- [x] Phone: mobile only, 07900 981661 (Brad, 24 Dec 2026). Her Google profile still shows 07383 867588.
- [x] Email: info@locallettingexpert.com is right (Brad, 24 Dec 2026). Her current site's privacy policy says .co.uk, which has no email.
- [x] Her current WordPress form emails her (Brad, 24 Dec 2026), so past enquiries are already in her inbox and nothing is lost at switchover.
- [x] No portrait (Brad, 24 Dec 2026). The About page keeps the keys photo.
- [x] Her Google reviews, copied into `src/data/reviews.ts` (24 Dec 2026): all 43 with text, word for word. The 7 star-only ones are left out. When new ones come in, add them at the top. The homepage hero quote (Emma D.) is a real one too; the old "Michael H." quote was concept copy and has gone.
- Opening hours on the Contact page come from her Google profile: Mon–Fri 9am–5:30pm, Sat 9am–1pm.
- [x] Ask Alto for website feed access: requested 18 Dec 2026 through the Alto support chatbot (API XML feed, details to Brad as website provider). Details arrived 19 Dec 2026. Another route is the "API Agreement" set-up form in Laura's Alto hub (link in her onboarding email, or ask projects@altosoftware.co.uk).
- [ ] Ask Alto whether the feed costs anything.
- [ ] Laura's job, not ours (Brad, 24 Dec 2026). Tidy her listings in Alto (the site reads everything from there, and so do Rightmove and Zoopla):
  - Photo order: the first photo is the cover. Waterfront Walk opens on the bathroom in Alto (the site works around it because the files are named; Church Street and Kingsley Road photos are named image00001 etc., so the site can't).
  - Kingsley Road: the features sit in a paragraph called "Room 3" with "?" where the bullets were (the address says Room 5). Move them to Alto's bullet points.
  - Kingsley Road was available from 1 June 2026: check it's still to let.
  - Waterfront Walk's interior photos look digitally staged. If so, the listing should say so.
- [ ] Read the privacy policy and complaints procedure before launch. The privacy policy is adapted from her current site's (updated for no analytics, Vercel hosting, OpenStreetMap). Her current site has no complaints procedure (or landlord fees page; both 404 there, checked 24 Dec 2026), so ours was written from scratch, with timescales from the usual redress-scheme codes: she should check them against TPO's.

## Good to know
- **Animations** (24 Dec 2026): `src/scripts/motion.ts` + the MOTION section at the end of `main.css`. Hero and page headers ease in on load, sections fade up as they scroll into view, panel photos wipe up, the phone menu links slide in, pages cross-fade (Chrome/Safari), and the homepage years ("15+", "6") count up. **Search-engine safe:** the HTML is never hidden or changed: only elements that start below the screen are hidden, by the script, and counters draw the counting number over the real text with CSS (`data-counter`), so the page text always reads "15+" (the Hike2Heal problem can't happen). Bots, headless browsers, Lighthouse and reduced-motion users get no motion. To count a new figure, add `data-counter` to its element.
- **Keep the project out of iCloud folders** (Desktop/Documents). Builds there took over 5 minutes instead of 4 seconds. It lives in `~/Downloads/local-letting-expert`.
- The dev server (`npm run dev`, http://localhost:4321) runs in the background in Astro 7: `npx astro dev stop` stops it. The device preview is at `/dev/preview/#390x844@/properties/`.
- Forms don't send locally, because the function only runs on Vercel.
- Three of the six dummy listings are real (Church Street, Waterfront Walk, Kingsley Road, with text and photos from her live site). The other three are made up and reuse Waterfront Walk photos.
- The favicon without the swoosh was made with Higgsfield (Seedream 5.5, 1.5 credits). The Higgsfield balance was about 4.9 credits afterwards.

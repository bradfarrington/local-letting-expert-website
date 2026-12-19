# Where we're up to: pick back up here

_Last updated 19 December 2026._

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
3. **Small launch extras:** a sitemap (`@astrojs/sitemap`) and `robots.txt`, a social share image, and a final accessibility and speed pass (Lighthouse).
4. **Landlord fees page** (`/landlord-fees/`): waiting on Laura's fees. The footer already links to it, and it 404s until then.
5. **Alto listings feed:** working locally against her real feed (19 Dec 2026). **Next: add the three Alto details in Vercel and redeploy.**
   - `src/lib/alto.ts` reads the Alto Client Feed Export API (v13, XML). `getListings()` uses it when `ALTO_DATAFEED_ID`, `ALTO_USERNAME` and `ALTO_PASSWORD` are set. It downloads and resizes photos at build time, and shows rooms, floorplans, documents and the fees note on property pages. Statuses: To let shows; Under offer, Reserved and Let agreed get a badge; Let and Not marketed are hidden.
   - Tested against the real feed on 19 Dec 2026: 3 listings (Church Street, Waterfront Walk, Kingsley Road), all with photos and a PDF brochure. Brad's local `.env` holds the details (gitignored). The feed is one branch, Tamworth (firm 84157, branch 1, client ID 45425). Its URLs use the client ID, not the branch ID. Photos come from `alto5-alto-media.s3.amazonaws.com`.
   - A listing with no photos in Alto yet is left off the site (the build log warns), instead of breaking the build.
   - Without the credentials every build, production included, uses the dummy listings (the build log warns). **The Alto details must be set in Vercel before go-live.**
   - Alto tokens last an hour. While one is active, Alto rejects the username and password (401) and won't issue another (tested 19 Dec 2026). So every build shares one token: it's kept in a private Vercel Blob store (`local-letting-expert-alto-token`, London; `BLOB_READ_WRITE_TOKEN`, set automatically on Vercel and copied into the local `.env`) plus a disk copy in `node_modules/.cache/alto/`. The newest valid copy wins. A local build without `BLOB_READ_WRITE_TOKEN` can still block Vercel builds for up to an hour (the build error says so); the live site keeps the last good build.
   - Still to do: rebuild on a schedule so listings refresh (Vercel cron → deploy hook; check the Vercel plan, because Hobby only allows daily crons).
6. **Go live:** first check the Alto details are set in Vercel (Production) and the latest deploy shows her real listings, not the dummy ones. Then: Laura reviews the preview, then point `locallettingexpert.com` at Vercel (DNS at GoDaddy). **Don't touch the MX records**, because her Microsoft 365 email depends on them.

## Waiting on Laura
- [ ] Landlord fees, including VAT
- [ ] Redress scheme name and membership number, client money protection scheme, and deposit protection scheme. These go in `compliance` in `src/data/site.ts`; pages show gold "To confirm" markers until then.
- [ ] Tenant maintenance portal link (`maintenancePortal` in `src/data/site.ts`). "Report a repair" goes to the contact form until then.
- [ ] Confirm the office address: **19 Kepler** (what she told Brad; now on the site) or 47 Kepler (her current site).
- [ ] Confirm the email address: `.com` is used everywhere. Her `.co.uk` domain has no email at all.
- [ ] Whether her current WordPress form emails her or only saves to WordPress (Avada → Forms), so nothing gets missed at switchover.
- [ ] A portrait for the About page, and more reviews (Google).
- [x] Ask Alto for website feed access: requested 18 Dec 2026 through the Alto support chatbot (API XML feed, details to Brad as website provider). Details arrived 19 Dec 2026. Another route is the "API Agreement" set-up form in Laura's Alto hub (link in her onboarding email, or ask projects@altosoftware.co.uk).
- [ ] Ask Alto whether the feed costs anything.
- [ ] Tidy her listings in Alto (the site reads everything from there, and so do Rightmove and Zoopla):
  - Photo order: the first photo is the cover. Waterfront Walk opens on the bathroom in Alto (the site works around it because the files are named; Church Street and Kingsley Road photos are named image00001 etc., so the site can't).
  - Kingsley Road: the features sit in a paragraph called "Room 3" with "?" where the bullets were (the address says Room 5). Move them to Alto's bullet points.
  - Kingsley Road was available from 1 June 2026: check it's still to let.
  - Waterfront Walk's interior photos look digitally staged. If so, the listing should say so.
- [ ] Read the privacy policy and complaints procedure before launch. They're a sensible starting point, not legal advice.
- [ ] A vector version of the new logo (SVG/PDF) for print and signage. The one she sent is a 1254px JPG.

## Good to know
- **Keep the project out of iCloud folders** (Desktop/Documents). Builds there took over 5 minutes instead of 4 seconds. It lives in `~/Downloads/local-letting-expert`.
- The dev server (`npm run dev`, http://localhost:4321) runs in the background in Astro 7: `npx astro dev stop` stops it. The device preview is at `/dev/preview/#390x844@/properties/`.
- Forms don't send locally, because the function only runs on Vercel.
- Three of the six dummy listings are real (Church Street, Waterfront Walk, Kingsley Road, with text and photos from her live site). The other three are made up and reuse Waterfront Walk photos.
- The favicon without the swoosh was made with Higgsfield (Seedream 5.5, 1.5 credits). The Higgsfield balance was about 4.9 credits afterwards.

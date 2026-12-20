// @ts-check
import { defineConfig } from 'astro/config';
import { readdir, readFile, rm, rmdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

// While Laura reviews the homepage, every other page is left out of the
// build, so it 404s on the live domain. Set to false to publish them all.
// (The dev server still shows every page.)
const HOMEPAGE_ONLY = true;
// Pages kept in homepage-only mode: the properties list and every property
// page (for reviewing the Alto listings), and the form's no-JavaScript
// thank-you page.
const KEEP = ['properties', 'enquiry-sent'];

// Removes dev-only pages (src/pages/dev/) from production builds.
const dropDevPages = {
  name: 'drop-dev-pages',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      await rm(new URL('dev/', dir), { recursive: true, force: true });
    },
  },
};

// Removes every page except the homepage, 404 and KEEP (assets stay).
const homepageOnly = {
  name: 'homepage-only',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      if (!HOMEPAGE_ONLY) return;
      const root = fileURLToPath(dir);
      let removed = 0;
      // returns true if the folder ended up empty
      const prune = async (folder, rel) => {
        let empty = true;
        for (const entry of await readdir(folder, { withFileTypes: true })) {
          const path = join(folder, entry.name);
          if (entry.isDirectory()) {
            const top = rel === '' ? entry.name : null;
            if (top === '_astro' || top === 'assets' || (top && KEEP.includes(top))) { empty = false; continue; }
            if (await prune(path, rel + entry.name + '/')) await rmdir(path);
            else empty = false;
          } else if (rel !== '' && entry.name === 'index.html') {
            await rm(path);
            removed++;
          } else {
            empty = false;
          }
        }
        return empty;
      };
      await prune(root, '');
      logger.warn(`Homepage-only mode: left out ${removed} pages (HOMEPAGE_ONLY in astro.config.mjs).`);
    },
  },
};

// Writes sitemap.xml from the pages actually built (so homepage-only mode is
// respected), leaving out noindex pages. Runs after homepageOnly.
const SITE = 'https://locallettingexpert.com';
const sitemap = {
  name: 'sitemap',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      const root = fileURLToPath(dir);
      const urls = [];
      const walk = async (folder, rel) => {
        for (const entry of await readdir(folder, { withFileTypes: true })) {
          if (entry.isDirectory()) {
            if (rel === '' && ['_astro', 'assets', 'dev'].includes(entry.name)) continue;
            await walk(join(folder, entry.name), rel + entry.name + '/');
          } else if (entry.name === 'index.html') {
            const html = await readFile(join(folder, entry.name), 'utf8');
            if (!/<meta name="robots" content="[^"]*noindex/.test(html)) urls.push(rel);
          }
        }
      };
      await walk(root, '');
      urls.sort((a, b) => a.length - b.length || a.localeCompare(b));
      const body = urls.map((u) => `  <url><loc>${SITE}/${u}</loc></url>`).join('\n');
      await writeFile(
        join(root, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
      );
      logger.info(`sitemap.xml: ${urls.length} pages`);
    },
  },
};

export default defineConfig({
  site: SITE,
  // The live WordPress site uses trailing slashes; keep URLs identical.
  trailingSlash: 'always',
  // Astro's dev toolbar (bottom of the page on the dev server only)
  devToolbar: { enabled: false },
  build: { format: 'directory' },
  integrations: [dropDevPages, homepageOnly, sitemap],
  // Listing photos from the Alto feed are downloaded and resized at build time.
  image: {
    remotePatterns: [
      { protocol: 'https', hostname: '**.portalimages.com' },
      // Alto's media buckets (photos are on alto5-alto-media.s3.amazonaws.com)
      { protocol: 'https', hostname: '**.s3.amazonaws.com' },
      { protocol: 'https', hostname: '**.vebra.com' },
      { protocol: 'https', hostname: '**.jupix.co.uk' },
    ],
  },
});

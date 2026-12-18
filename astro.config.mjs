// @ts-check
import { defineConfig } from 'astro/config';
import { rm } from 'node:fs/promises';

// Removes dev-only pages (src/pages/dev/) from production builds.
const dropDevPages = {
  name: 'drop-dev-pages',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      await rm(new URL('dev/', dir), { recursive: true, force: true });
    },
  },
};

export default defineConfig({
  site: 'https://locallettingexpert.com',
  // The live WordPress site uses trailing slashes; keep URLs identical.
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [dropDevPages],
  // Listing photos from the Alto feed are downloaded and resized at build time.
  image: {
    remotePatterns: [
      { protocol: 'https', hostname: '**.portalimages.com' },
      { protocol: 'https', hostname: 'alto-live.s3.amazonaws.com' },
      { protocol: 'https', hostname: '**.vebra.com' },
      { protocol: 'https', hostname: '**.jupix.co.uk' },
    ],
  },
});

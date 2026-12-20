import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = process.argv[2] || 'dist';
const required = [
  'index.html',
  'manifest.webmanifest',
  'sw.js',
  'sw-precache.json',
  'icon.svg',
  'icon-192.png',
  'icon-512.png',
];

const readJson = (file) => JSON.parse(readFileSync(join(dist, file), 'utf8').replace(/^\uFEFF/, ''));

const missing = required.filter((file) => !existsSync(join(dist, file)));
if (missing.length) {
  console.error(`PWA check failed; missing: ${missing.join(', ')}`);
  process.exit(1);
}

const manifest = readJson('manifest.webmanifest');
const requiredManifest = ['name', 'short_name', 'start_url', 'scope', 'display', 'icons'];
const invalid = requiredManifest.filter((key) => manifest[key] === undefined);
const iconSizes = (manifest.icons || []).map((icon) => icon.sizes);
if (!iconSizes.includes('192x192') || !iconSizes.includes('512x512')) invalid.push('icons(192/512)');
if (invalid.length) {
  console.error(`PWA manifest check failed; invalid: ${invalid.join(', ')}`);
  process.exit(1);
}

const precache = readJson('sw-precache.json');
if (!Array.isArray(precache.assets) || precache.assets.length < 8 || !precache.version) {
  console.error('PWA precache manifest is incomplete.');
  process.exit(1);
}

const sw = readFileSync(join(dist, 'sw.js'), 'utf8').replace(/^\uFEFF/, '');
if (!sw.includes(`BUILD_VERSION = '${precache.version}'`)) {
  console.error('PWA service worker is not versioned with the precache manifest.');
  process.exit(1);
}

const html = readFileSync(join(dist, 'index.html'), 'utf8');
const htmlErrors = [];
if (!/rel=["']manifest["']/.test(html)) htmlErrors.push('manifest link');
if (!/\.\/assets\//.test(html)) htmlErrors.push('relative asset URLs');
if (htmlErrors.length) {
  console.error(`PWA HTML check failed; missing: ${htmlErrors.join(', ')}`);
  process.exit(1);
}

console.log(`PWA check passed: ${precache.assets.length} precached URLs, version ${precache.version}`);

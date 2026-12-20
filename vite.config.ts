import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import type { NormalizedOutputOptions, OutputBundle } from 'rollup'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** Emits the precache list and a versioned service worker for reliable updates. */
function precacheManifest(): Plugin {
  return {
    name: 'roomix-precache-manifest',
    apply: 'build',
    generateBundle(_options: NormalizedOutputOptions, bundle: OutputBundle) {
      const bundleAssets = Object.keys(bundle)
        .filter((file) => !file.endsWith('.map') && file !== 'sw-precache.json')
        .map((file) => `./${file}`);
      const assets = [
        './',
        './index.html',
        './manifest.webmanifest',
        './sw.js',
        './icon.svg',
        './icon-192.png',
        './icon-512.png',
        ...bundleAssets,
      ];
      const unique = Array.from(new Set(assets));
      const hash = createHash('sha256');
      for (const asset of unique) {
        const file = asset.replace(/^\.\//, '');
        const output = bundle[file];
        const content = output ? ('source' in output ? String(output.source) : output.code) : '';
        hash.update(`${file}\n${content}\n`);
      }
      const staticFiles = ['manifest.webmanifest', 'sw.template.js', 'icon.svg', 'icon-192.png', 'icon-512.png'];
      for (const file of staticFiles) {
        const path = join('public', file);
        if (existsSync(path)) hash.update(`${file}\n${readFileSync(path).toString('base64')}\n`);
      }
      const version = `roomix3d-${hash.digest('hex').slice(0, 12)}`;
      this.emitFile({
        type: 'asset',
        fileName: 'sw-precache.json',
        source: JSON.stringify({ version, assets: unique }, null, 2),
      });

      const templatePath = join('public', 'sw.template.js');
      if (!existsSync(templatePath)) throw new Error('Missing public/sw.template.js');
      const worker = readFileSync(templatePath, 'utf8').replace('__ROOMIX_VERSION__', version);
      if (worker.includes('__ROOMIX_VERSION__')) throw new Error('Service worker version placeholder was not replaced');
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: worker });
    },
  };
}

export default defineConfig({
  // Relative URLs keep the PWA working from any HTTPS path (including GitHub Pages).
  base: './',
  plugins: [react(), tailwindcss(), precacheManifest()],
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/three') || id.includes('@react-three')) return 'three'
          if (id.includes('node_modules/react') || id.includes('node_modules/zustand')) return 'react'
        },
      },
    },
  },
})

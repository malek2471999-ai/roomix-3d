import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import type { NormalizedOutputOptions, OutputBundle } from 'rollup'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** Emits the exact production asset list consumed by the service worker. */
function precacheManifest(): Plugin {
  return {
    name: 'roomix-precache-manifest',
    apply: 'build',
    generateBundle(_options: NormalizedOutputOptions, bundle: OutputBundle) {
      const assets = [
        '/',
        '/index.html',
        '/manifest.webmanifest',
        '/icon.svg',
        '/icon-192.png',
        '/icon-512.png',
        ...Object.keys(bundle)
          .filter((file) => !file.endsWith('.map') && file !== 'sw-precache.json')
          .map((file) => `/${file}`),
      ];
      this.emitFile({
        type: 'asset',
        fileName: 'sw-precache.json',
        source: JSON.stringify(Array.from(new Set(assets)), null, 2),
      });
    },
  };
}

export default defineConfig({
  // Absolute /assets paths work for web hosting, but Electron loads index.html
  // from file:// and must resolve assets relative to the packaged dist folder.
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

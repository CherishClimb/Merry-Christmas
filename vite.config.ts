import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Relative base: the same build works at a domain root or in any GitHub Pages sub-directory.
export default defineConfig({
  base: './',
  plugins: [react(), VitePWA({
    registerType: 'prompt', // never swap versions in the middle of a party
    manifest: {
      name: '独角兽圣诞派对 · Unicorn Christmas Party', short_name: '独角兽派对', lang: 'zh-CN',
      description: '一点魔法，满屋欢笑。 A little magic, a lot of laughter.',
      start_url: './', scope: './', id: './', display: 'standalone', orientation: 'any', background_color: '#0b1240', theme_color: '#0b1240', categories: ['games', 'entertainment'],
      icons: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
    },
    workbox: { globPatterns: ['**/*.{js,css,html,png,webp,woff2,mp3}'], navigateFallback: 'index.html', cleanupOutdatedCaches: true, maximumFileSizeToCacheInBytes: 4_000_000 },
  })],
});

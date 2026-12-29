import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Builds to plain relative files, so dist/ can be opened from any static host or folder.
const plainScript = { name: 'plain-script', enforce: 'post', transformIndexHtml: h => {
  const tag = h.match(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/);
  return tag ? h.replace(tag[0], '').replace(/ crossorigin/g, '').replace('</body>', `<script src="${tag[1]}"></script>\n</body>`) : h;
} };
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), plainScript],
  build: { minify: false, assetsInlineLimit: 200000, modulePreload: false, rollupOptions: { output: { format: 'iife', entryFileNames: 'app.js', assetFileNames: 'app[extname]' } } }
});

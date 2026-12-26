import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Strips untouched source-only GLBs & raw portrait JPEG from production `dist/`
 * while preserving them untouched inside `public/models/`.
 * Keeps Azure Static Web Apps production bundle lean (~11 MB instead of ~110 MB).
 */
function excludeSourceAssetsPlugin(): Plugin {
  return {
    name: 'exclude-source-assets',
    closeBundle() {
      const distModels = path.resolve('dist/models');
      if (fs.existsSync(distModels)) {
        for (const entry of fs.readdirSync(distModels, { withFileTypes: true })) {
          if (entry.isFile() && entry.name.endsWith('.glb')) {
            fs.rmSync(path.join(distModels, entry.name), { force: true });
          }
          if (entry.isDirectory() && entry.name === 'images') {
            fs.rmSync(path.join(distModels, entry.name), { recursive: true, force: true });
          }
        }
      }
    },
  };
}

export default defineConfig({
  base: '/',
  plugins: [react(), excludeSourceAssetsPlugin()],
  server: {
    port: 5173,
    host: true,
    watch: {
      ignored: ['**/public/**'],
    },
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          r3f: ['@react-three/fiber', '@react-three/drei', '@react-three/postprocessing', 'postprocessing'],
          gsap: ['gsap'],
        },
      },
    },
  },
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build` -> dist/ (static site). `npm run build:single` -> dist-single/index.html (one file, works offline).
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: {
    outDir: mode === 'single' ? 'dist-single' : 'dist', chunkSizeWarningLimit: 2500, reportCompressedSize: false,
    /* Libraries in their own files: they change rarely, so browsers keep them cached across deploys. */
    rollupOptions: mode === 'single' ? {} : { output: { manualChunks(id) {
      if (!id.includes('node_modules')) return;
      if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react';
      if (/node_modules\/lucide-react\//.test(id)) return 'icons';
      if (/node_modules\/(recharts|recharts-scale|d3-[a-z-]+|victory-vendor|internmap|decimal\.js-light|lodash|react-smooth|eventemitter3|tiny-invariant|clsx|fast-equals|react-is|prop-types|dom-helpers|react-transition-group)\//.test(id)) return 'charts';
    } } },
  },
}));

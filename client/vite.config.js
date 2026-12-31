
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      mermaid: path.resolve(__dirname, './node_modules/mermaid/dist/mermaid.esm.min.mjs'),
    },
    dedupe: ['react', 'react-dom'],
  },
  optimizeDeps: {
    exclude: ['mermaid'],
  },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    sourcemap: false,
    reportCompressedSize: false,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (/[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(id)) return 'vendor-react';
          if (/[\\/]@?firebase[\\/]auth/.test(id)) return 'vendor-firebase-auth';
          if (/[\\/]@?firebase[\\/]firestore/.test(id)) return 'vendor-firebase-firestore';
          if (/[\\/]@?firebase[\\/]database/.test(id)) return 'vendor-firebase-rtdb';
          if (/[\\/](firebase|@firebase)[\\/]/.test(id)) return 'vendor-firebase-core';
          if (/[\\/]framer-motion[\\/]/.test(id)) return 'vendor-motion';
          if (/[\\/](lucide-react|@tabler[\\/]icons-react)[\\/]/.test(id)) return 'vendor-icons';
          if (/[\\/](recharts|d3-[^\\/]+)[\\/]/.test(id)) return 'vendor-charts';
          if (/[\\/](zustand|axios|i18next|react-i18next|zod)[\\/]/.test(id)) return 'vendor-core';
          if (/[\\/]katex[\\/]/.test(id)) return 'vendor-katex';
          if (/[\\/]pdfjs-dist[\\/]/.test(id)) return 'vendor-pdf';
          if (/[\\/]@monaco-editor[\\/]/.test(id)) return 'vendor-monaco';
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    },
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:5000',
        changeOrigin: true,
        ws: true,
        timeout: 180000,
        proxyTimeout: 180000,
        configure: (proxy) => {
          proxy.on('error', (_err, _req, res) => {
            if (res && !res.headersSent && typeof res.writeHead === 'function') {
              res.writeHead(503, { 'Content-Type': 'application/json' });
              res.end(
                JSON.stringify({
                  success: false,
                  error: {
                    code: 'BACKEND_UNREACHABLE',
                    message: 'SkillVerse AI server is unavailable. Start the API server and try again.',
                  },
                })
              );
            }
          });
        },
      },
    },
  },
});

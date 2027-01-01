import playgamaBridge from '@playgama/bridge/vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: process.env.VITE_BASE_PATH || '/',
    // Never publish Vite source maps in production: browser-delivered bundles
    // remain inspectable, but this avoids shipping original source mappings.
    build: {
      sourcemap: false,
      outDir: process.env.VITE_OUT_DIR || 'dist',
      ...(process.env.VITE_SINGLE_BUNDLE === 'true'
        ? {
            rolldownOptions: {
              output: {
                codeSplitting: false as const,
              },
            },
          }
        : {}),
    },
    plugins: [
      ...(process.env.VITE_ANDROID_BUILD !== 'true' ? [playgamaBridge({ mode: 'local' })] : []),
      react(),
      tailwindcss(),
      // Copies only runtime-used src/assets files into the build output so
      // asset URLs resolved via resolveAssetUrl still work in production
      // without leaking unused raw source JPGs or dev manifests.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const outDirName = process.env.VITE_OUT_DIR || 'dist';
          const distDir = path.resolve(import.meta.dirname, outDirName);
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {
              recursive: true,
              force: true,
              filter: (srcPath: string): boolean => {
                const rel = path.relative(srcAssets, srcPath).replace(/\\/g, '/');
                if (/^images\/(boss_|bubble_king_).+\.jpg$/i.test(rel)) {
                  return false;
                }
                if (rel === 'sprites/boss-manifest-100.json') {
                  return false;
                }
                return true;
              },
            });
          }
        },
      },
      {
        name: 'playgama-host-csp',
        apply: 'build',
        transformIndexHtml(html: string): string {
          if (process.env.VITE_PLAYGAMA_BUILD !== 'true') {
            return html;
          }
          // Playgama and its partner portals inject their own HTTP CSP headers and
          // dynamic ad/bridge scripts; a static meta CSP blocks platform bridges.
          return html.replace(/^\s*<meta\s+http-equiv=["']Content-Security-Policy["'][^>]*>\r?\n?/im, '');
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env VAR.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

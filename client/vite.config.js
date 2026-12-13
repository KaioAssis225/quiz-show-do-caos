import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { brotliCompressSync, gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { defineConfig, searchForWorkspaceRoot } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'precompress-assets',
      apply: 'build',
      enforce: 'post',
      // Compress only after Vite has resolved dynamic import preload dependencies.
      writeBundle({ dir }, bundle) {
        for (const file of Object.values(bundle)) {
          if (!/\.(js|css)$/.test(file.fileName)) continue;
          const content = file.type === 'chunk' ? file.code : file.source;
          if (content.length < 1024) continue;
          for (const [ext, compress] of [['br', brotliCompressSync], ['gz', gzipSync]]) {
            writeFileSync(join(dir, file.fileName + '.' + ext), compress(content));
          }
        }
      }
    }
  ],
  server: {
    port: 5173,
    fs: {
      allow: [
        searchForWorkspaceRoot(process.cwd()),
        fileURLToPath(new URL('../shared', import.meta.url)),
        fileURLToPath(new URL('../identidade-visual-chefoes', import.meta.url)),
        fileURLToPath(new URL('../identidade-auditiva-projeto/chefoes-vozes', import.meta.url))
      ]
    },
    proxy: {
      '/socket.io': {
        target: 'http://localhost:3001',
        ws: true
      },
      '/api': {
        target: 'http://localhost:3001'
      }
    }
  }
});

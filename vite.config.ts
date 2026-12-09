import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Serves the standalone /pyq question database directly from C:\mathapti\pyq
 * in dev mode and copies it to dist/pyq during production build.
 */
function serveAndCopyPyqDatabase(): Plugin {
  const pyqRoot = path.resolve(__dirname, 'pyq');

  const mimeTypes: Record<string, string> = {
    '.json': 'application/json; charset=utf-8',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.md': 'text/markdown; charset=utf-8',
  };

  return {
    name: 'serve-and-copy-pyq',
    configureServer(server) {
      server.middlewares.use('/pyq', (req, res, next) => {
        const cleanUrl = (req.url || '/').split('?')[0];
        const safeRel = path.normalize(cleanUrl).replace(/^(\.\.[/\\])+/, '');
        const filePath = path.join(pyqRoot, safeRel);
        if (!filePath.startsWith(pyqRoot) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          return next();
        }
        const ext = path.extname(filePath).toLowerCase();
        res.setHeader('Content-Type', mimeTypes[ext] || 'application/octet-stream');
        fs.createReadStream(filePath).pipe(res);
      });
    },
    closeBundle() {
      const distPyq = path.resolve(__dirname, 'dist', 'pyq');
      if (fs.existsSync(pyqRoot)) {
        fs.cpSync(pyqRoot, distPyq, { recursive: true });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), serveAndCopyPyqDatabase()],
});

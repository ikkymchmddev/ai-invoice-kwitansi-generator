import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Middleware lokal khusus Vite dev server agar endpoint /api/generate-invoice
 * dapat langsung dijalankan dengan `npm run dev` tanpa wajib menjalankan `vercel dev`.
 * GEMINI_API_KEY hanya dibaca di sisi server Node, tidak pernah dikirim ke browser.
 */
function localApiMiddleware(mode) {
  return {
    name: 'local-vercel-api-middleware',
    configureServer(server) {
      const env = loadEnv(mode, process.cwd(), '');
      if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
        process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
      }
      if (env.GEMINI_MODEL && !process.env.GEMINI_MODEL) {
        process.env.GEMINI_MODEL = env.GEMINI_MODEL;
      }

      server.middlewares.use('/api/generate-invoice', async (req, res, next) => {
        try {
          const mod = await import('./api/generate-invoice.js');
          const handler = mod.default;

          // Lengkapi helper bergaya Vercel Functions di atas http.ServerResponse standar
          const adaptedRes = res;
          adaptedRes.status = (statusCode) => {
            res.statusCode = statusCode;
            return adaptedRes;
          };
          adaptedRes.json = (payload) => {
            if (!res.headersSent) {
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
            }
            res.end(JSON.stringify(payload));
            return adaptedRes;
          };

          await handler(req, adaptedRes);
        } catch (err) {
          console.error('[vite-api-middleware] Error:', err?.message || err);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(
              JSON.stringify({
                success: false,
                code: 'LOCAL_SERVER_ERROR',
                error: 'Terjadi kesalahan pada middleware lokal /api/generate-invoice.',
              })
            );
          } else {
            next(err);
          }
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), localApiMiddleware(mode)],
  build: {
    outDir: 'dist',
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          pdf: ['jspdf', 'jspdf-autotable'],
          xlsx: ['xlsx'],
        },
      },
    },
  },
}));

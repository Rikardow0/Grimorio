import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { createServer as createViteServer } from 'vite';
import { analyzeSpreadsheetWithGemini, AiServiceError } from './src/server/ai-excel';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiReady: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ),
    });
  });

  app.post('/api/ai/analyze-excel', async (req, res) => {
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const result = await analyzeSpreadsheetWithGemini(body);
      res.json({ ok: true, ...result });
    } catch (err) {
      if (err instanceof AiServiceError) {
        res.status(err.status).json({ ok: false, error: err.message });
        return;
      }
      console.error('[api/ai/analyze-excel] unexpected error:', err);
      res.status(500).json({
        ok: false,
        error: 'Ocurrió un error interno al analizar el archivo de Excel.',
      });
    }
  });

  // Catch malformed JSON or oversized payload cleanly
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (err && typeof err === 'object' && 'status' in err) {
        const status = Number((err as { status?: number }).status) || 400;
        if (status === 413) {
          res.status(413).json({
            ok: false,
            error: 'El archivo excede el tamaño máximo permitido (5 MB).',
          });
          return;
        }
        res.status(status).json({ ok: false, error: 'Solicitud JSON inválida.' });
        return;
      }
      next(err);
    }
  );

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ ok: false, error: 'Ruta API no encontrada.' });
        return;
      }
      const idx = path.join(distDir, 'index.html');
      if (fs.existsSync(idx)) {
        res.sendFile(idx);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Grimorio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Grimorio server:', err);
  process.exit(1);
});

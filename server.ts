import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  handleAnalyzeSession,
  handleRescheduleAdvice,
  handleTimeRequest,
  handleTrainerChat,
  handleWeeklyReport,
} from './api/_lib/handlers.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

// Mount shared API handlers (same logic used by Vercel Serverless Functions in /api/*)
app.all('/api/time', (req, res) => {
  void handleTimeRequest(req, res);
});
app.all('/api/ai/trainer-chat', (req, res) => {
  void handleTrainerChat(req, res);
});
app.all('/api/ai/analyze-session', (req, res) => {
  void handleAnalyzeSession(req, res);
});
app.all('/api/ai/weekly-report', (req, res) => {
  void handleWeeklyReport(req, res);
});
app.all('/api/ai/reschedule-advice', (req, res) => {
  void handleRescheduleAdvice(req, res);
});

// Return JSON 404 for unknown API endpoints instead of SPA HTML fallback
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`B GYM server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();

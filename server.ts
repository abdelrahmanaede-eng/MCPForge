import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createApiApp } from './src/server/app';
import { logEvent } from './src/server/logger';

const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';
const IS_PROD = process.env.NODE_ENV === 'production';

const app = createApiApp();

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, HOST, () => {
    logEvent('info', `MCPForge server listening on http://${HOST}:${PORT}`, {
      mode: IS_PROD ? 'production' : 'development',
    });
  });
}

startServer().catch((err) => {
  logEvent('error', 'Failed to start MCPForge server', {
    error: (err as Error).message,
  });
  process.exit(1);
});

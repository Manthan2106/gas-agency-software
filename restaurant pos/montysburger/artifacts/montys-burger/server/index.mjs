import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createHttpServer } from 'node:http';
import { createApp } from './app.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT || 5000);
if (!Number.isInteger(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${process.env.PORT}"`);
}
const app = createApp();
const server = createHttpServer(app);
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(root, 'dist'), { index: false, maxAge: '1h' }));
  app.get('/{*path}', (_req, res) => res.set('Cache-Control', 'no-cache').sendFile(path.join(root, 'dist/index.html')));
} else {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: { middlewareMode: true, hmr: { server }, host: '0.0.0.0', port, allowedHosts: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
}
server.listen(port, '0.0.0.0', () => console.info(`Montys Burger web and content API listening on port ${port}`));

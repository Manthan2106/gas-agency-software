import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';

// Development-only: source archives are never copied into the published site.
export function handoffDownload(): Plugin {
  return {
    name: 'development-handoff-download',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split('?')[0];
        if (path !== '/__handoff' && path !== '/__handoff/' && path !== '/__handoff/download') return next();
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          res.writeHead(405, { Allow: 'GET, HEAD' });
          res.end('Method not allowed.');
          return;
        }
        const filename = 'montys-burger-complete.zip';
        const file = resolve(server.config.root, 'handoff', filename);
        try {
          const info = await stat(file);
          res.setHeader('Cache-Control', 'no-store');
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.setHeader('X-Robots-Tag', 'noindex, nofollow');
          if (path === '/__handoff/download') {
            res.setHeader('Content-Type', 'application/zip');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.setHeader('Content-Length', info.size);
            if (req.method === 'HEAD') return res.end();
            const stream = createReadStream(file);
            stream.on('error', () => res.destroy());
            res.on('close', () => stream.destroy());
            stream.pipe(res);
            return;
          }
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          if (req.method === 'HEAD') return res.end();
          res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Download the complete Monty's Burger project</title><style>
            *{box-sizing:border-box}body{margin:0;padding:24px;background:#f5edd4;color:#321019;font:16px/1.6 system-ui,sans-serif;min-height:100vh;display:grid;place-items:center}main{width:min(100%,620px);padding:clamp(24px,5vw,48px);background:#fffaf0;border:1px solid #dfd0ae;border-radius:16px}small{font-weight:700;letter-spacing:.12em;color:#795522}h1{font:700 clamp(28px,6vw,42px)/1.15 Georgia,serif;margin:16px 0}p{color:#665746}a{display:inline-block;padding:16px 24px;background:#5c1a2e;color:#fff;text-decoration:none;border-radius:8px;font-weight:700;margin:14px 0}a:focus-visible{outline:3px solid #e8a020;outline-offset:4px}code{overflow-wrap:anywhere;font-size:13px}footer{font-size:13px;color:#796b58;margin-top:20px}
          </style></head><body><main><small>FULL PROJECT HANDOFF</small><h1>Monty's Burger<br>Complete project ZIP</h1><p>Includes the current website and demo flows, customer receipts and final bills, Owner invoice history/settings, Manager bill actions, source code, assets, project documentation, tests, and finished showcase videos.</p><p><code>${filename}</code><br><strong>${(info.size / 1024 / 1024).toFixed(1)} MB</strong></p><a href="/__handoff/download" download="${filename}">Download complete ZIP</a><footer>Extract the ZIP, run <code>npm ci</code>, then <code>npm run dev</code>. Secrets, installed dependencies, caches, old ZIP files, and temporary video renders are excluded. The development download is not included in the production site.</footer></main></body></html>`);
        } catch {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('The handoff archive is not available. Run python3 scripts/package-handoff.py to create it.');
        }
      });
    },
  };
}
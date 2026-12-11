import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { handoffDownload } from './scripts/handoff-download';

const port = Number(process.env.PORT || 5000);
const base = process.env.BASE_PATH || '/';

if (!Number.isInteger(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${process.env.PORT}"`);
}

export default defineConfig({
  base,
  plugins: [react(), handoffDownload()],
  server: { host: '0.0.0.0', port, allowedHosts: true },
});
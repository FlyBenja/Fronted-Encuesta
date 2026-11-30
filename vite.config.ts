import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const raw = env.VITE_API_URL?.trim();
  if (command === 'build' && mode === 'production') {
    if (!raw) throw new Error('VITE_API_URL no configurada. Definí la URL HTTPS de Render en Netlify.');
    const url = new URL(raw);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || !['','/','/api','/api/'].includes(url.pathname)) throw new Error('VITE_API_URL debe ser una URL HTTPS válida de la API.');
  }
  return { plugins: [react()], server: { port: 5173, strictPort: true, proxy: { '/api': { target: 'http://127.0.0.1:4000', changeOrigin: false } } } };
});

const raw = import.meta.env.VITE_API_URL?.trim();
if (import.meta.env.PROD && (!raw || !raw.startsWith('https://'))) throw new Error('Configurá VITE_API_URL con la URL HTTPS de Render.');
export const API_BASE_URL = raw ? `${raw.replace(/\/+$/, '').replace(/\/api$/, '')}/api` : '/api';

import { API_BASE_URL } from '../config/api';
// JWT por pestaña: sobrevive F5, se elimina al cerrar sesión o recibir 401.
const TOKEN_KEY = 'pulso.admin.jwt.v2';
function restoreToken(): string | null { try { return sessionStorage.getItem(TOKEN_KEY); } catch { return null; } }
let accessToken: string | null = restoreToken();
export const setToken = (token: string | null) => { accessToken = token; try { if (token) sessionStorage.setItem(TOKEN_KEY, token); else sessionStorage.removeItem(TOKEN_KEY); } catch { /* almacenamiento no disponible */ } };
export const hasToken = () => accessToken !== null;
export class ApiError extends Error { constructor(message: string, public status: number) { super(message); } }
export async function api<T>(url: string, options?: RequestInit): Promise<T> {
  let response: Response;
  const headers = new Headers(options?.headers);
  if (options?.body) headers.set('Content-Type', 'application/json');
  const protectedRoute = url.startsWith('/admin/') && !['/admin/login', '/admin/token'].includes(url);
  if (protectedRoute && accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  try {
    response = await fetch(`${API_BASE_URL}${url}`, { ...options, credentials: 'omit', headers, cache: 'no-store' });
  } catch { throw new Error('No se pudo conectar con el servidor. Revisá tu conexión o intentá más tarde.'); }
  if (protectedRoute && response.status === 401) setToken(null);
  let json: unknown;
  try { json = await response.json(); } catch {
    throw new ApiError('El servidor no devolvió una respuesta de la API. Puede estar iniciando; intentá de nuevo.', response.status);
  }
  if (!response.ok) {
    if (protectedRoute && response.status === 401) setToken(null);
    const payload = json && typeof json === 'object' ? json as { error?: string } : {};
    if ([502,503,504].includes(response.status)) throw new ApiError('El servidor todavía no está disponible. Intentá nuevamente en unos momentos.', response.status);
    throw new ApiError(payload.error || `Error HTTP ${response.status}`, response.status);
  }
  return json as T;
}

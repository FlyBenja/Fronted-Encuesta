import type { Candidate, Stats, SurveyPayload, ContactData } from '../types';
import { api, setToken } from './http';
export const getCandidates = async () => {
  const result = await api<Candidate[]>('/candidates');
  if (!Array.isArray(result)) throw new Error('La API no devolvió un listado válido.');
  return result;
};
export const submitSurvey = (body: SurveyPayload) => api<{ message: string }>('/survey', { method: 'POST', body: JSON.stringify(body) });
export const submitContact = (body: { department: string; municipality: string; consentContact: true; contact: ContactData }) => api<{message: string}>('/contacts', {method:'POST', body:JSON.stringify(body)});
export async function login(username: string, password: string) {
  const response = await api<{ username: string; token: string }>('/admin/login', { method: 'POST', body: JSON.stringify({ username, password }) });
  setToken(response.token); return response;
}
export async function logout() {
  try { return await api<{ ok: boolean }>('/admin/logout', { method: 'POST' }); }
  finally { setToken(null); }
}
export const me = () => api<{ username: string }>('/admin/me');
export const getAdminCandidates = () => api<Candidate[]>('/admin/candidates');
export const addCandidate = (name: string) => api<Candidate>('/admin/candidates', { method: 'POST', body: JSON.stringify({ name }) });
export const setActive = (id: number, active: boolean) => api<Candidate>(`/admin/candidates/${id}`, { method: 'PATCH', body: JSON.stringify({ active }) });
export const getStats = (filters: { department: string; municipality: string; candidateId: string }) => {
  const params = new URLSearchParams();
  if (filters.department) params.set('department', filters.department);
  if (filters.municipality) params.set('municipality', filters.municipality);
  if (filters.candidateId) params.set('candidateId', filters.candidateId);
  return api<Stats>(`/admin/stats?${params}`);
};

export const renameCandidate = (id: number, name: string) => api<Candidate>(`/admin/candidates/${id}`, { method: 'PUT', body: JSON.stringify({ name }) });
export const deleteCandidate = (id: number) => api<{ok: boolean}>(`/admin/candidates/${id}`, { method: 'DELETE' });

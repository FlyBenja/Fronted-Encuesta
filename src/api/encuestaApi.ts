import type { Candidate, Stats, SurveyPayload, ContactPayload } from '../types';
import { api, setToken } from './http';
export const getCandidates = async () => {
  const result = await api<Candidate[]>('/candidates');
  if (!Array.isArray(result)) throw new Error('La API no devolvió un listado válido.');
  return result;
};
export const submitSurvey = (body: SurveyPayload) => api<{ message: string }>('/survey', { method: 'POST', body: JSON.stringify(body) });
export const submitContact = (body: ContactPayload) => api<{message: string}>('/contacts', {method:'POST', body:JSON.stringify(body)});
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
export const getStats = (filters: { candidateId: string }) => {
  const params = new URLSearchParams();
  if (filters.candidateId) params.set('candidateId', filters.candidateId);
  return api<Stats>(`/admin/stats?${params}`);
};

export const renameCandidate = (id: number, name: string) => api<Candidate>(`/admin/candidates/${id}`, { method: 'PUT', body: JSON.stringify({ name }) });
export const deleteCandidate = (id: number) => api<{ok: boolean}>(`/admin/candidates/${id}`, { method: 'DELETE' });


export const getTerritories = () => api<import('../types').TerritoryStats>('/admin/territories');

export const getNeighborhoods = () => api<import('../types').Neighborhood[]>('/neighborhoods');
export const getAdminNeighborhoods = () => api<import('../types').Neighborhood[]>('/admin/neighborhoods');
export const getMunicipalities = () => api<import('../types').Municipality[]>('/admin/municipalities');
export const addNeighborhood = (body:{department:string;municipality:string;name:string}) => api<import('../types').Neighborhood>('/admin/neighborhoods',{method:'POST',body:JSON.stringify(body)});
export const setNeighborhoodActive = (id:number,active:boolean) => api<import('../types').Neighborhood>(`/admin/neighborhoods/${id}`,{method:'PATCH',body:JSON.stringify({active})});

export const getPublicMunicipalities = () => api<import('../types').Municipality[]>('/municipalities');

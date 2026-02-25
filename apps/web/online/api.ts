const API_BASE = (import.meta as any).env?.VITE_API_BASE || 'http://localhost:3000/api';

export function getToken() { return localStorage.getItem('accessToken') || ''; }
export function setTokens(accessToken: string, refreshToken: string) {
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('refreshToken', refreshToken);
}
export function clearTokens() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
}

async function request(path: string, opts: RequestInit = {}) {
  const headers: any = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { ...opts, headers });
  const txt = await res.text();
  const data = txt ? JSON.parse(txt) : null;
  if (!res.ok) throw new Error((data && (data.message || data.error)) || `HTTP ${res.status}`);
  return data;
}

export const api = {
  login: (email: string, password: string) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  me: () => request('/users/me'),
  // admin
  adminUsers: () => request('/admin/users'),
  adminOrgs: () => request('/admin/orgs'),
  adminCreateUser: (payload: any) => request('/admin/users', { method: 'POST', body: JSON.stringify(payload) }),
  adminAddMembership: (payload: any) => request('/admin/memberships', { method: 'POST', body: JSON.stringify(payload) }),
  // region CRUD
  createSeason: (payload: any) => request('/seasons', { method: 'POST', body: JSON.stringify(payload) }),
  createCompetition: (payload: any) => request('/competitions', { method: 'POST', body: JSON.stringify(payload) }),
  createGroup: (payload: any) => request('/groups', { method: 'POST', body: JSON.stringify(payload) }),
  createClub: (payload: any) => request('/clubs', { method: 'POST', body: JSON.stringify(payload) }),
  createTeam: (payload: any) => request('/teams', { method: 'POST', body: JSON.stringify(payload) }),
  createMatch: (payload: any) => request('/matches', { method: 'POST', body: JSON.stringify(payload) }),
  listMatches: (competitionId: string) => request(`/matches?competitionId=${encodeURIComponent(competitionId)}`, { method: 'GET' }),
  submitResult: (payload: any) => request('/matches/result', { method: 'POST', body: JSON.stringify(payload) }),
  standings: (groupId: string) => request(`/standings?groupId=${encodeURIComponent(groupId)}`, { method: 'GET' }),
  publicCompetitions: () => request('/public/competitions', { method: 'GET' }),
};

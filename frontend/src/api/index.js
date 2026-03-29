/**
 * Axios API client with JWT interceptors.
 * Automatically attaches tokens and handles 401 refresh.
 */
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

// Attach access token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 — try to refresh token once
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refresh = localStorage.getItem('refresh_token');
        if (!refresh) throw new Error('No refresh token');
        const { data } = await axios.post(`${API_BASE}/auth/token/refresh/`, { refresh });
        localStorage.setItem('access_token', data.access);
        original.headers.Authorization = `Bearer ${data.access}`;
        return api(original);
      } catch {
        localStorage.clear();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ─── Auth ───────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register/', data),
  login: (data) => api.post('/auth/login/', data),
  logout: (refresh) => api.post('/auth/logout/', { refresh }),
  getProfile: () => api.get('/auth/profile/'),
  updateProfile: (data) => api.patch('/auth/profile/', data),
  changePassword: (data) => api.post('/auth/change-password/', data),
  listUsers: (params) => api.get('/auth/users/', { params }),
};

// ─── Projects ───────────────────────────────────────────
export const projectsAPI = {
  list: (params) => api.get('/projects/', { params }),
  get: (id) => api.get(`/projects/${id}/`),
  create: (data) => api.post('/projects/', data),
  update: (id, data) => api.patch(`/projects/${id}/`, data),
  delete: (id) => api.delete(`/projects/${id}/`),
  stats: (id) => api.get(`/projects/${id}/stats/`),
  dashboardSummary: () => api.get('/projects/dashboard-summary/'),
};

// ─── Tasks ──────────────────────────────────────────────
export const tasksAPI = {
  list: (params) => api.get('/tasks/', { params }),
  get: (id) => api.get(`/tasks/${id}/`),
  create: (data) => api.post('/tasks/', data),
  update: (id, data) => api.patch(`/tasks/${id}/`, data),
  delete: (id) => api.delete(`/tasks/${id}/`),
  updateStatus: (id, status) => api.patch(`/tasks/${id}/update-status/`, { status }),
  myTasks: () => api.get('/tasks/my-tasks/'),
};

// ─── Chat ───────────────────────────────────────────────
export const chatAPI = {
  send: (data) => api.post('/chat/send/', data),
  history: (params) => api.get('/chat/history/', { params }),
  clear: (params) => api.delete('/chat/clear/', { params }),
  sessions: () => api.get('/chat/sessions/'),
  createSession: (data) => api.post('/chat/sessions/', data),
  exportPDF: (params) => api.get('/chat/export-pdf/', {
    params,
    responseType: 'blob',
  }),
};

export default api;

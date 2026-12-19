import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (axios.isCancel(error)) {
      return Promise.reject(error);
    }
    const status = error.response?.status;
    const data = error.response?.data || {};
    const detail = Array.isArray(data.errors) ? data.errors.join(', ') : '';
    const err = new Error(detail || data.message || error.message || 'API request failed');
    err.status = status;
    return Promise.reject(err);
  }
);

export const checkHealth = (signal) => apiClient.get('/health', { signal });

export const fetchIncidents = (params = {}, signal) => {
  const cleanParams = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      cleanParams[key] = value;
    }
  });
  return apiClient.get('/incidents', { params: cleanParams, signal });
};

export const fetchIncidentById = (id, signal) =>
  apiClient.get(`/incidents/${encodeURIComponent(id)}`, { signal });

export const createIncident = (payload) => apiClient.post('/incidents', payload);

export const updateIncident = (id, payload) =>
  apiClient.patch(`/incidents/${encodeURIComponent(id)}`, payload);

export const updateIncidentStatus = (id, payload) =>
  apiClient.patch(`/incidents/${encodeURIComponent(id)}/status`, payload);

export const assignIncidentEngineer = (id, payload) =>
  apiClient.patch(`/incidents/${encodeURIComponent(id)}/assign`, payload);

export const addIncidentNote = (id, payload) =>
  apiClient.post(`/incidents/${encodeURIComponent(id)}/notes`, payload);

export const deleteIncident = (id) =>
  apiClient.delete(`/incidents/${encodeURIComponent(id)}`);

export const fetchAnalytics = (signal) => apiClient.get('/analytics/overview', { signal });

export const fetchAnalyticsTrends = (days = 14, signal) =>
  apiClient.get('/analytics/trends', { params: { days }, signal });

export const fetchEngineers = (params = {}, signal) => {
  const cleanParams = {};
  if (params.activeStatus !== undefined && params.activeStatus !== '') {
    cleanParams.activeStatus = params.activeStatus;
  }
  return apiClient.get('/engineers', { params: cleanParams, signal });
};

export const createEngineer = (payload) => apiClient.post('/engineers', payload);

export const updateEngineer = (id, payload) =>
  apiClient.patch(`/engineers/${encodeURIComponent(id)}`, payload);

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const request = async (path, options = {}) => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = Array.isArray(data.errors) ? data.errors.join(', ') : '';
    const err = new Error(detail || data.message || `Request failed (${response.status})`);
    err.status = response.status;
    throw err;
  }
  return data;
};

export const checkHealth = () => request('/health');

export const fetchIncidents = (params = {}) => {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  });
  const qs = searchParams.toString();
  return request(`/incidents${qs ? `?${qs}` : ''}`);
};

export const fetchIncidentById = (id) => request(`/incidents/${encodeURIComponent(id)}`);

export const createIncident = (payload) =>
  request('/incidents', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateIncident = (id, payload) =>
  request(`/incidents/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const updateIncidentStatus = (id, payload) =>
  request(`/incidents/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const assignIncidentEngineer = (id, payload) =>
  request(`/incidents/${encodeURIComponent(id)}/assign`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const addIncidentNote = (id, payload) =>
  request(`/incidents/${encodeURIComponent(id)}/notes`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const deleteIncident = (id) =>
  request(`/incidents/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });

export const fetchAnalytics = () => request('/analytics/overview');

export const fetchAnalyticsTrends = (days = 14) =>
  request(`/analytics/trends?days=${encodeURIComponent(days)}`);

export const fetchEngineers = (params = {}) => {
  const searchParams = new URLSearchParams();
  if (params.activeStatus !== undefined && params.activeStatus !== '') {
    searchParams.set('activeStatus', String(params.activeStatus));
  }
  const qs = searchParams.toString();
  return request(`/engineers${qs ? `?${qs}` : ''}`);
};

export const createEngineer = (payload) =>
  request('/engineers', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateEngineer = (id, payload) =>
  request(`/engineers/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

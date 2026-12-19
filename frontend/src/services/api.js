const backendUrl = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const apiBaseUrl = `${backendUrl}/api`;

async function request(path, options = {}) {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
    ...options,
  });
  const result = await response.json().catch(() => ({}));

  if (!response.ok || result.success === false) {
    const error = new Error(result.message || 'The server could not complete the request.');
    error.status = response.status;
    error.errors = result.errors || {};
    throw error;
  }

  return result.data;
}

export function getPatients(filters = {}) {
  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value.trim()) query.set(key, value.trim());
  });
  const queryString = query.toString();
  return request(`/patients${queryString ? `?${queryString}` : ''}`);
}

export function getPatient(id) {
  return request(`/patients/${encodeURIComponent(id)}`);
}

export function getOptions() {
  return request('/options');
}

export function addPatient(patient) {
  return request('/patients', { method: 'POST', body: JSON.stringify(patient) });
}

export function updatePatient(id, patient) {
  return request(`/patients/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(patient) });
}

export function deletePatient(id) {
  return request(`/patients/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function dischargePatient(id) {
  return request(`/patients/${encodeURIComponent(id)}/discharge`, { method: 'PATCH' });
}


// Same-origin '/api' in production (Vercel serverless), localhost only in local dev
const API_BASE_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api');

const getAuthHeaders = (includeAuth = true) => {
  const token = includeAuth ? localStorage.getItem('token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

async function requestJson(endpoint, { method = 'GET', body, auth = true } = {}) {
  if (!API_BASE_URL) {
    throw new Error('Backend API URL is not configured (VITE_API_URL is missing).');
  }

  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers: getAuthHeaders(auth),
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });

  const data = await res.json().catch(() => ({}));
  return { httpStatus: res.status, ...data };
}

export const api = {
  // Auth
  login: (credentials) =>
    requestJson('/auth/login', { method: 'POST', body: credentials, auth: false }),

  getMe: () => requestJson('/auth/me'),

  // Visits
  getVisits: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return requestJson(`/visits${query ? `?${query}` : ''}`);
  },

  getActiveVisit: (employeeId) => requestJson(`/visits/active/${employeeId}`),

  checkInVisit: (visitData) =>
    requestJson('/visits/check-in', { method: 'POST', body: visitData }),

  checkOutVisit: (visitId, checkoutData) =>
    requestJson(`/visits/${visitId}/check-out`, { method: 'PUT', body: checkoutData }),

  // Employees
  getEmployees: () => requestJson('/employees'),

  addEmployee: (employeeData) =>
    requestJson('/employees', { method: 'POST', body: employeeData }),

  updateEmployee: (employeeId, employeeData) =>
    requestJson(`/employees/${employeeId}`, { method: 'PUT', body: employeeData }),

  toggleEmployeeStatus: (employeeId) =>
    requestJson(`/employees/${employeeId}/toggle-status`, { method: 'PUT' })
};

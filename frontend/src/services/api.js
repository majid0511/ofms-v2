import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

// Restore token from localStorage on page load
const token = localStorage.getItem('ofms_token');
if (token) api.defaults.headers['Authorization'] = `Bearer ${token}`;
const storedOrg = localStorage.getItem('ofms_current_org');
if (storedOrg) {
  try { api.defaults.headers['x-org-id'] = JSON.parse(storedOrg).id; } catch {}
}

// Auto logout on 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('ofms_token');
      localStorage.removeItem('ofms_user');
      localStorage.removeItem('ofms_current_org');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;

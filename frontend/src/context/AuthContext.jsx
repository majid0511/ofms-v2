import { createContext, useContext, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children, onOrgsLoaded }) => {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ofms_user')); } catch { return null; }
  });
  const [loading, setLoading] = useState(false);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      const { token, user: u, organizations } = data.data;
      localStorage.setItem('ofms_token', token);
      localStorage.setItem('ofms_user', JSON.stringify(u));
      api.defaults.headers['Authorization'] = `Bearer ${token}`;
      setUser(u);
      onOrgsLoaded?.(organizations || []);
      return { success: true, organizations };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Login gagal' };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('ofms_token');
    localStorage.removeItem('ofms_user');
    localStorage.removeItem('ofms_current_org');
    delete api.defaults.headers['Authorization'];
    delete api.defaults.headers['x-org-id'];
    setUser(null);
    onOrgsLoaded?.([]);
  };

  // Refresh user info from server (call after profile update)
  const refreshUser = async () => {
    try {
      const { data } = await api.get('/auth/me');
      const u = data.data;
      localStorage.setItem('ofms_user', JSON.stringify(u));
      setUser(u);
    } catch {}
  };

  const isSuperAdmin = () => !!user?.is_super_admin;

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser, isSuperAdmin }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

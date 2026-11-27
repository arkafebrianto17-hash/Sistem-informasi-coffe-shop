import { createContext, useContext, useEffect, useState } from 'react';
import {
  apiRequest,
  clearAuthStorage,
  getStoredUser,
  getToken,
  setAuthStorage,
} from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(Boolean(getToken()));

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    apiRequest('/api/auth/me')
      .then((res) => {
        setUser(res.user);
        setAuthStorage(token, res.user);
      })
      .catch(() => {
        clearAuthStorage();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(username, password) {
    const res = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { username, password },
    });
    setAuthStorage(res.token, res.user);
    setUser(res.user);
    return res.user;
  }

  async function registerPelanggan(nama, username, password) {
    const res = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: { nama, username, password },
    });
    setAuthStorage(res.token, res.user);
    setUser(res.user);
    return res.user;
  }

  function logout() {
    clearAuthStorage();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, registerPelanggan, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider');
  return ctx;
}

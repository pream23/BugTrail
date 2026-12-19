import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('bugtrail_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('bugtrail_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('bugtrail_token')));

  const clearAuth = useCallback(() => {
    localStorage.removeItem('bugtrail_token');
    localStorage.removeItem('bugtrail_user');
    setToken(null);
    setUser(null);
  }, []);

  const persistAuth = useCallback((nextToken, nextUser) => {
    localStorage.setItem('bugtrail_token', nextToken);
    localStorage.setItem('bugtrail_user', JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  useEffect(() => {
    const onUnauthorized = () => clearAuth();
    window.addEventListener('bugtrail:unauthorized', onUnauthorized);
    return () => window.removeEventListener('bugtrail:unauthorized', onUnauthorized);
  }, [clearAuth]);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    let active = true;
    api
      .get('/auth/me')
      .then((res) => {
        if (!active) return;
        setUser(res.data.user);
        localStorage.setItem('bugtrail_user', JSON.stringify(res.data.user));
      })
      .catch(() => {
        if (!active) return;
        clearAuth();
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, clearAuth]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    persistAuth(res.data.token, res.data.user);
    return res.data;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    persistAuth(res.data.token, res.data.user);
    return res.data;
  };

  const logout = () => clearAuth();

  const refreshUser = async () => {
    const res = await api.get('/auth/me');
    setUser(res.data.user);
    localStorage.setItem('bugtrail_user', JSON.stringify(res.data.user));
  };

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(user && token),
    isAdmin: user?.role === 'admin',
    isTester: user?.role === 'tester',
    isDeveloper: user?.role === 'developer',
    login,
    register,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};

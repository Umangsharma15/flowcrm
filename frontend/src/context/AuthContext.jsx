import React, { createContext, useState, useEffect, useContext } from 'react';
import API from '../api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('flowcrm_token');
      if (token) {
        try {
          const res = await API.get('/api/auth/me');
          setUser(res.data);
        } catch (err) {
          console.error("Auth check failed", err);
          localStorage.removeItem('flowcrm_token');
          setUser(null);
        }
      }
      setLoading(false);
    };
    checkAuth();
  }, []);

  const login = async (email, password) => {
    try {
      const res = await API.post('/api/auth/login', { email, password });
      localStorage.setItem('flowcrm_token', res.data.access_token);
      setUser(res.data.user);
      return res.data.user;
    } catch (err) {
      throw err.response?.data?.detail || "Login failed. Check connection.";
    }
  };

  const logout = () => {
    localStorage.removeItem('flowcrm_token');
    setUser(null);
  };

  const isAdmin = () => user?.role === 'admin';
  const isManager = () => ['admin', 'manager'].includes(user?.role);
  const isEmployee = () => ['admin', 'manager', 'employee'].includes(user?.role);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, isAdmin, isManager, isEmployee }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

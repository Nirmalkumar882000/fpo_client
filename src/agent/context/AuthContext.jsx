import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';
import { storageService, STORAGE_KEYS } from '../services/storageService';
import { initialUsers } from '../data/initialData';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => authService.getCurrentUser());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const handleStorageUpdate = (e) => {
      if (e.detail?.key === STORAGE_KEYS.AUTH || e.detail?.key === 'ALL') {
        setUser(authService.getCurrentUser());
      }
    };

    window.addEventListener('velaan_storage_update', handleStorageUpdate);
    return () => window.removeEventListener('velaan_storage_update', handleStorageUpdate);
  }, []);

  const login = (email, password) => {
    setLoading(true);
    const res = authService.login(email, password);
    if (res.success) {
      setUser(res.user);
    }
    setLoading(false);
    return res;
  };

  const logout = () => {
    authService.logout();
    setUser(null);
  };

  const switchDemoRole = (roleEmail) => {
    const users = storageService.getData(STORAGE_KEYS.USERS) || [];
    const matched =
      users.find(u => u.email?.toLowerCase() === roleEmail.toLowerCase()) ||
      initialUsers.find(u => u.email?.toLowerCase() === roleEmail.toLowerCase());
    if (matched) {
      const authState = {
        user: matched,
        isAuthenticated: true,
        loginTime: new Date().toISOString()
      };
      storageService.setData(STORAGE_KEYS.AUTH, authState);
      setUser(matched);
      return matched;
    }
  };

  const hasPermission = (roles) => {
    if (!user) return false;
    return authService.checkPermission(user.role, roles);
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout, switchDemoRole, hasPermission, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

import React, { createContext, useContext, useState, useEffect } from 'react';
import { buyerAuthService } from '../services/authService';
import { buyerStorageService, BUYER_STORAGE_KEYS } from '../services/storageService';

const BuyerAuthContext = createContext(null);

export const BuyerAuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => buyerAuthService.getCurrentUser());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const handleStorageUpdate = (e) => {
      if (e.detail?.key === BUYER_STORAGE_KEYS.AUTH || e.detail?.key === 'ALL') {
        setUser(buyerAuthService.getCurrentUser());
      }
    };
    window.addEventListener('velaan_buyer_storage_update', handleStorageUpdate);
    return () => window.removeEventListener('velaan_buyer_storage_update', handleStorageUpdate);
  }, []);

  const login = (email, password) => {
    setLoading(true);
    const res = buyerAuthService.login(email, password);
    if (res.success) {
      setUser(res.user);
    }
    setLoading(false);
    return res;
  };

  const register = (userData) => {
    setLoading(true);
    const res = buyerAuthService.register(userData);
    if (res.success) {
      setUser(res.user);
    }
    setLoading(false);
    return res;
  };

  const logout = () => {
    buyerAuthService.logout();
    setUser(null);
  };

  return (
    <BuyerAuthContext.Provider value={{ user, isAuthenticated: !!user, login, register, logout, loading }}>
      {children}
    </BuyerAuthContext.Provider>
  );
};

export const useBuyerAuth = () => useContext(BuyerAuthContext);

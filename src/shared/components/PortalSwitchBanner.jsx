import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeftRight, CheckCircle2, ShoppingBag, ShieldCheck, Home, ChevronUp, ChevronDown, RefreshCw } from 'lucide-react';
import { unifiedStorageService, UNIFIED_STORAGE_KEYS } from '../services/unifiedStorageService';

export const PortalSwitchBanner = () => {
  const location = useLocation();
  const [isMinimized, setIsMinimized] = useState(false);
  const [stats, setStats] = useState({ products: 0, orders: 0 });
  const [isResetting, setIsResetting] = useState(false);

  const isAgent = location.pathname.startsWith('/agent');
  const isBuyer = location.pathname.startsWith('/buyer');
  const isHome = location.pathname === '/';

  const updateStats = () => {
    const prods = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.PRODUCTS, []);
    const ords = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.ORDERS, []);
    setStats({
      products: prods.length,
      orders: ords.length
    });
  };

  const handleResetDemoData = (e) => {
    e.preventDefault();
    if (window.confirm('Reset all demo data across Agent and Buyer portals with fresh agricultural produce, verified stock, authentic photos, active offers, and sample orders?')) {
      setIsResetting(true);
      unifiedStorageService.resetAll();
      setTimeout(() => {
        setIsResetting(false);
        window.location.reload();
      }, 300);
    }
  };

  useEffect(() => {
    updateStats();
    const handleSync = () => updateStats();
    window.addEventListener('storage', handleSync);
    window.addEventListener('velaan_storage_update', handleSync);
    window.addEventListener('velaan_buyer_storage_update', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('velaan_storage_update', handleSync);
      window.removeEventListener('velaan_buyer_storage_update', handleSync);
    };
  }, []);

  return null;
};

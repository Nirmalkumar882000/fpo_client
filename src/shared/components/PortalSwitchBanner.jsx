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

  if (isHome) return null; // Hide on root landing page

  return (
    <aside aria-label="Unified Navigation Bar" className="fixed bottom-3 left-1/2 -translate-x-1/2 z-50 transition-all duration-300">
      <div className="bg-slate-900/95 text-white backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-2xl border border-slate-700/80 flex items-center space-x-3 sm:space-x-4 text-xs font-medium">
        {/* Origin & Live status */}
        <div className="flex items-center space-x-1.5 shrink-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span className="font-bold text-emerald-300 hidden sm:inline">Port 5173</span>
          <span className="text-slate-400 hidden md:inline">• Single Origin Sync</span>
        </div>

        <div className="h-4 w-px bg-slate-700 hidden sm:block"></div>

        {/* Live Counters */}
        <div className="flex items-center space-x-2 text-[11px] text-slate-300 shrink-0">
          <span className="bg-slate-800 px-2 py-0.5 rounded-md border border-slate-700">
            📦 {stats.products} Products
          </span>
          <span className="bg-slate-800 px-2 py-0.5 rounded-md border border-slate-700">
            📋 {stats.orders} Orders
          </span>
        </div>

        <div className="h-4 w-px bg-slate-700"></div>

        {/* 1-Click Reset / Reload Demo Data */}
        <button
          onClick={handleResetDemoData}
          disabled={isResetting}
          className="flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-amber-200 px-2.5 py-1.5 rounded-xl font-bold transition border border-slate-700 shadow-sm disabled:opacity-50"
          title="Reset & Load Clean Demo Data (Products, Stock, Images, Offers, Orders)"
        >
          <RefreshCw size={13} className={isResetting ? "animate-spin" : ""} />
          <span className="hidden sm:inline">Reset Demo Data</span>
        </button>

        {/* Quick Switch Buttons */}
        <div className="flex items-center space-x-2">
          {isAgent ? (
            <Link
              to="/buyer"
              className="flex items-center space-x-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-xl font-bold transition shadow-sm"
              title="Open Buyer Marketplace"
            >
              <ShoppingBag size={14} />
              <span>Switch to Buyer Portal</span>
            </Link>
          ) : (
            <Link
              to="/agent/dashboard"
              className="flex items-center space-x-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-xl font-bold transition shadow-sm"
              title="Open FPO Agent ERP"
            >
              <ShieldCheck size={14} />
              <span>Switch to Agent Portal</span>
            </Link>
          )}

          <Link
            to="/"
            className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 hover:text-white transition border border-slate-700"
            title="Command Center Home"
          >
            <Home size={14} />
          </Link>
        </div>
      </div>
    </aside>
  );
};

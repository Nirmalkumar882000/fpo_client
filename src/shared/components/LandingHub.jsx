import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Building2, ShoppingBag, ShieldCheck, ArrowRight, RefreshCw, 
  CheckCircle2, Sparkles, Layers, ArrowLeftRight, Database, 
  Package, ShoppingCart, Award, Users, FileText, Check, Cpu
} from 'lucide-react';
import { unifiedStorageService, UNIFIED_STORAGE_KEYS } from '../services/unifiedStorageService';

export const LandingHub = () => {
  const [stats, setStats] = useState({
    products: 0,
    orders: 0,
    suppliers: 0,
    invoices: 0,
    recentOrders: []
  });

  const loadData = () => {
    const prods = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.PRODUCTS, []);
    const ords = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.ORDERS, []);
    const sups = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.SUPPLIERS, []);
    const invs = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.INVOICES, []);
    setStats({
      products: prods.length,
      orders: ords.length,
      suppliers: sups.length,
      invoices: invs.length,
      recentOrders: ords.slice(0, 3)
    });
  };

  useEffect(() => {
    loadData();
    const handleSync = () => loadData();
    window.addEventListener('storage', handleSync);
    window.addEventListener('velaan_storage_update', handleSync);
    window.addEventListener('velaan_buyer_storage_update', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('velaan_storage_update', handleSync);
      window.removeEventListener('velaan_buyer_storage_update', handleSync);
    };
  }, []);

  const handleReset = () => {
    if (window.confirm('Reset both Agent Portal and Buyer Portal to default demo data?')) {
      unifiedStorageService.resetAll();
      loadData();
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Top Navigation Strip */}
      <header className="bg-emerald-950 text-emerald-100 border-b border-emerald-900/60 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-[64px] py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5 sm:space-x-3 min-w-0">
            <span className="text-2xl shrink-0">🌾</span>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
              <span className="font-extrabold text-white tracking-tight text-base sm:text-lg">Velaan Bay</span>
              <span className="hidden xs:inline-block sm:inline-block text-[11px] sm:text-xs text-emerald-400 font-medium px-2 py-0.5 bg-emerald-900/60 rounded-full border border-emerald-700/50">
                Unified FPO Platform
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            <div className="hidden md:flex items-center space-x-2 text-xs bg-emerald-900/80 px-3 py-1.5 rounded-xl border border-emerald-800">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="font-mono text-emerald-200">Port 5173 • Live Reactive Sync</span>
            </div>

            <button
              onClick={handleReset}
              className="text-xs text-emerald-300 hover:text-white px-2.5 sm:px-3 py-1.5 rounded-xl bg-emerald-900/60 hover:bg-emerald-800 transition flex items-center space-x-1.5"
            >
              <RefreshCw size={13} />
              <span className="hidden sm:inline">Reset Demo Seeds</span>
              <span className="sm:hidden">Reset</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-b from-emerald-950 via-emerald-900 to-slate-900 text-white pt-10 sm:pt-14 pb-16 sm:pb-20 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto text-center space-y-5">
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-emerald-800/60 border border-emerald-600/40 rounded-full text-xs text-emerald-200 font-semibold mb-2">
            <Sparkles size={14} className="text-emerald-400" />
            <span>Single Origin • Dual Portal Architecture</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Agricultural FPO Operations & <br className="hidden sm:inline" />
            <span className="text-emerald-400">Direct Buyer Marketplace</span>
          </h1>

          <p className="max-w-2xl mx-auto text-sm sm:text-base text-emerald-100/90 leading-relaxed">
            Running on a single port (<code className="bg-emerald-950/80 px-2 py-0.5 rounded text-emerald-300 font-mono">localhost:5173</code>) 
            with shared LocalStorage. Any order placed in the <strong>Buyer Portal</strong> instantly reflects in the <strong>Agent Portal</strong> fulfillment queue in real-time.
          </p>

          {/* Quick Stat Badges */}
          <div className="pt-4 flex flex-wrap items-center justify-center gap-3 text-xs font-semibold">
            <span className="bg-emerald-900/70 border border-emerald-700/60 px-3.5 py-1.5 rounded-xl text-emerald-200 flex items-center space-x-1.5">
              <Package size={14} className="text-emerald-400" />
              <span>{stats.products} Published Produce</span>
            </span>
            <span className="bg-emerald-900/70 border border-emerald-700/60 px-3.5 py-1.5 rounded-xl text-emerald-200 flex items-center space-x-1.5">
              <ShoppingCart size={14} className="text-emerald-400" />
              <span>{stats.orders} Total Orders</span>
            </span>
            <span className="bg-emerald-900/70 border border-emerald-700/60 px-3.5 py-1.5 rounded-xl text-emerald-200 flex items-center space-x-1.5">
              <Users size={14} className="text-emerald-400" />
              <span>{stats.suppliers} Onboarded Farmers</span>
            </span>
            <span className="bg-emerald-900/70 border border-emerald-700/60 px-3.5 py-1.5 rounded-xl text-emerald-200 flex items-center space-x-1.5">
              <FileText size={14} className="text-emerald-400" />
              <span>{stats.invoices} Tax Invoices</span>
            </span>
          </div>
        </div>
      </section>

      {/* Dual Portal Selection Cards */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 -mt-8 sm:-mt-10 pb-16 space-y-8 sm:space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          
          {/* Card 1: FPO Agent Portal */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-8 shadow-xl flex flex-col justify-between hover:border-emerald-500 transition group">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="w-14 h-14 rounded-2xl bg-emerald-100 flex items-center justify-center text-2xl text-emerald-800 font-bold shadow-xs">
                  🌾
                </div>
                <span className="px-3 py-1 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-full border border-emerald-200">
                  ERP & Operations
                </span>
              </div>

              <div>
                <h2 className="text-2xl font-bold text-slate-900 group-hover:text-emerald-700 transition">
                  FPO Agent Portal
                </h2>
                <p className="text-xs text-slate-500 font-mono mt-1">Route: /agent/*</p>
                <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                  Enterprise operations system implementing all 25 flows (F01–F25). Manage supplier KYC, deal negotiations, multi-point QC inspections, dual inventory, order fulfillment, delivery challans, and commission settlement.
                </p>
              </div>

              {/* Module Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                <div className="flex items-center space-x-1.5">
                  <Check size={14} className="text-emerald-600 shrink-0" />
                  <span>Supplier Directory (F01)</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <Check size={14} className="text-emerald-600 shrink-0" />
                  <span>Farm QC Inspections (F04)</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <Check size={14} className="text-emerald-600 shrink-0" />
                  <span>Dual Inventory (F05/F19)</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <Check size={14} className="text-emerald-600 shrink-0" />
                  <span>Delivery Challan (F12)</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <Check size={14} className="text-emerald-600 shrink-0" />
                  <span>Tax Invoices (F13)</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <Check size={14} className="text-emerald-600 shrink-0" />
                  <span>Decisions Hub (C01–C15)</span>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center gap-3">
              <Link
                to="/agent/dashboard"
                className="w-full sm:w-auto flex-1 py-3.5 px-6 bg-emerald-800 hover:bg-emerald-700 text-white font-bold rounded-2xl text-sm flex items-center justify-center space-x-2 transition shadow-md"
              >
                <span>Launch Agent Portal</span>
                <ArrowRight size={16} />
              </Link>
              <Link
                to="/agent/orders"
                className="w-full sm:w-auto py-3.5 px-5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-2xl text-xs flex items-center justify-center transition"
              >
                View Orders Queue
              </Link>
            </div>
          </div>

          {/* Card 2: Buyer Portal */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-8 shadow-xl flex flex-col justify-between hover:border-emerald-500 transition group">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="w-14 h-14 rounded-2xl bg-blue-100 flex items-center justify-center text-2xl text-blue-800 font-bold shadow-xs">
                  🛒
                </div>
                <span className="px-3 py-1 bg-blue-50 text-blue-800 text-xs font-bold rounded-full border border-blue-200">
                  B2B & B2C Marketplace
                </span>
              </div>

              <div>
                <h2 className="text-2xl font-bold text-slate-900 group-hover:text-blue-700 transition">
                  Buyer Marketplace Portal
                </h2>
                <p className="text-xs text-slate-500 font-mono mt-1">Route: /buyer/*</p>
                <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                  Public and institutional commerce marketplace for authentic Palmyra and native produce. Features live stock protection, delivery mode selection with <strong>₹0 farm pickup</strong>, split payment processing, and dispute handling.
                </p>
              </div>

              {/* Module Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                <div className="flex items-center space-x-1.5">
                  <Check size={14} className="text-blue-600 shrink-0" />
                  <span>GI-Tagged Produce Catalog</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <Check size={14} className="text-blue-600 shrink-0" />
                  <span>Zero-Stock Filters (D09/D24)</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <Check size={14} className="text-blue-600 shrink-0" />
                  <span>Farm Pickup ₹0 Fee (D10)</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <Check size={14} className="text-blue-600 shrink-0" />
                  <span>Agent UPI QR Pay (F23)</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <Check size={14} className="text-blue-600 shrink-0" />
                  <span>Printable GST Invoices</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <Check size={14} className="text-blue-600 shrink-0" />
                  <span>Quality Complaints (F15)</span>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center gap-3">
              <Link
                to="/buyer"
                className="w-full sm:w-auto flex-1 py-3.5 px-6 bg-blue-700 hover:bg-blue-600 text-white font-bold rounded-2xl text-sm flex items-center justify-center space-x-2 transition shadow-md"
              >
                <span>Launch Buyer Marketplace</span>
                <ArrowRight size={16} />
              </Link>
              <Link
                to="/buyer/shop"
                className="w-full sm:w-auto py-3.5 px-5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-2xl text-xs flex items-center justify-center transition"
              >
                Browse Shop
              </Link>
            </div>
          </div>
        </div>

        {/* Live Synchronization Verification Guide */}
        <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-8 shadow-md space-y-6">
          <div className="flex items-start sm:items-center space-x-3 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-800 font-bold shrink-0">
              <ArrowLeftRight size={20} />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">How Real-Time Data Flow Works</h3>
              <p className="text-xs text-slate-500">
                Both portals share the exact same LocalStorage namespace on port 5173 with automatic reactive event listeners.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <div className="font-bold text-slate-900 flex items-center justify-between">
                <span>1. Buyer Purchases</span>
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-center font-bold text-[10px] leading-5">1</span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                In <Link to="/buyer" className="text-blue-700 font-semibold hover:underline">/buyer</Link>, add Udangudi Karupatti to cart and place an order.
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <div className="font-bold text-slate-900 flex items-center justify-between">
                <span>2. Agent Receives</span>
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 text-center font-bold text-[10px] leading-5">2</span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                Instantly switch to <Link to="/agent/orders" className="text-emerald-700 font-semibold hover:underline">/agent/orders</Link>. The order is already listed with stock locked!
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <div className="font-bold text-slate-900 flex items-center justify-between">
                <span>3. Delivery Challan</span>
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 text-center font-bold text-[10px] leading-5">3</span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                Click <em>Generate DC</em>. Physical stock permanently decrements and an official GST Tax Invoice is created.
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <div className="font-bold text-slate-900 flex items-center justify-between">
                <span>4. Buyer History</span>
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-center font-bold text-[10px] leading-5">4</span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                Return to <Link to="/buyer/orders" className="text-blue-700 font-semibold hover:underline">/buyer/orders</Link>. The order status is updated to Delivered with printable invoice!
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

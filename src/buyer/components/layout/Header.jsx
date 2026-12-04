import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  Heart,
  User,
  Menu,
  X,
  ChevronDown,
  RefreshCw,
  Award,
  Sparkles,
  ArrowRightLeft,
  LogOut,
  Building2,
  CheckCircle2,
  Bell,
  BellRing,
  FileSpreadsheet
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useBuyerAuth } from '../../context/AuthContext';
import { useBuyer } from '../../context/BuyerContext';
import { unifiedStorageService } from '../../../shared/services/unifiedStorageService';

export const Header = () => {
  const navigate = useNavigate();
  const { totalItemCount } = useCart();
  const { user, logout, isAuthenticated } = useBuyerAuth();
  const {
    wishlist,
    categories,
    fpo,
    clients = [],
    activeClient,
    switchClient,
    stockRequests = [],
    wholesaleRfqs = [],
    notifications = [],
    markBuyerNotificationsRead
  } = useBuyer();

  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isClientMenuOpen, setIsClientMenuOpen] = useState(false);
  const [isNotifMenuOpen, setIsNotifMenuOpen] = useState(false);
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);

  const myStockAlerts = stockRequests.filter(r => !activeClient?.id || r.clientId === activeClient.id);
  const readyStockAlerts = myStockAlerts.filter(r => r.status === 'Restocked & Notified' || r.status === 'ETA Shared');
  const approvedQuotes = wholesaleRfqs.filter(
    r => (!activeClient?.id || r.clientId === activeClient.id) && r.status === 'Quote Approved'
  );
  const buyerLogs = notifications.filter(
    n => n.recipientRole === 'Buyer' || Boolean(n.buyerRoute)
  );
  const unreadBuyerLogs = buyerLogs.filter(n => n.isReadByBuyer === false).length;
  const buyerNotifCount = readyStockAlerts.length + unreadBuyerLogs;

  const resolveBuyerRoute = (n) => {
    if (n?.buyerRoute) return n.buyerRoute;
    const flow = `${n?.flowTag || ''} ${n?.message || ''}`.toLowerCase();
    if (flow.includes('c12') || flow.includes('restock') || flow.includes('notify')) {
      return n?.productId ? `/buyer/product/${n.productId}` : '/buyer/profile';
    }
    if (flow.includes('rfq') || flow.includes('wholesale')) return '/buyer/wholesale';
    if (flow.includes('complaint') || flow.includes('f15')) return '/buyer/complaints';
    if (flow.includes('order') || flow.includes('dc') || flow.includes('challan')) return '/buyer/orders';
    return '/buyer/orders';
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/buyer/shop?q=${encodeURIComponent(searchQuery)}`);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur border-b border-slate-200/80 shadow-xs">
      {/* Top Agricultural Assurance Banner */}
      <div className="bg-[#042428] text-slate-200 border-b border-[#0d444b] text-[10px] sm:text-[11px] py-1.5 px-3 sm:px-4 font-medium flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div className="flex items-center space-x-2 min-w-0">
          <span className="truncate">{fpo?.logo || '🌾'} Sourced by {fpo?.shortTitle || fpo?.name || 'Velaan Bay Farmers Collective'}</span>
          <span className="hidden lg:inline text-[#4dd0c0]/80">• 100% Pure Chemical-Free Palmyra & Coconut Produce</span>
          <span className="hidden xl:inline text-[#4dd0c0]/80">• GI Tag Registered</span>
        </div>

        <div className="flex items-center space-x-3 sm:space-x-4 shrink-0">
          <Link to="/agent/dashboard" className="text-[#f59e0b] hover:text-white flex items-center space-x-1 font-semibold">
            <ArrowRightLeft size={12} />
            <span className="hidden sm:inline">Switch to Agent ERP Portal</span>
            <span className="sm:hidden">Agent Portal</span>
          </Link>
          <span className="hidden sm:inline text-slate-400">Support: {fpo?.contactNumber || '+91 94431 82740'}</span>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 min-h-[64px] py-2 flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand Logo */}
        <Link to="/buyer" className="flex items-center space-x-2 sm:space-x-2.5 shrink-0 min-w-0">
          <span className="text-2xl sm:text-3xl">{fpo?.logo || '🌾'}</span>
          <div className="min-w-0">
            <span className="text-base sm:text-xl font-bold tracking-tight text-emerald-950 block leading-tight truncate max-w-[140px] sm:max-w-none">
              {fpo?.shortTitle || fpo?.name || 'Velaan Bay'}
            </span>
            <span className="hidden sm:block text-[10px] uppercase font-bold text-emerald-700 tracking-wider">
              Farmers Produce Marketplace
            </span>
          </div>
        </Link>

        {/* Global Search Bar */}
        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-lg relative">
          <input
            type="text"
            placeholder="Search palm jaggery (karupatti), tender coconut, millets, spices..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-24 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white transition"
          />
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition"
          >
            Search
          </button>
        </form>

        {/* Right Navigation Actions */}
        <div className="flex items-center space-x-1 sm:space-x-3 shrink-0">
          {/* Multi-Client / Buyer Account Switcher */}
          <div className="relative hidden md:block">
            <button
              onClick={() => {
                setIsClientMenuOpen(!isClientMenuOpen);
                setIsUserMenuOpen(false);
                setIsNotifMenuOpen(false);
              }}
              className="flex items-center space-x-2 px-3 py-1.5 bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-xl text-xs transition"
              title="Switch B2B Wholesale / Retail Client Account"
            >
              <Building2 size={15} className="text-emerald-700 shrink-0" />
              <div className="text-left leading-tight">
                <span className="text-[9px] uppercase font-bold text-slate-400 block">Active Client</span>
                <span className="font-bold text-slate-800 truncate max-w-[130px] block">
                  {activeClient?.businessName || activeClient?.name || 'Aarogya Stores'}
                </span>
              </div>
              <ChevronDown size={13} className="text-slate-400" />
            </button>

            {isClientMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                <div className="px-3.5 py-1.5 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Switch Client Account</span>
                  <span className="text-[10px] text-emerald-700 font-semibold">{clients.length} Clients</span>
                </div>
                <div className="max-h-64 overflow-y-auto py-1">
                  {clients.map(c => (
                    <button
                      key={c.id}
                      onClick={() => {
                        switchClient(c.id);
                        setIsClientMenuOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between hover:bg-emerald-50 transition ${
                        activeClient?.id === c.id ? 'bg-emerald-50/80 font-bold text-emerald-950 border-l-4 border-emerald-600' : 'text-slate-700'
                      }`}
                    >
                      <div className="pr-2">
                        <p className="font-bold truncate max-w-[190px]">{c.businessName || c.name}</p>
                        <p className="text-[10px] text-slate-400">{c.category} • {c.district}</p>
                      </div>
                      {activeClient?.id === c.id && <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          {/* Buyer Notifications Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setIsNotifMenuOpen(!isNotifMenuOpen);
                setIsClientMenuOpen(false);
                setIsUserMenuOpen(false);
              }}
              className="p-2 text-slate-600 hover:text-emerald-700 hover:bg-slate-50 rounded-xl relative transition"
              title="Restock Alerts, Wholesale Quotes & Order Notifications"
            >
              <Bell size={20} />
              {buyerNotifCount > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 bg-amber-500 text-slate-950 rounded-full text-[10px] font-extrabold flex items-center justify-center">
                  {buyerNotifCount}
                </span>
              )}
            </button>

            {isNotifMenuOpen && (
              <div className="fixed sm:absolute right-3 sm:right-0 top-24 sm:top-auto sm:mt-2 w-[calc(100vw-1.5rem)] sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-xl py-2 z-50">
                <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-extrabold text-slate-900 block">Buyer Alerts & Notifications</span>
                    <span className="text-[10px] text-slate-400">Click any notification to view details</span>
                  </div>
                  {unreadBuyerLogs > 0 && (
                    <button
                      type="button"
                      onClick={() => markBuyerNotificationsRead(null)}
                      className="text-[10px] font-bold text-emerald-700 hover:underline"
                    >
                      Mark Read
                    </button>
                  )}
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 text-xs">
                  {readyStockAlerts.map(req => (
                    <button
                      key={`ready-${req.id}`}
                      type="button"
                      onClick={() => {
                        setIsNotifMenuOpen(false);
                        navigate(`/buyer/product/${req.productId}`);
                      }}
                      className="w-full text-left p-3 bg-emerald-50/70 hover:bg-emerald-100/70 transition flex items-start space-x-2.5"
                    >
                      <BellRing size={15} className="text-emerald-700 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-slate-900">
                          {req.status === 'Restocked & Notified' ? 'Back in Stock!' : 'Harvest ETA Shared'}: {req.productName}
                        </p>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          Request {req.id} ({req.requestedQuantity} {req.unit})
                          {req.etaDate ? ` • ETA: ${req.etaDate}` : ' • Fresh stock now available'}
                        </p>
                        <span className="text-[10px] text-emerald-800 font-bold mt-1 inline-block">
                          Open Product Page →
                        </span>
                      </div>
                    </button>
                  ))}

                  {myStockAlerts
                    .filter(r => r.status === 'Pending')
                    .map(req => (
                      <button
                        key={`pend-${req.id}`}
                        type="button"
                        onClick={() => {
                          setIsNotifMenuOpen(false);
                          navigate('/buyer/profile');
                        }}
                        className="w-full text-left p-3 hover:bg-slate-50 transition flex items-start space-x-2.5"
                      >
                        <BellRing size={14} className="text-amber-500 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-slate-800">Notify Me Active: {req.productName}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Waiting on Agent restock for {req.requestedQuantity} {req.unit} ({req.id})
                          </p>
                        </div>
                      </button>
                    ))}

                  {buyerLogs.slice(0, 6).map(n => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markBuyerNotificationsRead(n.id);
                        setIsNotifMenuOpen(false);
                        navigate(resolveBuyerRoute(n));
                      }}
                      className={`w-full text-left p-3 hover:bg-slate-50 transition block ${
                        n.isReadByBuyer === false ? 'bg-amber-50/40' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-slate-800 truncate">{n.flowTag || n.channel}</span>
                        <span className="text-[10px] text-slate-400">{new Date(n.timestamp).toLocaleTimeString()}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                      <span className="text-[10px] text-emerald-700 font-bold mt-1 inline-block">View →</span>
                    </button>
                  ))}

                  {myStockAlerts.length === 0 && approvedQuotes.length === 0 && buyerLogs.length === 0 && (
                    <div className="p-4 text-center text-slate-400 text-xs">
                      No new notifications yet. Click "Notify Me" on out-of-stock items or track orders here.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Wishlist */}
          <Link
            to="/buyer/wishlist"
            className="p-2 text-slate-600 hover:text-emerald-700 hover:bg-slate-50 rounded-xl relative transition"
            title="Wishlist"
          >
            <Heart size={20} />
            {wishlist.length > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white rounded-full text-[10px] font-bold flex items-center justify-center">
                {wishlist.length}
              </span>
            )}
          </Link>

          {/* Cart Indicator */}
          <Link
            to="/buyer/cart"
            className="p-2 text-slate-700 hover:text-emerald-800 hover:bg-slate-50 rounded-xl relative transition flex items-center space-x-1.5 font-bold text-xs"
            title="Shopping Cart"
          >
            <div className="relative">
              <ShoppingCart size={21} />
              {totalItemCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-emerald-600 text-white rounded-full text-[10px] font-bold flex items-center justify-center shadow-xs">
                  {totalItemCount}
                </span>
              )}
            </div>
            <span className="hidden lg:inline text-slate-800">Cart</span>
          </Link>

          {/* User Profile / Auth */}
          <div className="relative">
            {isAuthenticated ? (
              <button
                onClick={() => {
                  setIsUserMenuOpen(!isUserMenuOpen);
                  setIsNotifMenuOpen(false);
                  setIsClientMenuOpen(false);
                }}
                className="flex items-center space-x-2 p-1.5 rounded-xl hover:bg-slate-50 border border-slate-200 transition"
              >
                <div className="w-7 h-7 rounded-full bg-emerald-800 text-white flex items-center justify-center font-bold text-xs">
                  {user?.name?.charAt(0) || 'B'}
                </div>
                <span className="hidden sm:inline text-xs font-semibold text-slate-700 max-w-[100px] truncate">
                  {user?.name?.split(' ')[0] || 'Buyer'}
                </span>
                <ChevronDown size={14} className="text-slate-400" />
              </button>
            ) : (
              <Link
                to="/buyer/login"
                className="px-3 sm:px-4 py-1.5 sm:py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-sm transition whitespace-nowrap"
              >
                Sign In
              </Link>
            )}

            {isUserMenuOpen && isAuthenticated && (
              <div className="absolute right-0 mt-2 w-52 bg-white border border-slate-200 rounded-2xl shadow-xl py-2 z-50">
                <div className="px-4 py-2 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-900 truncate">{user?.name}</p>
                  <p className="text-[10px] text-slate-400 truncate">{user?.email}</p>
                </div>
                <Link
                  to="/buyer/orders"
                  onClick={() => setIsUserMenuOpen(false)}
                  className="block px-4 py-2 text-xs text-slate-700 hover:bg-emerald-50"
                >
                  My Orders
                </Link>
                <Link
                  to="/buyer/invoices"
                  onClick={() => setIsUserMenuOpen(false)}
                  className="block px-4 py-2 text-xs text-slate-700 hover:bg-emerald-50"
                >
                  My Tax Invoices
                </Link>
                <Link
                  to="/buyer/complaints"
                  onClick={() => setIsUserMenuOpen(false)}
                  className="block px-4 py-2 text-xs text-slate-700 hover:bg-emerald-50"
                >
                  Quality Complaints
                </Link>
                <Link
                  to="/buyer/profile"
                  onClick={() => setIsUserMenuOpen(false)}
                  className="block px-4 py-2 text-xs text-slate-700 hover:bg-emerald-50"
                >
                  Profile & Addresses
                </Link>
                <div className="border-t border-slate-100 my-1" />
                <button
                  onClick={() => {
                    if (window.confirm('Load demo products, suppliers, coupons, and orders across Buyer & Agent portals?')) {
                      unifiedStorageService.seedDemoData();
                      window.location.reload();
                    }
                  }}
                  className="w-full text-left px-4 py-1.5 text-[11px] text-[#0f766e] hover:bg-emerald-50 flex items-center space-x-1.5 font-semibold"
                >
                  <RefreshCw size={12} />
                  <span>Add Demo Data</span>
                </button>
                <button
                  onClick={() => {
                    if (window.confirm('Remove all transactional data across Buyer & Agent portals and reset to empty state?')) {
                      unifiedStorageService.clearAllData();
                      window.location.reload();
                    }
                  }}
                  className="w-full text-left px-4 py-1.5 text-[11px] text-amber-700 hover:bg-amber-50 flex items-center space-x-1.5 font-semibold"
                >
                  <RefreshCw size={12} />
                  <span>Remove All Data</span>
                </button>
                <button
                  onClick={() => {
                    logout();
                    setIsUserMenuOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center space-x-1.5"
                >
                  <LogOut size={13} />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>

          {/* Mobile menu toggle */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 text-slate-600 hover:text-slate-900"
          >
            {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Category Navigation Bar */}
      <nav className="bg-slate-50 border-t border-slate-200 hidden md:block">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center space-x-5 lg:space-x-6 text-xs font-semibold py-2.5 overflow-x-auto whitespace-nowrap">
            <Link to="/buyer/shop" className="text-emerald-800 hover:text-emerald-950 font-bold flex items-center space-x-1">
              <span>All Farm Produce</span>
            </Link>
            <Link to="/buyer/category/Palmyra Products" className="text-slate-600 hover:text-emerald-800 transition">
              🌴 Palmyra Products
            </Link>
            <Link to="/buyer/category/Coconut" className="text-slate-600 hover:text-emerald-800 transition">
              🥥 Tender Coconut
            </Link>
            <Link to="/buyer/category/Natural Sweeteners" className="text-slate-600 hover:text-emerald-800 transition">
              🍯 Palm Candy
            </Link>
            <Link to="/buyer/category/Fresh Fruits" className="text-slate-600 hover:text-emerald-800 transition">
              🥭 Nungu & Fruits
            </Link>
            <Link to="/buyer/category/Spices" className="text-slate-600 hover:text-emerald-800 transition">
              🌿 GI Erode Turmeric
            </Link>
            <Link to="/buyer/category/Millets" className="text-slate-600 hover:text-emerald-800 transition">
              🌾 Heritage Millets
            </Link>
            <Link to="/buyer/categories" className="text-slate-500 hover:text-emerald-800 font-bold transition">
              View All 12 Categories →
            </Link>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Dropdown */}
      {isMobileMenuOpen && (
        <div className="md:hidden p-4 bg-white border-t border-slate-200 space-y-3 shadow-lg">
          <form onSubmit={(e) => { handleSearch(e); setIsMobileMenuOpen(false); }} className="relative">
            <input
              type="text"
              placeholder="Search farm produce..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          </form>

          {clients.length > 0 && (
            <div className="pt-1">
              <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Active Client Account</label>
              <select
                value={activeClient?.id || ''}
                onChange={(e) => switchClient(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
              >
                {clients.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.businessName || c.name} ({c.category})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-1.5 pt-2 text-xs font-semibold text-slate-700 border-t border-slate-100">
            <Link to="/buyer/shop" onClick={() => setIsMobileMenuOpen(false)} className="px-2.5 py-2 rounded-xl hover:bg-emerald-50">
              Browse All Produce
            </Link>
            <Link to="/buyer/categories" onClick={() => setIsMobileMenuOpen(false)} className="px-2.5 py-2 rounded-xl hover:bg-emerald-50">
              All Categories
            </Link>
            <Link to="/buyer/orders" onClick={() => setIsMobileMenuOpen(false)} className="px-2.5 py-2 rounded-xl hover:bg-emerald-50">
              My Orders
            </Link>
            <Link to="/buyer/invoices" onClick={() => setIsMobileMenuOpen(false)} className="px-2.5 py-2 rounded-xl hover:bg-emerald-50">
              Tax Invoices
            </Link>
            <Link to="/buyer/complaints" onClick={() => setIsMobileMenuOpen(false)} className="px-2.5 py-2 rounded-xl hover:bg-emerald-50">
              Complaints
            </Link>
            <Link to="/buyer/profile" onClick={() => setIsMobileMenuOpen(false)} className="px-2.5 py-2 rounded-xl hover:bg-emerald-50">
              Profile & Addresses
            </Link>
            <Link to="/buyer/sync" onClick={() => setIsMobileMenuOpen(false)} className="px-2.5 py-2 rounded-xl hover:bg-emerald-50 text-emerald-700 font-bold">
              Data Bridge
            </Link>
            <Link to="/agent/dashboard" onClick={() => setIsMobileMenuOpen(false)} className="px-2.5 py-2 rounded-xl bg-amber-50 text-amber-900 font-bold">
              Agent Portal →
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};

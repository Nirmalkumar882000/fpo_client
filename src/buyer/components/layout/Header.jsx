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
  CheckCircle2
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useBuyerAuth } from '../../context/AuthContext';
import { useBuyer } from '../../context/BuyerContext';

export const Header = () => {
  const navigate = useNavigate();
  const { totalItemCount } = useCart();
  const { user, logout, isAuthenticated } = useBuyerAuth();
  const { wishlist, categories, fpo, clients = [], activeClient, switchClient } = useBuyer();

  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isClientMenuOpen, setIsClientMenuOpen] = useState(false);
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/buyer/shop?q=${encodeURIComponent(searchQuery)}`);
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
      {/* Top Agricultural Assurance Banner */}
      <div className="bg-emerald-950 text-emerald-200 text-[11px] py-1.5 px-4 font-medium flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <span>{fpo?.logo || '🌾'} Sourced by {fpo?.shortTitle || fpo?.name || 'Velaan Bay Farmers Collective'}</span>
          <span className="hidden sm:inline">• 100% Pure Chemical-Free Palmyra & Coconut Produce</span>
          <span className="hidden md:inline">• GI Tag Registered</span>
        </div>

        <div className="flex items-center space-x-4">
          <Link to="/agent/dashboard" className="text-emerald-300 hover:text-white flex items-center space-x-1 font-semibold">
            <ArrowRightLeft size={12} />
            <span>Switch to Agent ERP Portal</span>
          </Link>
          <span className="text-slate-400">Support: {fpo?.contactNumber || '+91 94431 82740'}</span>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link to="/buyer" className="flex items-center space-x-2.5 shrink-0">
          <span className="text-3xl">{fpo?.logo || '🌾'}</span>
          <div>
            <span className="text-xl font-bold tracking-tight text-emerald-950 block leading-tight">
              {fpo?.shortTitle || fpo?.name || 'Velaan Bay'}
            </span>
            <span className="text-[10px] uppercase font-bold text-emerald-700 tracking-wider">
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
        <div className="flex items-center space-x-3 sm:space-x-4">
          {/* Multi-Client / Buyer Account Switcher */}
          <div className="relative hidden md:block">
            <button
              onClick={() => {
                setIsClientMenuOpen(!isClientMenuOpen);
                setIsUserMenuOpen(false);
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
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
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
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition"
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
          <div className="flex items-center space-x-6 text-xs font-semibold py-2.5 overflow-x-auto">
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

          <div className="text-[11px] text-emerald-800 font-semibold shrink-0">
            Certified FPO Traceability
          </div>
        </div>
      </nav>

      {/* Mobile Menu Dropdown */}
      {isMobileMenuOpen && (
        <div className="md:hidden p-4 bg-white border-t border-slate-200 space-y-3">
          <form onSubmit={handleSearch} className="relative">
            <input
              type="text"
              placeholder="Search farm produce..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          </form>

          <div className="space-y-1 pt-2 text-xs font-semibold text-slate-700">
            <Link to="/buyer/shop" onClick={() => setIsMobileMenuOpen(false)} className="block py-2">
              Browse All Produce
            </Link>
            <Link to="/buyer/categories" onClick={() => setIsMobileMenuOpen(false)} className="block py-2">
              All Categories
            </Link>
            <Link to="/buyer/orders" onClick={() => setIsMobileMenuOpen(false)} className="block py-2">
              My Orders
            </Link>
            <Link to="/buyer/sync" onClick={() => setIsMobileMenuOpen(false)} className="block py-2 text-emerald-700 font-bold">
              Data Bridge
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};

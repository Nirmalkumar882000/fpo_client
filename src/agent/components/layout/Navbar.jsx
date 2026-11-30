import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Bell,
  User,
  LogOut,
  ChevronDown,
  RefreshCw,
  ArrowRightLeft,
  CheckCircle,
  HelpCircle,
  ShieldAlert
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';

export const Navbar = ({ isCollapsed }) => {
  const { user, logout, switchDemoRole } = useAuth();
  const { fpo, showToast, reloadAll, orders, complaints } = useApp();
  const navigate = useNavigate();

  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const demoRoles = [
    { role: 'FPO Admin', email: 'admin@velaanbay.com' },
    { role: 'Super Admin', email: 'superadmin@velaanbay.com' },
    { role: 'Sales Staff', email: 'sales@velaanbay.com' },
    { role: 'QC Staff', email: 'qc@velaanbay.com' },
    { role: 'Accounts Staff', email: 'accounts@velaanbay.com' },
    { role: 'Field Staff', email: 'field@velaanbay.com' }
  ];

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/agent/catalogue?q=${encodeURIComponent(searchQuery)}`);
  };

  const handleRoleSwitch = (email) => {
    switchDemoRole(email);
    setShowRoleMenu(false);
    showToast(`Switched active session to ${email}`);
  };

  return (
    <header
      className={`fixed top-0 right-0 z-20 h-16 bg-white border-b border-slate-200 transition-all duration-300 flex items-center justify-between px-6 ${
        isCollapsed ? 'left-20' : 'left-72'
      }`}
    >
      {/* Global Search Bar */}
      <form onSubmit={handleSearch} className="relative w-72 md:w-96">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
        <input
          type="text"
          placeholder="Search products, orders, suppliers, or DC..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-4 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition"
        />
      </form>

      {/* Dynamic FPO Org Branding Pill */}
      <div className="hidden lg:flex items-center space-x-2 px-3 py-1 bg-emerald-50 text-emerald-950 border border-emerald-200 rounded-xl text-xs font-semibold shadow-2xs">
        <span className="text-base">{fpo?.logo || '🌾'}</span>
        <div className="leading-tight">
          <span className="font-bold block truncate max-w-[200px]" title={fpo?.name}>
            {fpo?.shortTitle || fpo?.name || 'Velaan Bay FPO'}
          </span>
          <span className="text-[10px] text-emerald-700 font-mono">
            {fpo?.registrationNumber || 'U01100TN2024PTC158942'}
          </span>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-3">
        {/* Quick Demo Role Switcher Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setShowRoleMenu(!showRoleMenu);
              setShowNotifMenu(false);
              setShowUserMenu(false);
            }}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold hover:bg-emerald-100 transition"
            title="Switch Demo Role"
          >
            <ArrowRightLeft size={14} className="text-emerald-700" />
            <span>Role: {user?.role || 'Guest'}</span>
            <ChevronDown size={14} />
          </button>

          {showRoleMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg py-2 z-50">
              <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                Switch Demo Perspective
              </div>
              {demoRoles.map((dr, idx) => (
                <button
                  key={idx}
                  onClick={() => handleRoleSwitch(dr.email)}
                  className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-emerald-50 transition ${
                    user?.email === dr.email ? 'font-bold text-emerald-800 bg-emerald-50/60' : 'text-slate-700'
                  }`}
                >
                  <span>{dr.role}</span>
                  <span className="text-[10px] text-slate-400 font-mono">{dr.email.split('@')[0]}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Reload Data Button */}
        <button
          onClick={() => {
            reloadAll();
            showToast('Refreshed local records');
          }}
          className="p-2 text-slate-500 hover:text-emerald-700 hover:bg-slate-100 rounded-lg transition"
          title="Reload LocalStorage Data"
        >
          <RefreshCw size={17} />
        </button>

        {/* Notifications Icon with Badge */}
        <div className="relative">
          <button
            onClick={() => {
              setShowNotifMenu(!showNotifMenu);
              setShowRoleMenu(false);
              setShowUserMenu(false);
            }}
            className="relative p-2 text-slate-500 hover:text-emerald-700 hover:bg-slate-100 rounded-lg transition"
          >
            <Bell size={18} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full animate-ping" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-600 rounded-full" />
          </button>

          {showNotifMenu && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-xl py-2 z-50">
              <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">Operational Alerts</span>
                <span className="text-[10px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full font-semibold">
                  F01 Enabled
                </span>
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 text-xs">
                <div className="p-3 hover:bg-slate-50 transition cursor-pointer" onClick={() => navigate('/agent/orders')}>
                  <p className="font-semibold text-slate-800">New Scenario A Order #VB-ORD-9021</p>
                  <p className="text-slate-500 text-[11px] mt-0.5">100 KG Udangudi Karupatti. Stock locked at supplier site.</p>
                  <span className="text-[10px] text-emerald-600 mt-1 inline-block">10 mins ago</span>
                </div>
                <div className="p-3 hover:bg-slate-50 transition cursor-pointer" onClick={() => navigate('/agent/offers')}>
                  <p className="font-semibold text-slate-800">Price Negotiation Pending</p>
                  <p className="text-slate-500 text-[11px] mt-0.5">Offer #OFF-2026-003 for Erode Turmeric awaiting agreement.</p>
                  <span className="text-[10px] text-amber-600 mt-1 inline-block">1 hour ago</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div className="relative">
          <button
            onClick={() => {
              setShowUserMenu(!showUserMenu);
              setShowRoleMenu(false);
              setShowNotifMenu(false);
            }}
            className="flex items-center space-x-2 p-1.5 rounded-lg hover:bg-slate-100 transition"
          >
            <div className="w-8 h-8 rounded-full bg-emerald-700 text-white flex items-center justify-center font-bold text-xs">
              {user?.name?.charAt(0) || 'U'}
            </div>
            <div className="hidden md:block text-left">
              <p className="text-xs font-semibold text-slate-800 leading-tight">{user?.name || 'Staff User'}</p>
              <p className="text-[10px] text-slate-500">{user?.role || 'FPO'}</p>
            </div>
            <ChevronDown size={14} className="text-slate-400" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-52 bg-white border border-slate-200 rounded-xl shadow-lg py-2 z-50">
              <div className="px-4 py-2 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-800 truncate">{user?.name}</p>
                <p className="text-[11px] text-slate-500 font-mono truncate">{user?.email}</p>
              </div>
              <button
                onClick={() => {
                  navigate('/agent/fpo-profile');
                  setShowUserMenu(false);
                }}
                className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center space-x-2"
              >
                <User size={14} />
                <span>FPO Profile & Config</span>
              </button>
              <button
                onClick={() => {
                  logout();
                  navigate('/agent/login');
                }}
                className="w-full text-left px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center space-x-2"
              >
                <LogOut size={14} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

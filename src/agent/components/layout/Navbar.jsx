import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
  ShieldAlert,
  BellRing,
  Building2,
  ShoppingCart,
  ShoppingBag,
  AlertTriangle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { unifiedStorageService } from '../../../shared/services/unifiedStorageService';

export const Navbar = ({ isCollapsed }) => {
  const { user, logout, switchDemoRole } = useAuth();
  const {
    fpo,
    showToast,
    reloadAll,
    notifications = [],
    markAgentNotificationsRead,
    stockRequests = [],
    wholesaleRfqs = [],
    orders = [],
    offers = [],
    complaints = []
  } = useApp();
  const navigate = useNavigate();

  const resolveAgentAlertRoute = (n) => {
    if (n?.route) return n.route;
    const flow = `${n?.flowTag || ''} ${n?.channel || ''} ${n?.message || ''}`.toLowerCase();
    if (flow.includes('c12') || flow.includes('notify me') || flow.includes('restock')) return '/agent/inventory?tab=requests';
    if (flow.includes('rfq') || flow.includes('wholesale')) return '/agent/wholesale';
    if (flow.includes('f02') || flow.includes('f03') || flow.includes('offer')) return '/agent/offers';
    if (flow.includes('f04') || flow.includes('qc')) return '/agent/quality-control';
    if (flow.includes('f05') || flow.includes('stock lock')) return '/agent/inventory';
    if (flow.includes('f12') || flow.includes('challan') || flow.includes('dc')) return '/agent/delivery';
    if (flow.includes('f15') || flow.includes('complaint')) return '/agent/complaints';
    if (flow.includes('f14') || flow.includes('f24') || flow.includes('payment') || flow.includes('payout')) return '/agent/accounts';
    if (flow.includes('order')) return '/agent/orders';
    return '/agent/dashboard';
  };

  const pendingStockReqs = stockRequests.filter(r => r.status === 'Pending' || r.status === 'ETA Shared');
  const pendingRfqs = wholesaleRfqs.filter(r => r.status === 'Pending Agent Review');
  const pendingOrders = orders.filter(o => o.orderStatus === 'Pending' || o.orderStatus === 'Payment Submitted');
  const pendingQc = offers.filter(o => o.status === 'Price Agreed');
  const openComplaints = complaints.filter(c => c.status === 'Under Investigation' || c.status === 'Submitted');
  const unreadCommsCount = notifications.filter(n => n.isReadByAgent === false).length;
  const totalAgentAlerts = pendingStockReqs.length + pendingRfqs.length + unreadCommsCount;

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
      className={`fixed top-0 right-0 z-20 h-16 bg-white/80 backdrop-blur border-b border-slate-200/80 transition-all duration-300 flex items-center justify-between px-4 sm:px-6 left-0 ${
        isCollapsed ? 'lg:left-16' : 'lg:left-[304px]'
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

        {/* Switch to Buyer Portal (Small Icon) */}
        <Link
          to="/buyer"
          className="p-2 text-[#0f766e] hover:text-white hover:bg-[#0f766e] rounded-lg transition"
          title="Switch to Buyer Portal"
        >
          <ShoppingBag size={17} />
        </Link>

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
            title="Live Alerts, Buyer Notify Requests & Dispatches"
          >
            <Bell size={18} />
            {(totalAgentAlerts > 0 || pendingOrders.length > 0) && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-rose-600 text-white rounded-full text-[10px] font-extrabold flex items-center justify-center shadow-xs">
                {totalAgentAlerts || pendingOrders.length}
              </span>
            )}
          </button>

          {showNotifMenu && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-xl py-2 z-50">
              <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-extrabold text-slate-900 block">Alerts & Buyer Requests</span>
                  <span className="text-[10px] text-slate-400">Click any notification to open its page</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold">
                    {totalAgentAlerts + notifications.length} Alerts
                  </span>
                  {unreadCommsCount > 0 && (
                    <button
                      type="button"
                      onClick={() => markAgentNotificationsRead(null)}
                      className="text-[10px] font-bold text-indigo-700 hover:underline"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 text-xs">
                {/* 1. Live Buyer Out-of-Stock Notify Me Requests (C12) */}
                {pendingStockReqs.map(req => (
                  <button
                    key={`req-${req.id}`}
                    type="button"
                    onClick={() => {
                      setShowNotifMenu(false);
                      navigate('/agent/inventory?tab=requests');
                    }}
                    className="w-full text-left p-3 bg-amber-50/70 hover:bg-amber-100/70 transition flex items-start space-x-2.5"
                  >
                    <BellRing size={15} className="text-amber-600 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-extrabold text-slate-900 truncate">
                          Notify Me: {req.productName}
                        </span>
                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 bg-amber-200 text-amber-950 rounded shrink-0">
                          {req.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        {req.buyerBusinessName || req.buyerName} asked for <strong>{req.requestedQuantity} {req.unit}</strong> ({req.preferredChannel})
                      </p>
                      <span className="text-[10px] text-emerald-700 font-bold mt-1 inline-block">
                        Click to Restock & Notify Buyer →
                      </span>
                    </div>
                  </button>
                ))}

                {/* 2. Live Wholesale B2B RFQs */}
                {pendingRfqs.map(rfq => (
                  <button
                    key={`rfq-${rfq.id}`}
                    type="button"
                    onClick={() => {
                      setShowNotifMenu(false);
                      navigate('/agent/wholesale');
                    }}
                    className="w-full text-left p-3 bg-indigo-50/60 hover:bg-indigo-100/60 transition flex items-start space-x-2.5"
                  >
                    <Building2 size={15} className="text-indigo-700 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-extrabold text-slate-900 truncate">
                          Wholesale RFQ {rfq.id}
                        </span>
                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 bg-indigo-200 text-indigo-950 rounded shrink-0">
                          Quote Requested
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        {rfq.buyerBusinessName || rfq.buyerName} • {rfq.items?.length || 1} SKU(s) • Est. ₹{Number(rfq.estimatedGrandTotal || 0).toLocaleString('en-IN')}
                      </p>
                      <span className="text-[10px] text-indigo-700 font-bold mt-1 inline-block">
                        Review & Approve Wholesale Quote →
                      </span>
                    </div>
                  </button>
                ))}

                {/* 3. Logged Notifications / SMS / WhatsApp Events (Clickable Deep Links) */}
                {notifications.slice(0, 10).map(n => {
                  const targetRoute = resolveAgentAlertRoute(n);
                  const isUnread = n.isReadByAgent === false;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markAgentNotificationsRead(n.id);
                        setShowNotifMenu(false);
                        navigate(targetRoute);
                      }}
                      className={`w-full text-left p-3 hover:bg-emerald-50/50 transition block ${
                        isUnread ? 'bg-emerald-50/30 border-l-2 border-emerald-600' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-slate-800 truncate">
                          [{n.channel}] {n.recipientName || n.recipientRole}
                        </span>
                        <span className="text-[10px] font-mono bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded shrink-0">
                          {n.flowTag}
                        </span>
                      </div>
                      <p className="text-slate-600 text-[11px] mt-1 line-clamp-2 whitespace-pre-line">{n.message}</p>
                      <div className="flex items-center justify-between mt-1 text-[10px]">
                        <span className="text-slate-400">
                          {n.recipientPhone} • {new Date(n.timestamp).toLocaleTimeString()}
                        </span>
                        <span className="text-emerald-700 font-bold">Open →</span>
                      </div>
                    </button>
                  );
                })}

                {/* 4. Live Queue Quick Links */}
                {pendingOrders.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowNotifMenu(false);
                      navigate('/agent/orders');
                    }}
                    className="w-full text-left p-3 hover:bg-slate-50 transition flex items-start space-x-2"
                  >
                    <ShoppingCart size={14} className="text-emerald-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-slate-800">{pendingOrders.length} Pending / Verify Orders</p>
                      <p className="text-slate-500 text-[11px] mt-0.5">Open Orders Queue to confirm or verify payment.</p>
                    </div>
                  </button>
                )}

                {pendingQc.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowNotifMenu(false);
                      navigate('/agent/quality-control');
                    }}
                    className="w-full text-left p-3 hover:bg-slate-50 transition flex items-start space-x-2"
                  >
                    <CheckCircle size={14} className="text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-slate-800">{pendingQc.length} Offers Awaiting Quality Control (F04)</p>
                      <p className="text-slate-500 text-[11px] mt-0.5">Click to run QC inspection & assign staff.</p>
                    </div>
                  </button>
                )}

                {openComplaints.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowNotifMenu(false);
                      navigate('/agent/complaints');
                    }}
                    className="w-full text-left p-3 hover:bg-slate-50 transition flex items-start space-x-2"
                  >
                    <AlertTriangle size={14} className="text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-slate-800">{openComplaints.length} Open Quality Complaints (F15)</p>
                      <p className="text-slate-500 text-[11px] mt-0.5">Click to investigate & record action.</p>
                    </div>
                  </button>
                )}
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
                  if (window.confirm('Load demo products, suppliers, offers, inventory, coupons, and orders across Agent & Buyer portals?')) {
                    unifiedStorageService.seedDemoData();
                    window.location.reload();
                  }
                }}
                className="w-full text-left px-4 py-1.5 text-[11px] text-[#0f766e] hover:bg-emerald-50 flex items-center space-x-2 font-semibold"
              >
                <RefreshCw size={12} />
                <span>Add Demo Data</span>
              </button>
              <button
                onClick={() => {
                  if (window.confirm('Remove all transactional data across Agent & Buyer portals and reset to empty state?')) {
                    unifiedStorageService.clearAllData();
                    window.location.reload();
                  }
                }}
                className="w-full text-left px-4 py-1.5 text-[11px] text-amber-700 hover:bg-amber-50 flex items-center space-x-2 font-semibold"
              >
                <AlertTriangle size={12} />
                <span>Remove All Data</span>
              </button>
              <div className="border-t border-slate-100 my-1" />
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

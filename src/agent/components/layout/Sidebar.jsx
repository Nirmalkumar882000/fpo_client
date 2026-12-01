import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Users,
  Package,
  FileSpreadsheet,
  CheckCircle2,
  Warehouse,
  Tags,
  BookOpen,
  ShoppingCart,
  Truck,
  FileText,
  CreditCard,
  AlertTriangle,
  BarChart3,
  Sliders,
  Database,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Percent,
  PlusCircle,
  ExternalLink,
  Store,
  Layers,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';

export const Sidebar = ({ isCollapsed, setIsCollapsed }) => {
  const { user } = useAuth();
  const { fpo, offers = [], qcRecords = [], orders = [], complaints = [], products = [], clients = [], stockRequests = [], wholesaleRfqs = [] } = useApp();

  const pendingOffersCount = offers.filter(o => o.status === 'Submitted' || o.status === 'Negotiating').length;
  const pendingQcCount = offers.filter(o => o.status === 'Price Agreed').length;
  const pendingStockReqsCount = stockRequests.filter(r => r.status === 'Pending' || r.status === 'ETA Shared').length;
  const pendingRfqsCount = wholesaleRfqs.filter(r => r.status === 'Pending Agent Review').length;
  const pendingOrdersCount = orders.filter(o => o.orderStatus === 'Pending' || o.orderStatus === 'Payment Submitted').length;
  const openComplaintsCount = complaints.filter(c => c.status === 'Under Investigation' || c.status === 'Submitted').length;

  const navSections = [
    {
      title: 'Overview',
      items: [
        { to: '/agent/dashboard', label: 'Executive Dashboard', icon: LayoutDashboard, flow: 'KPI' },
        { to: '/agent/fpo-profile', label: 'FPO Profile & Config', icon: Building2, flow: 'F01' }
      ]
    },
    {
      title: 'Procurement & Supply',
      items: [
        { to: '/agent/suppliers', label: 'Suppliers Directory', icon: Users, flow: 'F01' },
        {
          to: '/agent/offers',
          label: 'Produce Offers & Neg.',
          icon: FileSpreadsheet,
          flow: 'F02-03',
          badge: pendingOffersCount,
          badgeColor: 'bg-emerald-500'
        },
        {
          to: '/agent/quality-control',
          label: 'Quality Control (QC)',
          icon: CheckCircle2,
          flow: 'F04',
          badge: pendingQcCount,
          badgeColor: 'bg-amber-500'
        },
        {
          to: '/agent/inventory',
          label: 'Inventory Matrix',
          icon: Warehouse,
          flow: 'F05 • F19',
          badge: pendingStockReqsCount,
          badgeColor: 'bg-amber-500'
        }
      ]
    },
    {
      title: 'Sales & Catalogue',
      items: [
        { to: '/agent/pricing', label: 'Pricing & Margins', icon: Tags, flow: 'F06 • F20' },
        { to: '/agent/catalogue', label: 'Produce Catalogue', icon: BookOpen, flow: 'Live' },
        { to: '/agent/clients', label: 'Clients & B2B Buyers', icon: Store, flow: 'B2B' },
        {
          to: '/agent/orders',
          label: 'Orders Queue',
          icon: ShoppingCart,
          flow: 'F08 • F21',
          badge: pendingOrdersCount,
          badgeColor: 'bg-emerald-500'
        },
        {
          to: '/agent/wholesale',
          label: 'Wholesale B2B & RFQs',
          icon: Layers,
          flow: 'B2B RFQ',
          badge: pendingRfqsCount,
          badgeColor: 'bg-indigo-500'
        },
        { to: '/agent/manual-orders', label: 'Manual Order Entry', icon: PlusCircle, flow: 'F09' }
      ]
    },
    {
      title: 'Fulfilment & Accounts',
      items: [
        { to: '/agent/delivery', label: 'Dispatch & Challans', icon: Truck, flow: 'F12 • F23' },
        { to: '/agent/invoices', label: 'Tax Invoices & Billing', icon: FileText, flow: 'F13 • F23' },
        { to: '/agent/accounts', label: 'Accounts & Ledgers', icon: CreditCard, flow: 'F14 • F24' },
        { to: '/agent/supplier-payments', label: 'Supplier Settlements', icon: Percent, flow: 'Payouts' },
        {
          to: '/agent/complaints',
          label: 'Quality Complaints',
          icon: AlertTriangle,
          flow: 'F15 • F25',
          badge: openComplaintsCount,
          badgeColor: 'bg-rose-500'
        }
      ]
    },
    {
      title: 'Analytics & Governance',
      items: [
        { to: '/agent/reports', label: 'Audit Reports & BI', icon: BarChart3, flow: 'BI' },
        { to: '/agent/settings', label: 'Decisions Matrix', icon: Sliders, flow: 'C01-15' },
        { to: '/agent/data-management', label: 'JSON Data Bridge', icon: Database, flow: 'IO' }
      ]
    }
  ];

  return (
    <aside
      className={`fixed top-0 left-0 z-30 h-screen transition-all duration-300 bg-gradient-to-b from-[#05130d] via-[#091d14] to-[#040e0a] border-r border-emerald-900/40 text-slate-300 flex flex-col shadow-[4px_0_30px_rgba(0,0,0,0.5)] select-none ${
        isCollapsed ? 'w-20' : 'w-72'
      }`}
    >
      {/* Brand Header */}
      <div className="h-18 px-4 flex items-center justify-between border-b border-emerald-900/40 bg-gradient-to-r from-emerald-950/80 via-[#092217]/90 to-transparent shrink-0">
        {!isCollapsed ? (
          <div className="flex items-center space-x-3 overflow-hidden">
            {/* Illuminated Brand Emblem */}
            <div className="relative flex items-center justify-center w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500/25 via-emerald-800/40 to-emerald-950 border border-emerald-500/40 shadow-[0_0_15px_rgba(16,185,129,0.2)] shrink-0">
              <span className="text-2xl select-none">{fpo?.logo || '🌾'}</span>
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#05130d] shadow-[0_0_8px_#34d399]" />
            </div>

            <div className="leading-tight overflow-hidden">
              <h1 className="font-extrabold text-white tracking-tight text-sm truncate max-w-[155px]" title={fpo?.name}>
                {fpo?.shortTitle || fpo?.name || 'Velaan Bay FPO'}
              </h1>
              <div className="flex items-center space-x-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider">
                  Agent ERP Portal
                </span>
              </div>
              <p className="text-[9px] font-mono text-emerald-300/70 truncate max-w-[155px]">
                {fpo?.registrationNumber || 'FPO-TN-2024-88421'}
              </p>
            </div>
          </div>
        ) : (
          <div className="w-full flex justify-center">
            <div className="relative flex items-center justify-center w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500/20 via-emerald-800/30 to-emerald-950 border border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.2)]">
              <span className="text-2xl" title={fpo?.name}>{fpo?.logo || '🌾'}</span>
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 border border-[#05130d]" />
            </div>
          </div>
        )}

        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={`p-2 rounded-xl text-emerald-400/80 hover:text-white hover:bg-emerald-900/50 border border-emerald-800/40 hover:border-emerald-600/60 transition-all duration-150 shadow-xs ${
            isCollapsed ? 'hidden' : 'block'
          }`}
          title={isCollapsed ? 'Expand Navigation' : 'Collapse Navigation'}
        >
          <ChevronLeft size={17} />
        </button>
      </div>

      {/* Operator Cockpit Card */}
      {!isCollapsed ? (
        <div className="mx-3 mt-3 mb-1 p-3 rounded-2xl bg-gradient-to-r from-emerald-950/40 to-slate-900/60 border border-emerald-800/30 backdrop-blur-xs hover:border-emerald-700/50 transition-colors shadow-inner">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white font-black text-xs flex items-center justify-center shadow-md ring-1 ring-emerald-400/40 shrink-0">
                {(user?.name || 'Dr. Senthilvelan').charAt(0)}
              </div>
              <div className="leading-tight overflow-hidden">
                <span className="text-xs font-bold text-slate-100 truncate block">
                  {user?.name || 'Dr. K. Senthilvelan'}
                </span>
                <span className="text-[10px] font-semibold text-emerald-400 flex items-center space-x-1">
                  <ShieldCheck size={11} className="inline text-emerald-400" />
                  <span>{user?.role || 'FPO Admin'}</span>
                </span>
              </div>
            </div>

            <span className="flex items-center space-x-1 bg-emerald-950/90 border border-emerald-500/40 text-emerald-300 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold tracking-wider shrink-0 shadow-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              <span>LIVE</span>
            </span>
          </div>

          {/* Quick Dual-Portal Switcher Shortcut */}
          <Link
            to="/buyer/shop"
            className="mt-2.5 w-full py-1.5 px-3 rounded-xl bg-emerald-950/50 hover:bg-emerald-900/70 border border-emerald-700/40 hover:border-emerald-500/60 text-[11px] font-bold text-emerald-200 flex items-center justify-between transition-all group/store"
            title="Open Buyer Produce Marketplace"
          >
            <span className="flex items-center space-x-1.5">
              <span>🛒</span>
              <span className="text-emerald-100 group-hover/store:text-white">Buyer Marketplace</span>
            </span>
            <ExternalLink size={12} className="text-emerald-400 group-hover/store:translate-x-0.5 transition-transform" />
          </Link>
        </div>
      ) : (
        <div className="my-3 flex flex-col items-center space-y-2">
          <div
            className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-800 text-white font-black text-xs flex items-center justify-center shadow-md ring-1 ring-emerald-400/40 relative cursor-pointer"
            onClick={() => setIsCollapsed(false)}
            title={`${user?.name || 'FPO Admin'} (${user?.role || 'FPO Admin'}) - Click to expand`}
          >
            {(user?.name || 'Dr. Senthilvelan').charAt(0)}
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border border-[#05130d]" />
          </div>
          <button
            onClick={() => setIsCollapsed(false)}
            className="p-1 rounded-lg text-emerald-400 hover:bg-emerald-900/60"
            title="Expand Navigation"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-5 custom-scrollbar">
        {navSections.map((sec, idx) => (
          <div key={idx} className="space-y-1">
            {!isCollapsed && (
              <div className="px-3 pb-1 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-widest text-emerald-400/60">
                <span>{sec.title}</span>
                <span className="w-1 h-1 rounded-full bg-emerald-500/40" />
              </div>
            )}

            <div className="space-y-1">
              {sec.items.map((item, itemIdx) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={itemIdx}
                    to={item.to}
                    className={({ isActive }) =>
                      `relative flex items-center ${
                        isCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
                      } rounded-xl text-xs font-semibold transition-all duration-200 group ${
                        isActive
                          ? 'bg-gradient-to-r from-emerald-600/25 via-emerald-700/15 to-transparent text-white font-bold border border-emerald-500/30 shadow-[0_4px_16px_rgba(16,185,129,0.15)]'
                          : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent'
                      }`
                    }
                    title={isCollapsed ? `${item.label} (${item.flow})` : undefined}
                  >
                    {({ isActive }) => (
                      <>
                        {/* Active Left Neon Marker */}
                        {isActive && !isCollapsed && (
                          <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
                        )}

                        <div className="flex items-center space-x-3 overflow-hidden">
                          <Icon
                            size={18}
                            className={`shrink-0 transition-all duration-200 group-hover:scale-110 ${
                              isActive
                                ? 'text-emerald-300 drop-shadow-[0_0_8px_rgba(52,211,153,0.6)]'
                                : 'text-slate-400 group-hover:text-emerald-400'
                            }`}
                          />
                          {!isCollapsed && (
                            <span className="truncate tracking-tight font-medium group-hover:text-white">
                              {item.label}
                            </span>
                          )}
                        </div>

                        {!isCollapsed && (
                          <div className="flex items-center space-x-1.5 shrink-0">
                            {/* Flow Code Micro-Pill */}
                            <span
                              className={`text-[9.5px] font-mono px-1.5 py-0.5 rounded font-semibold transition-colors ${
                                isActive
                                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 shadow-xs'
                                  : 'bg-slate-800/80 text-slate-400 border border-slate-700/40 group-hover:text-emerald-300 group-hover:border-emerald-700/50'
                              }`}
                            >
                              {item.flow}
                            </span>

                            {/* Notification Counter Badge */}
                            {item.badge > 0 && (
                              <span
                                className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold text-white shadow-sm flex items-center justify-center min-w-[18px] animate-pulse ${
                                  item.badgeColor || 'bg-emerald-600'
                                }`}
                              >
                                {item.badge}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Collapsed Dot Badge */}
                        {isCollapsed && item.badge > 0 && (
                          <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-amber-400 border border-[#05130d] shadow-[0_0_6px_#fbbf24]" />
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Footer System Console */}
      <div className="p-3 border-t border-emerald-900/40 bg-gradient-to-b from-transparent to-[#030a07] text-[11px] shrink-0">
        {!isCollapsed ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[10px] font-medium text-slate-400">
              <span className="flex items-center space-x-1.5">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="text-emerald-300 font-semibold tracking-wide">Single-Origin Sync</span>
              </span>
              <span className="font-mono text-slate-400">Port 5173</span>
            </div>

            <div className="px-2.5 py-1.5 rounded-xl bg-emerald-950/40 border border-emerald-900/50 text-[10px] text-slate-300 flex items-center justify-around font-medium shadow-inner">
              <span title="Total Agricultural Produce in Catalogue">
                <strong className="text-emerald-400 font-bold">{products.length}</strong> Crops
              </span>
              <span className="text-emerald-800">•</span>
              <span title="Active and Historical Orders">
                <strong className="text-emerald-400 font-bold">{orders.length}</strong> Orders
              </span>
              <span className="text-emerald-800">•</span>
              <span title="B2B Wholesale Registered Clients">
                <strong className="text-emerald-400 font-bold">{clients.length}</strong> Clients
              </span>
            </div>
          </div>
        ) : (
          <div className="flex justify-center" title="Single-Origin Storage Active">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
          </div>
        )}
      </div>
    </aside>
  );
};

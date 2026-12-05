import React, { useState, useMemo, useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Users,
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
  Percent,
  PlusCircle,
  Store,
  Layers,
  Search,
  LayoutGrid,
  ClipboardList,
  PackageCheck,
  Receipt,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Menu,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';

export const STAGES = [
  {
    id: 'setup',
    label: 'Setup',
    nextLabel: 'Buyers & Clients',
    nextTo: '/agent/clients',
    icon: LayoutGrid,
    items: [
      { to: '/agent/dashboard', label: 'Executive Dashboard', icon: LayoutDashboard, roles: ['FPO Admin', 'Super Admin', 'Sales Staff', 'QC Staff', 'Accounts Staff', 'Field Staff'] },
      { to: '/agent/fpo-profile', label: 'FPO Profile & Config', icon: Building2, roles: ['FPO Admin', 'Super Admin'] },
      { to: '/agent/suppliers', label: 'Suppliers Directory', icon: Users, roles: ['FPO Admin', 'Super Admin', 'QC Staff', 'Field Staff'] },
      { to: '/agent/settings', label: 'Decisions Matrix', icon: Sliders, roles: ['FPO Admin', 'Super Admin'] }
    ]
  },
  {
    id: 'demand',
    label: 'Buyers & Clients',
    nextLabel: 'Sourcing',
    nextTo: '/agent/offers',
    icon: Store,
    items: [
      { to: '/agent/clients', label: 'Clients Directory', icon: Store, roles: ['FPO Admin', 'Super Admin', 'Sales Staff'] }
    ]
  },
  {
    id: 'sourcing',
    label: 'Sourcing',
    nextLabel: 'Inventory',
    nextTo: '/agent/inventory',
    icon: FileSpreadsheet,
    items: [
      { to: '/agent/offers', label: 'Produce Offers & Neg.', icon: FileSpreadsheet, badgeKey: 'offers', roles: ['FPO Admin', 'Super Admin', 'QC Staff', 'Field Staff'] }
    ]
  },
  {
    id: 'qc',
    label: 'Quality Complaints',
    nextLabel: 'Inventory',
    nextTo: '/agent/inventory',
    icon: CheckCircle2,
    items: [
      // { to: '/agent/quality-control', label: 'Quality Control (QC)', icon: CheckCircle2, badgeKey: 'qc', roles: ['FPO Admin', 'Super Admin', 'QC Staff'] },
      { to: '/agent/complaints', label: 'Complaints', icon: AlertTriangle, badgeKey: 'complaints', roles: ['FPO Admin', 'Super Admin', 'Sales Staff', 'QC Staff', 'Field Staff'] }
    ]
  },
  {
    id: 'inward',
    label: 'Inventory',
    nextLabel: 'Pricing',
    nextTo: '/agent/pricing',
    icon: Warehouse,
    items: [
      { to: '/agent/inventory', label: 'Inventory Matrix', icon: Warehouse, badgeKey: 'stock', roles: ['FPO Admin', 'Super Admin', 'QC Staff', 'Field Staff'] }
    ]
  },
  {
    id: 'packing',
    label: 'Pricing',
    nextLabel: 'Sales & Delivery',
    nextTo: '/agent/orders',
    icon: Tags,
    items: [
      { to: '/agent/pricing', label: 'Pricing & Margins', icon: Tags, roles: ['FPO Admin', 'Super Admin', 'Sales Staff'] },
      { to: '/agent/discounts', label: 'Discounts & Coupons', icon: Percent, roles: ['FPO Admin', 'Super Admin', 'Sales Staff'] },
      { to: '/agent/catalogue', label: 'Produce Catalogue', icon: BookOpen, roles: ['FPO Admin', 'Super Admin', 'Sales Staff'] },
      { to: '/agent/product-details', label: 'Product Details', icon: BookOpen, roles: ['FPO Admin', 'Super Admin', 'Sales Staff'] }
    ]
  },
  {
    id: 'sales',
    label: 'Sales & Delivery',
    nextLabel: 'Billing & Ledgers',
    nextTo: '/agent/invoices',
    icon: Truck,
    items: [
      { to: '/agent/orders', label: 'Orders Queue', icon: ShoppingCart, badgeKey: 'orders', roles: ['FPO Admin', 'Super Admin', 'Sales Staff', 'Accounts Staff'] },
      { to: '/agent/manual-orders', label: 'Manual Order Entry', icon: PlusCircle, roles: ['FPO Admin', 'Super Admin', 'Sales Staff'] },
      { to: '/agent/delivery', label: 'Dispatch & Challans', icon: Truck, roles: ['FPO Admin', 'Super Admin', 'Sales Staff', 'Field Staff'] }
    ]
  },
  {
    id: 'billing',
    label: 'Billing & Ledgers',
    nextLabel: 'Inventory & Audit',
    nextTo: '/agent/reports',
    icon: Receipt,
    items: [
      { to: '/agent/invoices', label: 'Tax Invoices & Billing', icon: FileText, roles: ['FPO Admin', 'Super Admin', 'Accounts Staff'] },
      { to: '/agent/accounts', label: 'Accounts & Ledgers', icon: CreditCard, roles: ['FPO Admin', 'Super Admin', 'Accounts Staff'] },
      { to: '/agent/supplier-payments', label: 'Supplier Settlements', icon: Percent, roles: ['FPO Admin', 'Super Admin', 'Accounts Staff'] }
    ]
  },
  {
    id: 'audit',
    label: 'Inventory & Audit',
    nextLabel: 'Setup',
    nextTo: '/agent/dashboard',
    icon: ClipboardList,
    items: [
      { to: '/agent/reports', label: 'Audit Reports & BI', icon: BarChart3, roles: ['FPO Admin', 'Super Admin', 'Accounts Staff'] },
      { to: '/agent/data-management', label: 'JSON Data Bridge', icon: Database, roles: ['FPO Admin', 'Super Admin'] }
    ]
  }
];

export const Sidebar = ({ isCollapsed = false, setIsCollapsed }) => {
  const { user } = useAuth();
  const { fpo, offers = [], orders = [], complaints = [], stockRequests = [], wholesaleRfqs = [] } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentRole = user?.role || 'FPO Admin';
  const isAdmin = currentRole === 'FPO Admin' || currentRole === 'Super Admin';

  const badges = {
    offers: offers.filter(o => o.status === 'Submitted' || o.status === 'Negotiating').length,
    qc: offers.filter(o => o.status === 'Price Agreed').length,
    stock: stockRequests.filter(r => r.status === 'Pending' || r.status === 'ETA Shared').length,
    rfqs: wholesaleRfqs.filter(r => r.status === 'Pending Agent Review').length,
    orders: orders.filter(o => o.orderStatus === 'Pending' || o.orderStatus === 'Payment Submitted').length,
    complaints: complaints.filter(c => c.status === 'Under Investigation' || c.status === 'Submitted').length
  };

  const filteredStages = useMemo(() => {
    return STAGES.map(stage => ({
      ...stage,
      items: stage.items.filter(item => isAdmin || !item.roles || item.roles.includes(currentRole))
    })).filter(stage => stage.items.length > 0);
  }, [currentRole, isAdmin]);

  const routeStageIndex = useMemo(() => {
    const idx = filteredStages.findIndex(s => s.items.some(i => location.pathname.startsWith(i.to)));
    return idx >= 0 ? idx : 0;
  }, [filteredStages, location.pathname]);

  const [activeStageId, setActiveStageId] = useState(filteredStages[routeStageIndex]?.id || 'setup');

  useEffect(() => {
    if (filteredStages[routeStageIndex]?.id) {
      setActiveStageId(filteredStages[routeStageIndex].id);
    }
  }, [filteredStages, routeStageIndex]);

  const activeStageIdx = Math.max(0, filteredStages.findIndex(s => s.id === activeStageId));
  const activeStage = filteredStages[activeStageIdx] || filteredStages[0];

  const visibleItems = useMemo(() => {
    if (!activeStage) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeStage.items;
    return filteredStages.flatMap(s => s.items).filter(i => i.label.toLowerCase().includes(q));
  }, [activeStage, filteredStages, searchQuery]);

  const initials = (user?.name || 'Dr. Senthilvelan')
    .split(' ')
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      {/* Mobile Trigger */}
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-3 left-3 z-30 p-2 rounded-xl bg-[#042428] text-[#f59e0b] shadow-md"
        aria-label="Open menu"
      >
        <Menu size={20} />
      </button>

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Dual-Rail Dark Teal Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-screen flex shadow-xl transition-transform duration-300 select-none ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Left Icon Rail (64px, #042428) */}
        <div className="w-16 h-full bg-[#042428] border-r border-[#0d444b]/60 flex flex-col items-center py-3.5 shrink-0">
          {/* Brand Logo in Amber-Gold Badge */}
          <button
            type="button"
            onClick={() => {
              navigate('/agent/dashboard');
              setMobileOpen(false);
            }}
            className="w-10 h-10 rounded-xl bg-[#f59e0b] text-slate-950 flex items-center justify-center text-lg font-bold shadow-md mb-5 hover:brightness-105 transition"
            title={fpo?.name || 'Velaan Bay FPO'}
          >
            {fpo?.logo || '🌾'}
          </button>

          {/* Stage Icon Buttons */}
          <div className="flex-1 flex flex-col items-center space-y-1.5 overflow-y-auto w-full px-2">
            {filteredStages.map(stage => {
              const Icon = stage.icon;
              const isStageActive = stage.id === activeStage?.id;
              const stageBadge = stage.items.reduce(
                (sum, it) => sum + (it.badgeKey ? badges[it.badgeKey] || 0 : 0),
                0
              );

              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => {
                    setActiveStageId(stage.id);
                    if (isCollapsed && setIsCollapsed) setIsCollapsed(false);
                    if (stage.items[0]) navigate(stage.items[0].to);
                  }}
                  title={stage.label}
                  className={`relative w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-150 ${
                    isStageActive
                      ? 'bg-[#f59e0b] text-slate-950 shadow-sm'
                      : 'text-[#4dd0c0] hover:bg-[#072f34] hover:text-white'
                  }`}
                >
                  <Icon size={14} />
                  {stageBadge > 0 && !isStageActive && (
                    <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#f59e0b]" />
                  )}
                </button>
              );
            })}
          </div>

          {isCollapsed && setIsCollapsed && (
            <button
              type="button"
              onClick={() => setIsCollapsed(false)}
              className="hidden lg:flex mt-2 w-8 h-8 rounded-lg items-center justify-center bg-[#083238] text-[#f59e0b] hover:bg-[#0d444b] transition"
              title="Expand Menu Panel"
            >
              <ChevronRight size={15} />
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden mt-2 p-2 rounded-xl text-[#4dd0c0] hover:text-white"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Expanded Sub-Navigation Panel (240px on sm+, 220px on xs mobile, #05282d) */}
        {(!isCollapsed || mobileOpen) && (
        <div className="w-[220px] sm:w-[240px] h-full bg-[#05282d] flex flex-col py-4 px-3 text-slate-200 transition-all duration-300">
          {/* Header */}
          <div className="px-2 mb-3.5 flex items-start justify-between gap-1.5">
            <div className="min-w-0">
              <h1 className="font-heading font-bold text-[13px] leading-snug text-white">
                {fpo?.shortTitle || fpo?.name || 'Velaan Bay FPO'}
              </h1>
              <p className="text-[11px] text-[#4dd0c0]/80 font-medium mt-0.5">
                Operations Control
              </p>
            </div>
            {setIsCollapsed && (
              <button
                type="button"
                onClick={() => setIsCollapsed(true)}
                className="hidden lg:flex p-1 rounded-lg text-[#4dd0c0] hover:text-white hover:bg-[#083238] transition shrink-0"
                title="Collapse Menu Panel"
              >
                <ChevronLeft size={15} />
              </button>
            )}
          </div>

          {/* Search Bar */}
          <div className="relative mb-4">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4d868e]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search modules..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#083238] border border-[#0d444b] text-xs text-white placeholder:text-[#4d868e] focus:outline-none focus:border-[#f59e0b]/70 transition"
            />
          </div>

          {/* Section Header */}
          <div className="px-2 mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#f59e0b]">
              {activeStage?.label}
            </span>
            <span className="text-[11px] font-mono text-[#4dd0c0]/70 tabular-nums">
              {activeStageIdx + 1}/{filteredStages.length}
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 overflow-y-auto space-y-1">
            {visibleItems.map(item => {
              const Icon = item.icon;
              const count = item.badgeKey ? badges[item.badgeKey] || 0 : 0;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between transition-all duration-150 text-xs ${
                      isActive
                        ? 'bg-[#f59e0b] text-slate-950 font-bold rounded-2xl px-3.5 py-2.5 shadow-sm'
                        : 'text-slate-200 hover:bg-[#072f34] hover:text-white rounded-xl px-2 py-2 font-medium'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                            isActive ? 'bg-slate-950/10 text-slate-950' : 'bg-[#08353b] text-[#2dd4bf]'
                          }`}
                        >
                          <Icon size={12} />
                        </span>
                        <span className="truncate">{item.label}</span>
                      </div>
                      {count > 0 && (
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold tabular-nums ${
                            isActive ? 'bg-slate-950 text-[#f59e0b]' : 'bg-[#f59e0b]/20 text-[#f59e0b]'
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Sidebar Footer: Next Step + User Profile Chip */}
          <div className="pt-3 mt-2 border-t border-[#0d444b] space-y-2.5">
            {activeStage?.nextTo && (
              <button
                type="button"
                onClick={() => {
                  navigate(activeStage.nextTo);
                  setMobileOpen(false);
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#083238] border border-[#0d444b] hover:border-[#f59e0b]/60 text-xs transition"
              >
                <div className="text-left overflow-hidden">
                  <span className="text-[10px] uppercase tracking-wider text-[#4dd0c0]/70 block">
                    Next Stage
                  </span>
                  <span className="font-semibold text-white truncate block">
                    {activeStage.nextLabel}
                  </span>
                </div>
                <ArrowRight size={14} className="text-[#f59e0b] shrink-0" />
              </button>
            )}

            <div className="flex items-center space-x-2.5 px-2 py-1">
              <div className="w-8 h-8 rounded-full bg-[#0f766e] text-white font-bold text-xs flex items-center justify-center shrink-0">
                {initials}
              </div>
              <div className="leading-tight overflow-hidden">
                <p className="text-xs font-semibold text-white truncate">
                  {user?.name || 'Dr. K. Senthilvelan'}
                </p>
                <p className="text-[10px] text-[#4dd0c0]/80 truncate">
                  {currentRole}
                </p>
              </div>
            </div>
          </div>
        </div>
        )}
      </aside>
    </>
  );
};

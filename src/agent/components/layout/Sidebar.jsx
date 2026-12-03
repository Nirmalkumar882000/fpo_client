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
  Settings,
  ClipboardList,
  PackageCheck,
  Receipt,
  ChevronDown,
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
    nextLabel: 'Buyer Demand',
    icon: Settings,
    items: [
      { to: '/agent/dashboard', label: 'Executive Dashboard', icon: LayoutDashboard, roles: ['FPO Admin', 'Super Admin', 'Sales Staff', 'QC Staff', 'Accounts Staff', 'Field Staff'] },
      { to: '/agent/fpo-profile', label: 'FPO Profile & Config', icon: Building2, roles: ['FPO Admin', 'Super Admin'] },
      { to: '/agent/suppliers', label: 'Suppliers Directory', icon: Users, roles: ['FPO Admin', 'Super Admin', 'QC Staff', 'Field Staff'] },
      { to: '/agent/settings', label: 'Decisions Matrix', icon: Sliders, roles: ['FPO Admin', 'Super Admin'] }
    ]
  },
  {
    id: 'demand',
    label: 'Buyer Demand',
    nextLabel: 'Sourcing',
    icon: Store,
    items: [
      { to: '/agent/clients', label: 'Clients & B2B Buyers', icon: Store, roles: ['FPO Admin', 'Super Admin', 'Sales Staff'] },
      { to: '/agent/wholesale', label: 'Wholesale B2B & RFQs', icon: Layers, badgeKey: 'rfqs', roles: ['FPO Admin', 'Super Admin', 'Sales Staff', 'Accounts Staff'] }
    ]
  },
  {
    id: 'sourcing',
    label: 'Sourcing',
    nextLabel: 'Inward',
    icon: FileSpreadsheet,
    items: [
      { to: '/agent/offers', label: 'Produce Offers & Neg.', icon: FileSpreadsheet, badgeKey: 'offers', roles: ['FPO Admin', 'Super Admin', 'QC Staff', 'Field Staff'] }
    ]
  },
  {
    id: 'inward',
    label: 'Inward',
    nextLabel: 'QC',
    icon: Warehouse,
    items: [
      { to: '/agent/inventory', label: 'Inventory Matrix', icon: Warehouse, badgeKey: 'stock', roles: ['FPO Admin', 'Super Admin', 'QC Staff', 'Field Staff'] }
    ]
  },
  {
    id: 'qc',
    label: 'QC',
    nextLabel: 'Packing',
    icon: CheckCircle2,
    items: [
      { to: '/agent/quality-control', label: 'Quality Control (QC)', icon: CheckCircle2, badgeKey: 'qc', roles: ['FPO Admin', 'Super Admin', 'QC Staff'] },
      { to: '/agent/complaints', label: 'Quality Complaints', icon: AlertTriangle, badgeKey: 'complaints', roles: ['FPO Admin', 'Super Admin', 'Sales Staff', 'QC Staff', 'Field Staff'] }
    ]
  },
  {
    id: 'packing',
    label: 'Packing',
    nextLabel: 'Sales & Delivery',
    icon: PackageCheck,
    items: [
      { to: '/agent/pricing', label: 'Pricing & Margins', icon: Tags, roles: ['FPO Admin', 'Super Admin', 'Sales Staff'] },
      { to: '/agent/discounts', label: 'Discounts & Coupons', icon: Percent, roles: ['FPO Admin', 'Super Admin', 'Sales Staff'] },
      { to: '/agent/catalogue', label: 'Produce Catalogue', icon: BookOpen, roles: ['FPO Admin', 'Super Admin', 'Sales Staff'] }
    ]
  },
  {
    id: 'sales',
    label: 'Sales & Delivery',
    nextLabel: 'Billing & Ledgers',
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
    icon: ClipboardList,
    items: [
      { to: '/agent/reports', label: 'Audit Reports & BI', icon: BarChart3, roles: ['FPO Admin', 'Super Admin', 'Accounts Staff'] },
      { to: '/agent/data-management', label: 'JSON Data Bridge', icon: Database, roles: ['FPO Admin', 'Super Admin'] }
    ]
  }
];

export const Sidebar = () => {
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
    const q = searchQuery.trim().toLowerCase();
    return STAGES.map(stage => {
      const roleItems = stage.items.filter(
        item => isAdmin || !item.roles || item.roles.includes(currentRole)
      );
      const matchingItems = q
        ? roleItems.filter(
            item =>
              item.label.toLowerCase().includes(q) ||
              stage.label.toLowerCase().includes(q)
          )
        : roleItems;
      return { ...stage, items: matchingItems };
    }).filter(stage => stage.items.length > 0);
  }, [currentRole, isAdmin, searchQuery]);

  const activeStageId = useMemo(() => {
    return (
      filteredStages.find(s => s.items.some(i => location.pathname.startsWith(i.to)))?.id ||
      'setup'
    );
  }, [filteredStages, location.pathname]);

  const [openMenus, setOpenMenus] = useState({ [activeStageId]: true });

  useEffect(() => {
    setOpenMenus(prev => ({ ...prev, [activeStageId]: true }));
  }, [activeStageId]);

  const toggleMenu = (id) => {
    setOpenMenus(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <>
      {/* Mobile Trigger */}
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-3.5 left-3.5 z-40 p-2 rounded-xl bg-[#007D6B] text-white shadow-md"
        aria-label="Open menu"
      >
        <Menu size={20} />
      </button>

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Light Green Menu & Submenu Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-screen w-64 bg-[#EAF6F0] text-[#081E24] border-r border-[#C8E4D6] flex flex-col shadow-sm transition-transform duration-300 select-none ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#C8E4D6] bg-[#DFF1E8] shrink-0">
          <button
            type="button"
            onClick={() => {
              navigate('/agent/dashboard');
              setMobileOpen(false);
            }}
            className="flex items-center space-x-2.5 text-left overflow-hidden"
          >
            <div className="w-9 h-9 rounded-xl bg-[#007D6B] text-white flex items-center justify-center text-lg shadow-xs shrink-0">
              {fpo?.logo || '🌾'}
            </div>
            <div className="leading-tight overflow-hidden">
              <h1 className="font-heading font-bold text-sm text-[#00353E] truncate">
                {fpo?.shortTitle || fpo?.name || 'Velaan Bay FPO'}
              </h1>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#007D6B]">
                Agent Portal
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[#00353E] hover:bg-[#C8E4D6]/60"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search Input */}
        <div className="p-3 border-b border-[#C8E4D6]/70">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#007D6B]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search menu..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-[#C8E4D6] text-xs text-[#081E24] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#007D6B]"
            />
          </div>
        </div>

        {/* Menu & Submenu List */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1.5">
          {filteredStages.map(stage => {
            const StageIcon = stage.icon;
            const isOpen = searchQuery.trim() ? true : !!openMenus[stage.id];
            const isStageActive = stage.id === activeStageId;
            const stageBadgeCount = stage.items.reduce(
              (sum, it) => sum + (it.badgeKey ? badges[it.badgeKey] || 0 : 0),
              0
            );

            return (
              <div key={stage.id} className="space-y-1">
                {/* Parent Menu */}
                <button
                  type="button"
                  onClick={() => toggleMenu(stage.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                    isStageActive
                      ? 'bg-[#D2ECE0] text-[#00353E]'
                      : 'text-[#081E24]/80 hover:bg-[#DCF0E6]'
                  }`}
                >
                  <div className="flex items-center space-x-2.5 overflow-hidden">
                    <StageIcon size={16} className="text-[#007D6B] shrink-0" />
                    <span className="truncate font-heading">{stage.label}</span>
                  </div>
                  <div className="flex items-center space-x-1.5 shrink-0">
                    {stageBadgeCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#007D6B] text-white text-[10px] font-mono font-bold">
                        {stageBadgeCount}
                      </span>
                    )}
                    {isOpen ? (
                      <ChevronDown size={14} className="text-[#007D6B]" />
                    ) : (
                      <ChevronRight size={14} className="text-slate-500" />
                    )}
                  </div>
                </button>

                {/* Submenu Items */}
                {isOpen && (
                  <div className="ml-4 pl-2.5 border-l-2 border-[#BCE0CE] space-y-0.5">
                    {stage.items.map(item => {
                      const SubIcon = item.icon;
                      const count = item.badgeKey ? badges[item.badgeKey] || 0 : 0;
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          onClick={() => setMobileOpen(false)}
                          className={({ isActive }) =>
                            `flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-all ${
                              isActive
                                ? 'bg-[#007D6B] text-white font-semibold shadow-xs'
                                : 'text-[#081E24]/80 hover:bg-[#DCF0E6] hover:text-[#00353E] font-medium'
                            }`
                          }
                        >
                          {({ isActive }) => (
                            <>
                              <div className="flex items-center space-x-2 overflow-hidden">
                                <SubIcon
                                  size={14}
                                  className={isActive ? 'text-white shrink-0' : 'text-[#007D6B] shrink-0'}
                                />
                                <span className="truncate">{item.label}</span>
                              </div>
                              {count > 0 && (
                                <span
                                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold ${
                                    isActive
                                      ? 'bg-white text-[#007D6B]'
                                      : 'bg-[#F5AE39] text-[#081E24]'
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
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer Role Pill */}
        <div className="p-3 border-t border-[#C8E4D6] bg-[#DFF1E8] flex items-center justify-between text-xs">
          <span className="font-semibold text-[#00353E] truncate">{user?.role || 'FPO Admin'}</span>
          <span className="inline-flex items-center space-x-1 text-[10px] font-bold text-[#007D6B]">
            <span className="w-2 h-2 rounded-full bg-[#007D6B]" />
            <span>LIVE</span>
          </span>
        </div>
      </aside>
    </>
  );
};

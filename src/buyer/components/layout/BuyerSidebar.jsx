import React, { useState, useMemo, useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Store,
  Layers,
  ShoppingCart,
  Package,
  User,
  AlertTriangle,
  Search,
  ShoppingBag,
  ClipboardList,
  ArrowRight,
  Menu,
  X
} from 'lucide-react';
import { useBuyer } from '../../context/BuyerContext';
import { useCart } from '../../context/CartContext';

const BUYER_STAGES = [
  {
    id: 'marketplace',
    label: 'Marketplace',
    nextLabel: 'Orders & Cart',
    nextTo: '/buyer/orders',
    icon: Store,
    items: [
      { to: '/buyer', label: 'Browse Farm Produce', icon: ShoppingBag, exact: true },
      { to: '/buyer/wholesale', label: 'Wholesale B2B & RFQs', icon: Layers }
    ]
  },
  {
    id: 'orders',
    label: 'Orders & Cart',
    nextLabel: 'Account & Support',
    nextTo: '/buyer/profile',
    icon: ClipboardList,
    items: [
      { to: '/buyer/cart', label: 'Shopping Cart', icon: ShoppingCart, badgeKey: 'cart' },
      { to: '/buyer/orders', label: 'My Orders', icon: Package, badgeKey: 'orders' }
    ]
  },
  {
    id: 'account',
    label: 'Account & Support',
    nextLabel: 'Marketplace',
    nextTo: '/buyer',
    icon: User,
    items: [
      { to: '/buyer/profile', label: 'Buyer Profile', icon: User },
      { to: '/buyer/complaints', label: 'Support & Complaints', icon: AlertTriangle }
    ]
  }
];

export const BuyerSidebar = () => {
  const { currentBuyer, buyerOrders = [] } = useBuyer();
  const { cartItems = [] } = useCart();
  const location = useLocation();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const badges = {
    cart: cartItems.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0),
    orders: buyerOrders.filter(o => o.orderStatus === 'Pending' || o.orderStatus === 'Dispatched').length
  };

  const routeStageIdx = useMemo(() => {
    const idx = BUYER_STAGES.findIndex(s =>
      s.items.some(i => (i.exact ? location.pathname === i.to : location.pathname.startsWith(i.to)))
    );
    return idx >= 0 ? idx : 0;
  }, [location.pathname]);

  const [activeStageId, setActiveStageId] = useState(BUYER_STAGES[routeStageIdx]?.id || 'marketplace');

  useEffect(() => {
    if (BUYER_STAGES[routeStageIdx]?.id) {
      setActiveStageId(BUYER_STAGES[routeStageIdx].id);
    }
  }, [routeStageIdx]);

  const activeStageIdx = Math.max(0, BUYER_STAGES.findIndex(s => s.id === activeStageId));
  const activeStage = BUYER_STAGES[activeStageIdx] || BUYER_STAGES[0];

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeStage.items;
    return BUYER_STAGES.flatMap(s => s.items).filter(i => i.label.toLowerCase().includes(q));
  }, [activeStage, searchQuery]);

  const initials = (currentBuyer?.name || 'Buyer Account')
    .split(' ')
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed bottom-20 left-4 z-40 p-2.5 rounded-xl bg-[#042428] text-[#f59e0b] shadow-lg"
        aria-label="Open buyer menu"
      >
        <Menu size={20} />
      </button>

      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Dual-Rail Dark Teal Buyer Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-screen flex shadow-xl transition-transform duration-300 select-none ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Left Icon Rail (64px, #042428) */}
        <div className="w-16 h-full bg-[#042428] border-r border-[#0d444b]/60 flex flex-col items-center py-3.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              navigate('/buyer');
              setMobileOpen(false);
            }}
            className="w-10 h-10 rounded-xl bg-[#f59e0b] text-slate-950 flex items-center justify-center text-lg font-bold shadow-md mb-5 hover:brightness-105 transition"
            title="Velaan Bay Marketplace"
          >
            🌾
          </button>

          <div className="flex-1 flex flex-col items-center space-y-1.5 w-full px-2">
            {BUYER_STAGES.map(stage => {
              const Icon = stage.icon;
              const isStageActive = stage.id === activeStage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => {
                    setActiveStageId(stage.id);
                    if (stage.items[0]) navigate(stage.items[0].to);
                  }}
                  title={stage.label}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-150 ${
                    isStageActive
                      ? 'bg-[#f59e0b] text-slate-950 shadow-sm'
                      : 'text-[#4dd0c0] hover:bg-[#072f34] hover:text-white'
                  }`}
                >
                  <Icon size={18} />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden mt-2 p-2 rounded-xl text-[#4dd0c0] hover:text-white"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Expanded Sub-Navigation Panel (240px, #05282d) */}
        <div className="w-[240px] h-full bg-[#05282d] flex flex-col py-4 px-3 text-slate-200">
          <div className="px-2 mb-3.5">
            <h1 className="font-heading font-bold text-sm text-white truncate">Velaan Bay</h1>
            <p className="text-[11px] text-[#4dd0c0]/80 font-medium truncate">Buyer Marketplace</p>
          </div>

          <div className="relative mb-4">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4d868e]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search buyer menu..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#083238] border border-[#0d444b] text-xs text-white placeholder:text-[#4d868e] focus:outline-none focus:border-[#f59e0b]/70 transition"
            />
          </div>

          <div className="px-2 mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#f59e0b]">
              {activeStage.label}
            </span>
            <span className="text-[11px] font-mono text-[#4dd0c0]/70 tabular-nums">
              {activeStageIdx + 1}/{BUYER_STAGES.length}
            </span>
          </div>

          <nav className="flex-1 overflow-y-auto space-y-1">
            {visibleItems.map(item => {
              const Icon = item.icon;
              const count = item.badgeKey ? badges[item.badgeKey] || 0 : 0;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.exact}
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
                      <div className="flex items-center space-x-2.5 overflow-hidden">
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                            isActive ? 'bg-slate-950/10 text-slate-950' : 'bg-[#08353b] text-[#2dd4bf]'
                          }`}
                        >
                          <Icon size={14} />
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

          <div className="pt-3 mt-2 border-t border-[#0d444b] space-y-2.5">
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
                  Next Section
                </span>
                <span className="font-semibold text-white truncate block">{activeStage.nextLabel}</span>
              </div>
              <ArrowRight size={14} className="text-[#f59e0b] shrink-0" />
            </button>

            <div className="flex items-center space-x-2.5 px-2 py-1">
              <div className="w-8 h-8 rounded-full bg-[#0f766e] text-white font-bold text-xs flex items-center justify-center shrink-0">
                {initials}
              </div>
              <div className="leading-tight overflow-hidden">
                <p className="text-xs font-semibold text-white truncate">
                  {currentBuyer?.name || 'Buyer Account'}
                </p>
                <p className="text-[10px] text-[#4dd0c0]/80 truncate">Verified Buyer</p>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

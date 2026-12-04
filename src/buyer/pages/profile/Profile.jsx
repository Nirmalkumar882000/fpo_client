import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  User, MapPin, Phone, Mail, Plus, CheckCircle2, Building2, 
  CreditCard, ShieldCheck, ArrowRightLeft, Briefcase, Award, BellRing, Layers
} from 'lucide-react';
import { useBuyerAuth } from '../../context/AuthContext';
import { useBuyer } from '../../context/BuyerContext';
import { computeClientCreditSummary, isWholesaleClient, WHOLESALE_SLABS } from '../../../shared/utils/wholesaleEngine';

export const Profile = () => {
  const { user } = useBuyerAuth();
  const { addresses, saveAddress, clients = [], activeClient, switchClient, orders = [], stockRequests = [] } = useBuyer();

  const creditSummary = computeClientCreditSummary(activeClient, orders);
  const isWholesale = isWholesaleClient(activeClient);
  const myStockRequests = stockRequests.filter(r => !activeClient?.id || r.clientId === activeClient.id);

  const [newAddr, setNewAddr] = useState({
    name: activeClient?.name || user?.name || '',
    phone: activeClient?.phone || user?.phone || '',
    address: '',
    district: activeClient?.district || 'Coimbatore',
    pincode: activeClient?.pincode || '641012'
  });
  const [showAddForm, setShowAddForm] = useState(false);

  const handleAddAddress = (e) => {
    e.preventDefault();
    saveAddress(newAddr);
    setShowAddForm(false);
    setNewAddr({ 
      name: activeClient?.name || user?.name || '', 
      phone: activeClient?.phone || user?.phone || '', 
      address: '', 
      district: activeClient?.district || 'Coimbatore', 
      pincode: activeClient?.pincode || '641012' 
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Client Account & Buyer Profile</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your registered B2B wholesale client profile, credit limits, and delivery destinations.
          </p>
        </div>
      </div>

      {/* Multi-Client Switcher Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-green-800 text-white rounded-3xl p-4 sm:p-6 shadow-md space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center text-emerald-200 shrink-0">
              <Building2 size={24} />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-300 block">
                Active B2B Client Profile
              </span>
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight truncate">
                {activeClient?.businessName || activeClient?.name || 'Aarogya Natural Stores'}
              </h2>
              <p className="text-xs text-emerald-200/90">
                {activeClient?.category} • GSTIN: <span className="font-mono">{activeClient?.gstNumber}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 bg-emerald-950/70 p-2 rounded-2xl border border-emerald-700/50 w-full md:w-auto">
            <span className="text-xs text-emerald-300 font-semibold pl-1 sm:pl-2 shrink-0">Switch Client:</span>
            <select
              value={activeClient?.id}
              onChange={(e) => switchClient(e.target.value)}
              className="w-full sm:w-auto bg-emerald-900 text-white text-xs font-bold py-1.5 px-3 rounded-xl border border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-400 cursor-pointer"
            >
              {clients.map(c => (
                <option key={c.id} value={c.id}>
                  {c.businessName || c.name} ({c.district})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Client KPI Tiles (Live Synced with Wholesale Orders & Credit Ledger) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-emerald-700/40 text-xs">
          <div className="bg-white/5 rounded-xl p-2.5">
            <span className="text-emerald-300 text-[10px] block font-semibold">Account Category</span>
            <span className="font-bold">{activeClient?.type || 'Wholesale Buyer'}</span>
          </div>
          <div className="bg-white/5 rounded-xl p-2.5">
            <span className="text-emerald-300 text-[10px] block font-semibold">Available Credit / Limit</span>
            <span className="font-bold">
              ₹{creditSummary.availableCredit.toLocaleString('en-IN')} / ₹{creditSummary.creditLimit.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="bg-white/5 rounded-xl p-2.5">
            <span className="text-emerald-300 text-[10px] block font-semibold">Completed / Active Orders</span>
            <span className="font-bold">{creditSummary.liveOrdersCount} Orders</span>
          </div>
          <div className="bg-white/5 rounded-xl p-2.5">
            <span className="text-emerald-300 text-[10px] block font-semibold">Lifetime FPO Procurement</span>
            <span className="font-bold">₹{creditSummary.liveLifetimeSpend.toLocaleString('en-IN')}</span>
          </div>
        </div>

        {/* Wholesale Credit Utilization Progress Bar */}
        {isWholesale && creditSummary.creditLimit > 0 && (
          <div className="bg-emerald-950/60 border border-emerald-700/50 rounded-2xl p-3 space-y-1.5 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px]">
              <span className="font-semibold text-emerald-200">
                Wholesale Net-30 Credit Utilization: {creditSummary.utilizationPercent}% Used
                {creditSummary.usedCredit > 0 && ` (Pending Dues: ₹${creditSummary.usedCredit.toLocaleString('en-IN')})`}
              </span>
              <span className="font-bold text-amber-300">
                Slabs Active: 25+ (-5%) • 50+ (-8%) • 100+ (-12%)
              </span>
            </div>
            <div className="w-full h-2 bg-emerald-900 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  creditSummary.utilizationPercent > 80 ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
                style={{ width: `${creditSummary.utilizationPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Personal / Authorized Officer Details */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-800 text-white flex items-center justify-center font-bold text-lg">
              {activeClient?.name?.charAt(0) || user?.name?.charAt(0) || 'B'}
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Authorized Signatory</span>
              <h3 className="font-bold text-slate-900 text-base">{activeClient?.name || user?.name}</h3>
            </div>
          </div>

          <div className="space-y-3 pt-2 text-xs border-t border-slate-100">
            <div>
              <span className="text-slate-400 block text-[10px] font-semibold">Official Business Email</span>
              <span className="font-medium text-slate-800">{activeClient?.email || user?.email}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] font-semibold">Contact Mobile</span>
              <span className="font-mono font-medium text-slate-800">{activeClient?.phone || user?.phone}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] font-semibold">Registered Billing Office</span>
              <p className="text-slate-600 mt-0.5 leading-relaxed">
                {activeClient?.billingAddress || 'No. 42, Cross Cut Road, Gandhipuram, Coimbatore - 641012'}
              </p>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] font-semibold">Preferred Payment Mode</span>
              <span className="font-medium text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded text-[11px] inline-block mt-0.5">
                {activeClient?.preferredPaymentMode || 'Razorpay Gateway (NetBanking)'}
              </span>
            </div>
          </div>
        </div>

        {/* Addresses list */}
        <div className="md:col-span-2 bg-white p-4 sm:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Saved Warehouses & Delivery Sites ({addresses.length})
              </h3>
              <p className="text-[11px] text-slate-400">Shipment destinations configured for this buyer account</p>
            </div>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center space-x-1 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 rounded-xl transition"
            >
              <Plus size={14} />
              <span>Add Destination</span>
            </button>
          </div>

          {showAddForm && (
            <form onSubmit={handleAddAddress} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 text-xs animate-in fade-in duration-150">
              <h4 className="font-bold text-slate-800">Add New Destination Hub</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Recipient Contact Name"
                  required
                  value={newAddr.name}
                  onChange={(e) => setNewAddr({ ...newAddr, name: e.target.value })}
                  className="p-2.5 bg-white border border-slate-200 rounded-xl"
                />
                <input
                  type="text"
                  placeholder="Contact Mobile"
                  required
                  value={newAddr.phone}
                  onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                  className="p-2.5 bg-white border border-slate-200 rounded-xl"
                />
                <input
                  type="text"
                  placeholder="Full Street Address / Hub Bay"
                  required
                  value={newAddr.address}
                  onChange={(e) => setNewAddr({ ...newAddr, address: e.target.value })}
                  className="sm:col-span-2 p-2.5 bg-white border border-slate-200 rounded-xl"
                />
                <input
                  type="text"
                  placeholder="District"
                  required
                  value={newAddr.district}
                  onChange={(e) => setNewAddr({ ...newAddr, district: e.target.value })}
                  className="p-2.5 bg-white border border-slate-200 rounded-xl"
                />
                <input
                  type="text"
                  placeholder="Pincode"
                  required
                  value={newAddr.pincode}
                  onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                  className="p-2.5 bg-white border border-slate-200 rounded-xl font-mono"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-1.5 text-slate-500 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 text-white font-bold rounded-xl shadow-xs hover:bg-emerald-800 transition"
                >
                  Save Destination
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {addresses.map((addr) => (
              <div key={addr.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 text-xs space-y-1 hover:border-emerald-200 transition">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-900">{addr.recipient || addr.name || activeClient?.name}</span>
                  {addr.isDefault && (
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                      Primary Delivery Site
                    </span>
                  )}
                </div>
                <p className="text-slate-600">{addr.addressLine1 || addr.address}, {addr.district || addr.city} - {addr.pincode}</p>
                <p className="text-slate-500 font-mono text-[11px]">Phone: {addr.phone || activeClient?.phone}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Buyer Out-of-Stock Notify Me Requests (C12) & Wholesale Trade Benefits */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-2">
              <BellRing size={16} className="text-amber-600" />
              <h3 className="font-bold text-slate-900 text-sm">My Restock Alerts ("Notify Me" / C12)</h3>
            </div>
            <span className="text-[11px] font-bold bg-amber-50 text-amber-800 px-2.5 py-0.5 rounded-full">
              {myStockRequests.length} Requests
            </span>
          </div>

          {myStockRequests.length === 0 ? (
            <p className="text-xs text-slate-500">
              No out-of-stock requests submitted yet. Click "Notify Me" on any out-of-stock produce card to alert our Agent desk.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto">
              {myStockRequests.map(req => (
                <div key={req.id} className="p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono font-bold text-slate-700">{req.id}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        req.status === 'Restocked & Notified'
                          ? 'bg-emerald-100 text-emerald-800'
                          : req.status === 'ETA Shared'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}>
                        {req.status}
                      </span>
                    </div>
                    <p className="font-bold text-slate-900 mt-0.5">{req.productName}</p>
                    <p className="text-[11px] text-slate-500">
                      Asked: {req.requestedQuantity} {req.unit} • Channel: {req.preferredChannel}
                      {req.etaDate ? ` • ETA: ${req.etaDate}` : ''}
                    </p>
                  </div>
                  {req.status === 'Restocked & Notified' && (
                    <Link
                      to={`/buyer/product/${req.productId}`}
                      className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-[11px] shrink-0"
                    >
                      Order Now →
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
            <Layers size={16} className="text-indigo-700" />
            <h3 className="font-bold text-slate-900 text-sm">B2B Wholesale Pricing & Credit Terms</h3>
          </div>
          <div className="space-y-2 text-xs">
            {WHOLESALE_SLABS.slice().reverse().map(slab => (
              <div key={slab.minQty} className="flex items-center justify-between p-2.5 bg-indigo-50/50 border border-indigo-100 rounded-xl">
                <span className="font-semibold text-slate-800">{slab.label}</span>
                <span className="font-extrabold text-indigo-800">{slab.badge}</span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Wholesale accounts receive automatic volume discounts across all agricultural produce in the cart, GST-compliant B2B tax invoices, and optional Net-30 FPO credit settlement.
          </p>
          <Link
            to="/buyer/shop"
            className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl flex items-center justify-center space-x-2 transition"
          >
            <Building2 size={14} />
            <span>Browse Produce Marketplace →</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

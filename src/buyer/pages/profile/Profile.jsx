import React, { useState } from 'react';
import { 
  User, MapPin, Phone, Mail, Plus, CheckCircle2, Building2, 
  CreditCard, ShieldCheck, ArrowRightLeft, Briefcase, Award 
} from 'lucide-react';
import { useBuyerAuth } from '../../context/AuthContext';
import { useBuyer } from '../../context/BuyerContext';

export const Profile = () => {
  const { user } = useBuyerAuth();
  const { addresses, saveAddress, clients = [], activeClient, switchClient } = useBuyer();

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
      <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-green-800 text-white rounded-3xl p-6 shadow-md space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center text-emerald-200">
              <Building2 size={24} />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-300 block">
                Active B2B Client Profile
              </span>
              <h2 className="text-xl font-extrabold tracking-tight">
                {activeClient?.businessName || activeClient?.name || 'Aarogya Natural Stores'}
              </h2>
              <p className="text-xs text-emerald-200/90">
                {activeClient?.category} • GSTIN: <span className="font-mono">{activeClient?.gstNumber}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 bg-emerald-950/70 p-2 rounded-2xl border border-emerald-700/50">
            <span className="text-xs text-emerald-300 font-semibold pl-2">Switch Client:</span>
            <select
              value={activeClient?.id}
              onChange={(e) => switchClient(e.target.value)}
              className="bg-emerald-900 text-white text-xs font-bold py-1.5 px-3 rounded-xl border border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-400 cursor-pointer"
            >
              {clients.map(c => (
                <option key={c.id} value={c.id}>
                  {c.businessName || c.name} ({c.district})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Client KPI Tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-emerald-700/40 text-xs">
          <div className="bg-white/5 rounded-xl p-2.5">
            <span className="text-emerald-300 text-[10px] block font-semibold">Account Category</span>
            <span className="font-bold">{activeClient?.type || 'Wholesale Buyer'}</span>
          </div>
          <div className="bg-white/5 rounded-xl p-2.5">
            <span className="text-emerald-300 text-[10px] block font-semibold">Credit Limit</span>
            <span className="font-bold">₹{(activeClient?.creditLimit || 200000).toLocaleString('en-IN')}</span>
          </div>
          <div className="bg-white/5 rounded-xl p-2.5">
            <span className="text-emerald-300 text-[10px] block font-semibold">Completed Orders</span>
            <span className="font-bold">{activeClient?.ordersCount || 8} Orders</span>
          </div>
          <div className="bg-white/5 rounded-xl p-2.5">
            <span className="text-emerald-300 text-[10px] block font-semibold">Lifetime FPO Procurement</span>
            <span className="font-bold">₹{(activeClient?.lifetimeSpend || 142500).toLocaleString('en-IN')}</span>
          </div>
        </div>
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
        <div className="md:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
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
              <div className="grid grid-cols-2 gap-3">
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
                  className="col-span-2 p-2.5 bg-white border border-slate-200 rounded-xl"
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
    </div>
  );
};

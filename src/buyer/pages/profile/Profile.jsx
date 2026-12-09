import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  User, MapPin, Phone, Mail, Plus, CheckCircle2, Building2, 
  CreditCard, ShieldCheck, ArrowRightLeft, Briefcase, Award, BellRing, Layers, Edit3, Save
} from 'lucide-react';
import { useBuyerAuth } from '../../context/AuthContext';
import { useBuyer } from '../../context/BuyerContext';
import { computeClientCreditSummary, isWholesaleClient, WHOLESALE_SLABS } from '../../../shared/utils/wholesaleEngine';
import { DigipinMapPicker } from '../../../shared/components/DigipinMapPicker';

export const Profile = () => {
  const { user } = useBuyerAuth();
  const { addresses, saveAddress, updateClientProfile, clients = [], activeClient, switchClient, orders = [], stockRequests = [] } = useBuyer();

  const creditSummary = computeClientCreditSummary(activeClient, orders);
  const isWholesale = isWholesaleClient(activeClient);
  const myStockRequests = stockRequests.filter(r => !activeClient?.id || r.clientId === activeClient.id);

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: activeClient?.name || user?.name || '',
    email: activeClient?.email || user?.email || '',
    phone: activeClient?.phone || user?.phone || '',
    billingAddress: activeClient?.billingAddress || ''
  });

  const handleOpenEditProfile = () => {
    setProfileForm({
      name: activeClient?.name || user?.name || '',
      email: activeClient?.email || user?.email || '',
      phone: activeClient?.phone || user?.phone || '',
      billingAddress: activeClient?.billingAddress || 'No. 42, Cross Cut Road, Gandhipuram, Coimbatore - 641012'
    });
    setIsEditingProfile(true);
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    updateClientProfile(profileForm);
    setIsEditingProfile(false);
  };

  const [newAddr, setNewAddr] = useState({
    name: activeClient?.name || user?.name || '',
    phone: activeClient?.phone || user?.phone || '',
    address: '',
    district: activeClient?.district || 'Coimbatore',
    pincode: activeClient?.pincode || '641012',
    digipin: ''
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
      pincode: activeClient?.pincode || '641012',
      digipin: ''
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">My Buyer Profile</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your profile details, saved delivery addresses, and DIGIPIN locations.
          </p>
        </div>
      </div>

      {/* Multi-Client Switcher Banner removed for common buyer portal */}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Personal / Authorized Officer Details */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-800 text-white flex items-center justify-center font-bold text-lg">
                {activeClient?.name?.charAt(0) || user?.name?.charAt(0) || 'B'}
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Authorized Signatory</span>
                <h3 className="font-bold text-slate-900 text-base">{activeClient?.name || user?.name}</h3>
              </div>
            </div>
            {!isEditingProfile && (
              <button
                type="button"
                onClick={handleOpenEditProfile}
                className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-[11px] font-bold flex items-center space-x-1 transition"
              >
                <Edit3 size={12} />
                <span>Edit</span>
              </button>
            )}
          </div>

          {isEditingProfile ? (
            <form onSubmit={handleSaveProfile} className="space-y-3 pt-2 text-xs border-t border-slate-100">
              <div>
                <label className="text-slate-500 block text-[10px] font-semibold mb-1">Authorized Name</label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-xl bg-slate-50 font-semibold"
                />
              </div>
              <div>
                <label className="text-slate-500 block text-[10px] font-semibold mb-1">Business Email</label>
                <input
                  type="email"
                  required
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-xl bg-slate-50"
                />
              </div>
              <div>
                <label className="text-slate-500 block text-[10px] font-semibold mb-1">Contact Mobile</label>
                <input
                  type="text"
                  required
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-xl bg-slate-50 font-mono"
                />
              </div>
              <div>
                <label className="text-slate-500 block text-[10px] font-semibold mb-1">Billing Office Address</label>
                <textarea
                  rows={2}
                  value={profileForm.billingAddress}
                  onChange={(e) => setProfileForm({ ...profileForm, billingAddress: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-xl bg-slate-50"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(false)}
                  className="px-3 py-1.5 text-slate-500 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl flex items-center space-x-1 transition"
                >
                  <Save size={12} />
                  <span>Save Profile</span>
                </button>
              </div>
            </form>
          ) : (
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
          )}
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
                <input
                  type="text"
                  placeholder="Delivery DIGIPIN (Optional, e.g. 39J-49L-L8T4)"
                  value={newAddr.digipin || ''}
                  onChange={(e) => setNewAddr({ ...newAddr, digipin: e.target.value.toUpperCase() })}
                  className="sm:col-span-2 p-2.5 bg-white border border-slate-200 rounded-xl font-mono uppercase"
                />
                <div className="sm:col-span-2">
                  <DigipinMapPicker
                    title="Destination DIGIPIN Map"
                    digipin={newAddr.digipin || ''}
                    pincode={newAddr.pincode || ''}
                    district={newAddr.district || ''}
                    address={newAddr.address || ''}
                    onDigipinChange={(pin) => setNewAddr((prev) => ({ ...prev, digipin: pin }))}
                  />
                </div>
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
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <p className="text-slate-500 font-mono">Phone: {addr.phone || activeClient?.phone}</p>
                  {addr.digipin && (
                    <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded font-mono font-bold">
                      DIGIPIN: {addr.digipin}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Buyer Out-of-Stock Notify Me Requests (C12) */}
      <div className="grid grid-cols-1 gap-6">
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

        {/* B2B Wholesale Pricing & Credit Terms card removed per user request */}
      </div>
    </div>
  );
};

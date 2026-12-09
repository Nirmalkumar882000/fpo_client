import React, { useState } from 'react';
import {
  Building2,
  Save,
  CreditCard,
  QrCode,
  Bell,
  Award,
  CheckCircle2,
  Users,
  ShieldCheck,
  Truck,
  MapPin,
  Plus,
  Trash2
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DEFAULT_COURIER_SLABS, resolveLocationCoords } from '../../../shared/utils/courierCalculator';
import { DigipinMapPicker } from '../../../shared/components/DigipinMapPicker';

export const FpoProfile = () => {
  const { fpo, updateFpoProfile, settings, updateSettings, showToast } = useApp();
  const [activeTab, setActiveTab] = useState('legal'); // 'legal' | 'banking' | 'courier' | 'alerts'

  const existingCourier = settings?.d10_courierPricing || {};
  const [courierConfig, setCourierConfig] = useState({
    agentDigipin: existingCourier.agentDigipin || '',
    agentPincode: existingCourier.agentPincode || '642126',
    slabs: existingCourier.slabs?.length ? existingCourier.slabs : DEFAULT_COURIER_SLABS
  });

  const [formData, setFormData] = useState({
    name: fpo?.name || '',
    shortTitle: fpo?.shortTitle || 'Velaan Bay FPO',
    logo: fpo?.logo || '🌾',
    registrationNumber: fpo?.registrationNumber || '',
    gstNumber: fpo?.gstNumber || '',
    contactNumber: fpo?.contactNumber || '',
    email: fpo?.email || '',
    address: fpo?.address || '',
    description: fpo?.description || '',
    upiId: fpo?.upiId || '',
    agentQrCode: fpo?.agentQrCode || '',
    bankName: fpo?.bankDetails?.bankName || '',
    accountNumber: fpo?.bankDetails?.accountNumber || '',
    ifsc: fpo?.bankDetails?.ifsc || '',
    branch: fpo?.bankDetails?.branch || '',
    notificationInApp: fpo?.notificationSettings?.inApp ?? true,
    notificationSms: fpo?.notificationSettings?.sms ?? true,
    notificationEmail: fpo?.notificationSettings?.email ?? true
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    updateFpoProfile({
      name: formData.name,
      shortTitle: formData.shortTitle,
      logo: formData.logo,
      registrationNumber: formData.registrationNumber,
      gstNumber: formData.gstNumber,
      contactNumber: formData.contactNumber,
      email: formData.email,
      address: formData.address,
      description: formData.description,
      upiId: formData.upiId,
      agentQrCode: formData.agentQrCode,
      bankDetails: {
        bankName: formData.bankName,
        accountNumber: formData.accountNumber,
        ifsc: formData.ifsc,
        branch: formData.branch,
        accountHolder: formData.name
      },
      notificationSettings: {
        inApp: formData.notificationInApp,
        sms: formData.notificationSms,
        email: formData.notificationEmail,
        orderAlerts: true,
        paymentAlerts: true
      }
    });
    updateSettings('d10_courierPricing', courierConfig);
    if (showToast) showToast('FPO Profile & Distance Courier Pricing saved.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">FPO Profile & Organization Setup</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Flow F01
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Configure legal identity, bank accounts, UPI agent QR code, notification channels, and registered GI tags.
          </p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
        {[
          { id: 'legal', label: 'Legal Entity & Profile', icon: Building2 },
          { id: 'banking', label: 'Banking & Agent QR', icon: CreditCard },
          { id: 'courier', label: 'Courier & DIGIPIN Pricing', icon: Truck },
          { id: 'alerts', label: 'GI Tags & Alerts', icon: Bell }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 ${
                isActive
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Core Profile Card */}
        {activeTab === 'legal' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
            <Building2 className="text-emerald-700" size={18} />
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Legal Entity Information</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">FPO Full Legal Name</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Registration Number</label>
              <input
                type="text"
                name="registrationNumber"
                value={formData.registrationNumber}
                onChange={handleChange}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Portal Brand Title / Short Name</label>
              <input
                type="text"
                name="shortTitle"
                value={formData.shortTitle}
                onChange={handleChange}
                placeholder="e.g. Velaan Bay FPO"
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold"
              />
              <p className="text-[10px] text-slate-400 mt-0.5">Appears on Sidebar, Navbar & Marketplace header</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Brand Logo / Emoji</label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  name="logo"
                  value={formData.logo}
                  onChange={handleChange}
                  className="w-16 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-center text-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <div className="flex flex-wrap gap-1">
                  {['🌾', '🌴', '🥥', '🌿', '🚜', '🍯'].map(emoji => (
                    <button
                      type="button"
                      key={emoji}
                      onClick={() => setFormData(p => ({ ...p, logo: emoji }))}
                      className="px-2 py-1 bg-slate-100 hover:bg-emerald-100 rounded-lg text-sm border border-slate-200 transition"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">GST Number</label>
              <input
                type="text"
                name="gstNumber"
                value={formData.gstNumber}
                onChange={handleChange}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Contact Phone</label>
              <input
                type="text"
                name="contactNumber"
                value={formData.contactNumber}
                onChange={handleChange}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Official Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Registered Warehouse & Hub Address</label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-600 mb-1">FPO Description & Mission</label>
              <textarea
                name="description"
                rows={2}
                value={formData.description}
                onChange={handleChange}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>
        )}

        {/* Banking & Agent QR Card (F01 / F22) */}
        {activeTab === 'banking' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
            <CreditCard className="text-emerald-700" size={18} />
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Settlement Banking & Agent QR Code (F22 Evidence)
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Bank Name</label>
              <input
                type="text"
                name="bankName"
                value={formData.bankName}
                onChange={handleChange}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Account Number</label>
              <input
                type="text"
                name="accountNumber"
                value={formData.accountNumber}
                onChange={handleChange}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">IFSC Code</label>
              <input
                type="text"
                name="ifsc"
                value={formData.ifsc}
                onChange={handleChange}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Branch</label>
              <input
                type="text"
                name="branch"
                value={formData.branch}
                onChange={handleChange}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">FPO Agent UPI ID</label>
              <input
                type="text"
                name="upiId"
                value={formData.upiId}
                onChange={handleChange}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono text-emerald-800 font-bold"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Agent QR Code URL / Generator</label>
              <input
                type="text"
                name="agentQrCode"
                value={formData.agentQrCode}
                onChange={handleChange}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* QR Preview */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 bg-emerald-50/60 rounded-xl border border-emerald-100">
            <img
              src={formData.agentQrCode}
              alt="Agent QR Preview"
              className="w-20 h-20 rounded-lg bg-white p-1 border border-slate-200 shadow-sm"
            />
            <div className="text-xs">
              <p className="font-bold text-emerald-950">Active Agent Payment QR</p>
              <p className="text-slate-600 mt-0.5">
                Displayed to buyers in Buyer Portal during Scenario B checkout (Flow F22).
              </p>
              <span className="font-mono text-[11px] text-emerald-700 bg-white px-2 py-0.5 rounded border border-emerald-200 mt-1.5 inline-block">
                {formData.upiId}
              </span>
            </div>
          </div>
        </div>
        )}

        {/* Courier & DIGIPIN Distance Pricing Tab */}
        {activeTab === 'courier' && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <Truck className="text-emerald-700" size={18} />
                <div>
                  <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                    DIGIPIN & Distance-Based Courier Pricing
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Set Agent Hub DIGIPIN and distance ranges (e.g. 100–400 km = ₹52, 400–1000 km = ₹100) for Buyer Checkout.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Agent / FPO Hub DIGIPIN (10-char India Post Code)
                </label>
                <div className="relative">
                  <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-700" />
                  <input
                    type="text"
                    placeholder="e.g. 39J-49L-L8T4"
                    value={courierConfig.agentDigipin}
                    onChange={(e) =>
                      setCourierConfig((prev) => ({ ...prev, agentDigipin: e.target.value.toUpperCase() }))
                    }
                    className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Fallback Hub Pincode
                </label>
                <input
                  type="text"
                  placeholder="642126"
                  value={courierConfig.agentPincode}
                  onChange={(e) =>
                    setCourierConfig((prev) => ({ ...prev, agentPincode: e.target.value }))
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {(() => {
              const resolved = resolveLocationCoords({
                digipin: courierConfig.agentDigipin,
                pincode: courierConfig.agentPincode,
                district: 'Udumalpet',
                address: formData.address
              });
              return resolved ? (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold">
                  Active Hub Coordinates ({resolved.source}): {resolved.lat.toFixed(4)}, {resolved.lng.toFixed(4)}
                </div>
              ) : null;
            })()}

            <DigipinMapPicker
              title="Agent / FPO Hub DIGIPIN Map"
              digipin={courierConfig.agentDigipin}
              pincode={courierConfig.agentPincode}
              district="Udumalpet"
              address={formData.address}
              onDigipinChange={(newPin) =>
                setCourierConfig((prev) => ({ ...prev, agentDigipin: newPin }))
              }
            />

            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Distance Range Slabs (KM → Courier ₹)
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const lastMax = courierConfig.slabs[courierConfig.slabs.length - 1]?.maxKm || 1000;
                    setCourierConfig((prev) => ({
                      ...prev,
                      slabs: [
                        ...prev.slabs,
                        { id: `slab-${Date.now()}`, minKm: lastMax, maxKm: lastMax + 500, price: 150 }
                      ]
                    }));
                  }}
                  className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold flex items-center space-x-1 transition"
                >
                  <Plus size={13} />
                  <span>Add Range</span>
                </button>
              </div>

              <div className="space-y-2">
                {courierConfig.slabs.map((slab, idx) => (
                  <div
                    key={slab.id || idx}
                    className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center p-3 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">Min Distance (km)</label>
                      <input
                        type="number"
                        min="0"
                        value={slab.minKm}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 0;
                          setCourierConfig((prev) => ({
                            ...prev,
                            slabs: prev.slabs.map((s, i) => (i === idx ? { ...s, minKm: val } : s))
                          }));
                        }}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">Max Distance (km)</label>
                      <input
                        type="number"
                        min="1"
                        value={slab.maxKm}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 0;
                          setCourierConfig((prev) => ({
                            ...prev,
                            slabs: prev.slabs.map((s, i) => (i === idx ? { ...s, maxKm: val } : s))
                          }));
                        }}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-emerald-800 mb-1">Courier Price (₹)</label>
                      <input
                        type="number"
                        min="0"
                        value={slab.price}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 0;
                          setCourierConfig((prev) => ({
                            ...prev,
                            slabs: prev.slabs.map((s, i) => (i === idx ? { ...s, price: val } : s))
                          }));
                        }}
                        className="w-full px-2.5 py-1.5 bg-white border border-emerald-300 rounded-lg text-sm font-mono font-bold text-emerald-900"
                      />
                    </div>
                    <div className="flex justify-end pt-4">
                      {courierConfig.slabs.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setCourierConfig((prev) => ({
                              ...prev,
                              slabs: prev.slabs.filter((_, i) => i !== idx)
                            }))
                          }
                          className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold flex items-center space-x-1 transition"
                        >
                          <Trash2 size={12} />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Registered GI Tags Card (F01 / D01) */}
        {activeTab === 'alerts' && (
        <>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
            <Award className="text-emerald-700" size={18} />
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Geographical Indication (GI) Tag Registrations
            </h2>
          </div>

          <p className="text-xs text-slate-500">
            Suppliers with verified certifications for these GI produce categories receive the official GI badge on their catalogue listings (Decision D01).
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {fpo?.giTagConfigurations?.map((gi, idx) => (
              <div key={idx} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-slate-800 text-xs">{gi.name}</span>
                    <span className="text-[10px] font-mono font-bold bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded">
                      {gi.regNo}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Applies to: {gi.products.join(', ')}
                  </p>
                </div>
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
              </div>
            ))}
          </div>
        </div>

        {/* Notifications Preference Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
            <Bell className="text-emerald-700" size={18} />
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              F01 Order Alert Dispatch Settings
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
            <label className="flex items-center space-x-2.5 cursor-pointer">
              <input
                type="checkbox"
                name="notificationInApp"
                checked={formData.notificationInApp}
                onChange={handleChange}
                className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
              <span className="text-xs font-medium text-slate-700">In-App Alerts</span>
            </label>
            <label className="flex items-center space-x-2.5 cursor-pointer">
              <input
                type="checkbox"
                name="notificationSms"
                checked={formData.notificationSms}
                onChange={handleChange}
                className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
              <span className="text-xs font-medium text-slate-700">SMS Notifications to FPO Lead</span>
            </label>
            <label className="flex items-center space-x-2.5 cursor-pointer">
              <input
                type="checkbox"
                name="notificationEmail"
                checked={formData.notificationEmail}
                onChange={handleChange}
                className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
              <span className="text-xs font-medium text-slate-700">Email Order Summaries</span>
            </label>
          </div>
        </div>
        </>
        )}

        {/* Action Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm rounded-xl shadow-md shadow-emerald-800/20 transition flex items-center space-x-2"
          >
            <Save size={16} />
            <span>Save FPO Configuration</span>
          </button>
        </div>
      </form>
    </div>
  );
};

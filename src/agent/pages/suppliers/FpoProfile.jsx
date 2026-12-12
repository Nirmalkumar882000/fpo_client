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
  Percent
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { resolveLocationCoords } from '../../../shared/utils/courierCalculator';
import { normalizeCourierConfig, pincodeToState } from '../../../shared/utils/indiaPostTariff';
import { IndiaPostTariffEditor } from '../../components/courier/IndiaPostTariffEditor';
import { getScenarioACommissionPercent, scenarioASupplierRate, scenarioACommissionPerUnit } from '../../../shared/utils/commission';
import { DigipinMapPicker } from '../../../shared/components/DigipinMapPicker';

export const FpoProfile = () => {
  const { fpo, updateFpoProfile, settings, updateSettings, showToast, products = [] } = useApp();
  const [commissionPercent, setCommissionPercent] = useState(() => getScenarioACommissionPercent(fpo));
  const pctNum = Number(commissionPercent);
  const pctValid = Number.isFinite(pctNum) && pctNum > 0 && pctNum < 100;
  const scenarioAProducts = products.filter(p => p.scenario === 'Scenario A');
  const [activeTab, setActiveTab] = useState('legal'); // 'legal' | 'banking' | 'courier' | 'alerts'

  const [courierConfig, setCourierConfig] = useState(() => normalizeCourierConfig(settings?.d10_courierPricing || {}));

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
    if (!pctValid) {
      if (showToast) showToast('Scenario A commission must be between 0 and 100%.', 'error');
      setActiveTab('commission');
      return;
    }
    updateFpoProfile({
      scenarioACommissionPercent: pctNum,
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
    if (showToast) showToast('FPO Profile, Scenario A commission & India Post Courier Tariff saved.');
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
          { id: 'commission', label: 'Scenario A Commission', icon: Percent },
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
        {activeTab === 'commission' && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
            <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
              <Percent className="text-emerald-700" size={18} />
              <div>
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                  Scenario A — Commission Model (% per unit)
                </h2>
                <p className="text-[11px] text-slate-500">
                  The FPO keeps this % of the buyer Selling Price on every Scenario A unit (per KG / piece / litre). The supplier is paid the rest.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">FPO Commission (%) *</label>
                <div className="relative">
                  <input
                    type="number"
                    min="0.5"
                    max="99"
                    step="0.5"
                    value={commissionPercent}
                    onChange={(e) => setCommissionPercent(e.target.value)}
                    className={`w-full pl-3 pr-9 py-2 border rounded-xl text-lg font-mono font-bold focus:outline-none focus:ring-2 ${pctValid ? 'border-emerald-300 text-emerald-900 focus:ring-emerald-500' : 'border-rose-400 text-rose-700 focus:ring-rose-400'}`}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 font-bold text-slate-500">%</span>
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block">Default 10%. Saved with "Save FPO Configuration".</span>
              </div>
              <div className="md:col-span-2 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 space-y-1">
                <p className="font-bold">How it is applied</p>
                <p>Agreed Supplier Price = Selling Price × (100 − {pctValid ? pctNum : '?'})% — e.g. ₹480/KG → supplier ₹{pctValid ? scenarioASupplierRate(480, pctNum) : '—'}/KG, FPO ₹{pctValid ? scenarioACommissionPerUnit(480, pctNum) : '—'}/KG.</p>
                <p>On save, every Scenario A product, its unsold supplier-site stock and the linked offers are re-priced. New offers, catalogue / pricing edits and new orders use this %. Orders already placed keep their rate.</p>
                <p>Buyer orders: the % is applied to the price the buyer actually paid (after wholesale slab pricing).</p>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="p-2.5 text-left">Scenario A Product</th>
                    <th className="p-2.5 text-right">Selling Price</th>
                    <th className="p-2.5 text-right">Supplier Price (now)</th>
                    <th className="p-2.5 text-right">Supplier Price @ {pctValid ? pctNum : '?'}%</th>
                    <th className="p-2.5 text-right">FPO Commission</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {scenarioAProducts.length === 0 && (
                    <tr><td colSpan={5} className="p-3 text-center text-slate-400">No Scenario A products yet.</td></tr>
                  )}
                  {scenarioAProducts.map(p => {
                    const sell = Number(p.salesPrice ?? p.price ?? 0);
                    const current = Number(p.agreedSupplierPrice ?? p.supplierPrice ?? 0);
                    const next = pctValid ? scenarioASupplierRate(sell, pctNum) : current;
                    return (
                      <tr key={p.id}>
                        <td className="p-2.5 font-semibold text-slate-800">{p.name}</td>
                        <td className="p-2.5 text-right font-mono">₹{sell}/{p.unit}</td>
                        <td className="p-2.5 text-right font-mono text-slate-500">₹{current}</td>
                        <td className={`p-2.5 text-right font-mono font-bold ${next !== current ? 'text-amber-700' : 'text-emerald-800'}`}>₹{next}</td>
                        <td className="p-2.5 text-right font-mono text-emerald-700">₹{(sell - next).toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'courier' && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <Truck className="text-emerald-700" size={18} />
                <div>
                  <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                    India Post Courier Tariff (Weight × Zone)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Buyer checkout charges Speed Post / India Post Parcel contractual rates by parcel weight and destination zone (Local, Within State, Zone / Metro, Other States) from your Hub PIN.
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
                  Dispatch Hub Pincode <span className="text-rose-600">*</span>
                  <span className="font-normal text-slate-400"> (decides the tariff zone)</span>
                </label>
                <input
                  type="text"
                  placeholder="642126"
                  value={courierConfig.agentPincode}
                  onChange={(e) =>
                    setCourierConfig((prev) => ({ ...prev, agentPincode: e.target.value.replace(/\D/g, '').slice(0, 6) }))
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <span className={`text-[11px] font-semibold ${pincodeToState(courierConfig.agentPincode) ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {pincodeToState(courierConfig.agentPincode)
                    ? `Hub state: ${pincodeToState(courierConfig.agentPincode)}`
                    : 'Enter a valid 6-digit PIN — otherwise every parcel is charged at Other States rate'}
                </span>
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
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                India Post Contractual Tariff (Weight Slab × Zone → Courier ₹)
              </h3>
              <IndiaPostTariffEditor config={courierConfig} onChange={setCourierConfig} />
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

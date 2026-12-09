import React, { useState } from 'react';
import {
  Sliders,
  Save,
  HelpCircle,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  RotateCcw
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DEFAULT_COURIER_SLABS, resolveLocationCoords } from '../../../shared/utils/courierCalculator';

export const OpenDecisionsSettings = () => {
  const { settings, updateSettings, showToast } = useApp();

  const [localSettings, setLocalSettings] = useState(settings || {});

  const handleToggle = (key, field) => {
    const section = { ...localSettings[key], [field]: !localSettings[key]?.[field] };
    setLocalSettings(prev => ({ ...prev, [key]: section }));
  };

  const handleSelectChange = (key, field, val) => {
    const section = { ...localSettings[key], [field]: val };
    setLocalSettings(prev => ({ ...prev, [key]: section }));
  };

  const handleSaveAll = (e) => {
    e.preventDefault();
    Object.entries(localSettings).forEach(([k, v]) => {
      updateSettings(k, v);
    });
    showToast('All 15 Open Decision assumptions updated.');
  };

  const openPointsList = [
    {
      id: 'c01_setupRoles',
      label: 'C01: FPO Setup & Roles',
      desc: 'Who approves prices, QC inspections, and payments?',
      render: () => (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="text-slate-600 block mb-1">Price Approval Role</label>
            <select
              value={localSettings.c01_setupRoles?.priceApprovalRole || 'FPO Admin'}
              onChange={(e) => handleSelectChange('c01_setupRoles', 'priceApprovalRole', e.target.value)}
              className="w-full p-2 bg-slate-50 border rounded-lg"
            >
              <option value="FPO Admin">FPO Admin</option>
              <option value="Sales Staff">Sales Staff</option>
              <option value="Board of Directors">Board of Directors</option>
            </select>
          </div>
          <div>
            <label className="text-slate-600 block mb-1">QC Approval Role</label>
            <select
              value={localSettings.c01_setupRoles?.qcApprovalRole || 'QC Staff'}
              onChange={(e) => handleSelectChange('c01_setupRoles', 'qcApprovalRole', e.target.value)}
              className="w-full p-2 bg-slate-50 border rounded-lg"
            >
              <option value="QC Staff">QC Staff</option>
              <option value="Field Staff">Field Staff</option>
            </select>
          </div>
        </div>
      )
    },
    {
      id: 'c02_scenarioSelectionLevel',
      label: 'C02: Choosing the Scenario',
      desc: 'Is Scenario A vs B chosen per offer, per supplier, or per item?',
      render: () => (
        <div className="text-xs">
          <label className="text-slate-600 block mb-1">Scenario Selection Granularity</label>
          <select
            value={localSettings.c02_scenarioSelectionLevel?.level || 'Per Supply Offer'}
            onChange={(e) => handleSelectChange('c02_scenarioSelectionLevel', 'level', e.target.value)}
            className="w-full p-2 bg-slate-50 border rounded-lg font-semibold"
          >
            <option value="Per Supply Offer">Per Supply Offer (Recommended - Proposed in map)</option>
            <option value="Per Supplier">Per Supplier Master Record</option>
            <option value="Per Product Category">Per Product Category</option>
          </select>
        </div>
      )
    },
    {
      id: 'c03_priceAgreementValidity',
      label: 'C03: Price Agreement & Validity',
      desc: 'How long is agreed price valid? Can it change after listing?',
      render: () => (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="text-slate-600 block mb-1">Price Validity Window (Days)</label>
            <input
              type="number"
              value={localSettings.c03_priceAgreementValidity?.validityDays || 14}
              onChange={(e) => handleSelectChange('c03_priceAgreementValidity', 'validityDays', Number(e.target.value))}
              className="w-full p-2 bg-slate-50 border rounded-lg"
            />
          </div>
          <div>
            <label className="text-slate-600 block mb-1">Price Renegotiation After Listing</label>
            <select
              value={localSettings.c03_priceAgreementValidity?.allowPriceRenegotiationAfterListing ? 'Yes' : 'No'}
              onChange={(e) => handleSelectChange('c03_priceAgreementValidity', 'allowPriceRenegotiationAfterListing', e.target.value === 'Yes')}
              className="w-full p-2 bg-slate-50 border rounded-lg"
            >
              <option value="No">No - Fixed until batch sells out</option>
              <option value="Yes">Yes - Subject to admin re-approval</option>
            </select>
          </div>
        </div>
      )
    },
    {
      id: 'c04_qcTolerances',
      label: 'C04: Scenario A QC Rules & Partial Pass',
      desc: 'What if produce only partially passes QC? Is QC repeated at dispatch?',
      render: () => (
        <div className="text-xs space-y-2">
          <label className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={localSettings.c04_qcTolerances?.allowPartialAcceptance ?? true}
              onChange={() => handleToggle('c04_qcTolerances', 'allowPartialAcceptance')}
              className="rounded text-emerald-600"
            />
            <span>Allow Partial Acceptance (List only accepted quantity; rest stays with supplier)</span>
          </label>
          <label className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={localSettings.c04_qcTolerances?.requirePhotoEvidence ?? true}
              onChange={() => handleToggle('c04_qcTolerances', 'requirePhotoEvidence')}
              className="rounded text-emerald-600"
            />
            <span>Mandatory photo capture during on-farm QC</span>
          </label>
        </div>
      )
    },
    {
      id: 'c05_supplierStockSync',
      label: 'C05: Supplier-Site Stock Accuracy',
      desc: 'How is available quantity kept accurate when goods sit with the supplier?',
      render: () => (
        <div className="text-xs">
          <label className="text-slate-600 block mb-1">Stock Verification Method</label>
          <select
            value={localSettings.c05_supplierStockSync?.syncMethod || 'Staff Verification Call'}
            onChange={(e) => handleSelectChange('c05_supplierStockSync', 'syncMethod', e.target.value)}
            className="w-full p-2 bg-slate-50 border rounded-lg"
          >
            <option value="Staff Verification Call">FPO Staff Weekly Audit Call (Proposed in map)</option>
            <option value="Supplier Mobile Self-Service">Supplier Self-Service Mobile Audit</option>
          </select>
        </div>
      )
    },
    {
      id: 'c06_commissionModel',
      label: 'C06: Commission Calculation & Gateway Fee',
      desc: 'Is commission margin, % or fixed/kg? Who bears the 2% Razorpay fee?',
      render: () => (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="text-slate-600 block mb-1">Commission Model</label>
            <select
              value={localSettings.c06_commissionModel?.calculationType || 'Margin (Sales Price - Supplier Price)'}
              onChange={(e) => handleSelectChange('c06_commissionModel', 'calculationType', e.target.value)}
              className="w-full p-2 bg-slate-50 border rounded-lg"
            >
              <option value="Margin (Sales Price - Supplier Price)">Margin (Sales Price - Supplier Price)</option>
              <option value="Percentage on Sales">Percentage on Sales</option>
              <option value="Fixed per KG">Fixed per KG</option>
            </select>
          </div>
          <div>
            <label className="text-slate-600 block mb-1">2% Gateway Fee Bearer</label>
            <select
              value={localSettings.c06_commissionModel?.razorpayFeeBearer || 'Split (1% FPO, 1% Buyer)'}
              onChange={(e) => handleSelectChange('c06_commissionModel', 'razorpayFeeBearer', e.target.value)}
              className="w-full p-2 bg-slate-50 border rounded-lg"
            >
              <option value="Split (1% FPO, 1% Buyer)">Split (1% FPO, 1% Buyer)</option>
              <option value="Buyer">Buyer</option>
              <option value="FPO">FPO</option>
              <option value="Supplier">Supplier</option>
            </select>
          </div>
        </div>
      )
    },
    {
      id: 'c07_paymentWordingManual',
      label: 'C07: Manual Order Payment Options',
      desc: 'Same payment modes for manual phone orders as online portal?',
      render: () => (
        <div className="text-xs space-y-1">
          <label className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={localSettings.c07_paymentWordingManual?.allowOnlineLinkForManualOrders ?? true}
              onChange={() => handleToggle('c07_paymentWordingManual', 'allowOnlineLinkForManualOrders')}
              className="rounded text-emerald-600"
            />
            <span>Allow sending online Razorpay link for manual phone orders</span>
          </label>
          <label className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={localSettings.c07_paymentWordingManual?.allowCodForManualOrders ?? true}
              onChange={() => handleToggle('c07_paymentWordingManual', 'allowCodForManualOrders')}
              className="rounded text-emerald-600"
            />
            <span>Allow Cash on Delivery for manual phone orders</span>
          </label>
        </div>
      )
    },
    {
      id: 'c08_deliveryChargeConfig',
      label: 'C08: Delivery Charge Rules',
      desc: 'How is delivery charge calculated? Does it apply to Scenario B?',
      render: () => (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="text-slate-600 block mb-1">Fixed FPO Delivery Rate (₹)</label>
            <input
              type="number"
              value={localSettings.c08_deliveryChargeConfig?.fixedFpoDeliveryRate || 350}
              onChange={(e) => handleSelectChange('c08_deliveryChargeConfig', 'fixedFpoDeliveryRate', Number(e.target.value))}
              className="w-full p-2 bg-slate-50 border rounded-lg"
            />
          </div>
          <div>
            <label className="text-slate-600 block mb-1">Buyer Pickup Charge (Slide 15)</label>
            <input
              type="text"
              disabled
              value="₹0 (Strict Rule in Map)"
              className="w-full p-2 bg-slate-100 border rounded-lg text-slate-500 font-bold"
            />
          </div>
        </div>
      )
    },
    {
      id: 'c09_stockLockTimeout',
      label: 'C09: Cancellation, Refunds & Stock Lock Timeout',
      desc: 'How long is stock locked before auto-release if unpaid?',
      render: () => (
        <div className="text-xs">
          <label className="text-slate-600 block mb-1">Stock Lock Auto-Release Timeout (Minutes)</label>
          <input
            type="number"
            value={localSettings.c09_stockLockTimeout?.stockLockTimeoutMinutes || 240}
            onChange={(e) => handleSelectChange('c09_stockLockTimeout', 'stockLockTimeoutMinutes', Number(e.target.value))}
            className="w-full p-2 bg-slate-50 border rounded-lg"
          />
          <span className="text-[10px] text-slate-400 mt-0.5 block">
            Default 240 mins (4 hours). If payment screenshot is not uploaded, locked stock returns to available pool.
          </span>
        </div>
      )
    },
    {
      id: 'd10_courierPricing',
      label: 'D10: DIGIPIN & Distance-Based Courier Pricing',
      desc: 'Set Agent/FPO Hub DIGIPIN and distance-range courier charges (e.g. 100-400 km = ₹52, 400-1000 km = ₹100).',
      render: () => {
        const cfg = localSettings.d10_courierPricing || {};
        const slabs = cfg.slabs?.length ? cfg.slabs : DEFAULT_COURIER_SLABS;
        const agentDigipin = cfg.agentDigipin ?? '';
        const agentPincode = cfg.agentPincode ?? '642126';
        const resolved = resolveLocationCoords({ digipin: agentDigipin, pincode: agentPincode, district: 'Udumalpet' });

        const updateSlab = (idx, field, val) => {
          const nextSlabs = slabs.map((s, i) => (i === idx ? { ...s, [field]: Number(val) || 0 } : s));
          setLocalSettings(prev => ({
            ...prev,
            d10_courierPricing: { ...cfg, slabs: nextSlabs }
          }));
        };

        return (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-slate-600 font-semibold block mb-1">Agent / FPO Hub DIGIPIN</label>
                <input
                  type="text"
                  placeholder="e.g. 39J-49L-L8T4"
                  value={agentDigipin}
                  onChange={(e) => handleSelectChange('d10_courierPricing', 'agentDigipin', e.target.value.toUpperCase())}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-mono uppercase"
                />
              </div>
              <div>
                <label className="text-slate-600 font-semibold block mb-1">Fallback Hub Pincode</label>
                <input
                  type="text"
                  placeholder="642126"
                  value={agentPincode}
                  onChange={(e) => handleSelectChange('d10_courierPricing', 'agentPincode', e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-mono"
                />
              </div>
            </div>
            {resolved && (
              <p className="text-[11px] text-emerald-700 font-semibold">
                Resolved Hub Coordinates ({resolved.source}): {resolved.lat.toFixed(4)}, {resolved.lng.toFixed(4)}
              </p>
            )}

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">Distance Slabs (KM → Courier ₹)</span>
                <button
                  type="button"
                  onClick={() => {
                    const lastMax = slabs[slabs.length - 1]?.maxKm || 1000;
                    const next = [...slabs, { id: `slab-${Date.now()}`, minKm: lastMax, maxKm: lastMax + 500, price: 150 }];
                    setLocalSettings(prev => ({
                      ...prev,
                      d10_courierPricing: { ...cfg, slabs: next }
                    }));
                  }}
                  className="px-2 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded font-bold text-[10px] hover:bg-emerald-100"
                >
                  + Add Range
                </button>
              </div>
              {slabs.map((slab, idx) => (
                <div key={slab.id || idx} className="grid grid-cols-4 gap-2 items-center bg-slate-50 p-2 rounded-lg border border-slate-200">
                  <div>
                    <label className="text-[10px] text-slate-500 block">Min KM</label>
                    <input
                      type="number"
                      min="0"
                      value={slab.minKm}
                      onChange={(e) => updateSlab(idx, 'minKm', e.target.value)}
                      className="w-full p-1.5 bg-white border rounded font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block">Max KM</label>
                    <input
                      type="number"
                      min="1"
                      value={slab.maxKm}
                      onChange={(e) => updateSlab(idx, 'maxKm', e.target.value)}
                      className="w-full p-1.5 bg-white border rounded font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block">Courier (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={slab.price}
                      onChange={(e) => updateSlab(idx, 'price', e.target.value)}
                      className="w-full p-1.5 bg-white border border-emerald-300 rounded font-mono font-bold text-emerald-800 text-xs"
                    />
                  </div>
                  <div className="flex justify-end pt-3">
                    {slabs.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = slabs.filter((_, i) => i !== idx);
                          setLocalSettings(prev => ({
                            ...prev,
                            d10_courierPricing: { ...cfg, slabs: next }
                          }));
                        }}
                        className="text-rose-600 hover:text-rose-800 text-[11px] font-bold"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      }
    },
    {
      id: 'c10_codRemittance',
      label: 'C10: Cash on Delivery Collection & Remittance',
      desc: 'Who collects COD and how is it handed to FPO?',
      render: () => (
        <div className="text-xs">
          <label className="text-slate-600 block mb-1">Designated COD Collector</label>
          <select
            value={localSettings.c10_codRemittance?.collector || 'Delivery Personnel'}
            onChange={(e) => handleSelectChange('c10_codRemittance', 'collector', e.target.value)}
            className="w-full p-2 bg-slate-50 border rounded-lg"
          >
            <option value="Delivery Personnel">Delivery Personnel / Driver (Handed to Accounts next day)</option>
            <option value="Third Party Logistics Escrow">Third Party Logistics Escrow</option>
          </select>
        </div>
      )
    },
    {
      id: 'c11_complaintTagRules',
      label: 'C11: Complaint Outcomes & Tag Penalties',
      desc: 'Scenario A: Which tag is removed (FPO, GI, or both)?',
      render: () => (
        <div className="text-xs">
          <label className="text-slate-600 block mb-1">Tag Penalty on Valid Scenario A Complaint</label>
          <select
            value={localSettings.c11_complaintTagRules?.tagRemovalAction || 'Remove GI and FPO Tags Immediately'}
            onChange={(e) => handleSelectChange('c11_complaintTagRules', 'tagRemovalAction', e.target.value)}
            className="w-full p-2 bg-slate-50 border rounded-lg font-bold text-rose-800"
          >
            <option value="Remove GI and FPO Tags Immediately">Remove Both GI and FPO Tags Immediately (Slide 22)</option>
            <option value="Remove GI Tag Only">Remove GI Tag Only</option>
            <option value="Issue Formal Warning First">Issue Formal Warning First</option>
          </select>
        </div>
      )
    },
    {
      id: 'c12_zeroStockScenarioB',
      label: 'C12: Zero Stock Behavior for Scenario B',
      desc: 'Is zero-stock item shown as "Out of Stock" with ordering disabled?',
      render: () => (
        <div className="text-xs">
          <label className="text-slate-600 block mb-1">Scenario B Zero Stock Display</label>
          <select
            value={localSettings.c12_zeroStockScenarioB?.displayBehavior || 'Show item marked Out of Stock; disable ordering'}
            onChange={(e) => handleSelectChange('c12_zeroStockScenarioB', 'displayBehavior', e.target.value)}
            className="w-full p-2 bg-slate-50 border rounded-lg font-semibold"
          >
            <option value="Show item marked Out of Stock; disable ordering">
              Show item marked Out of Stock; disable ordering (Slide 27 / Rule B-P3)
            </option>
            <option value="Allow Backorder / Pre-Order">Allow Backorder / Pre-Order</option>
          </select>
        </div>
      )
    },
    {
      id: 'c13_agentQrEvidence',
      label: 'C13: Agent QR Code Payment Evidence',
      desc: 'Is photo evidence a payment screenshot or photo of goods?',
      render: () => (
        <div className="text-xs">
          <label className="text-slate-600 block mb-1">Required Evidence</label>
          <select
            value={localSettings.c13_agentQrEvidence?.allowedEvidenceType || 'UPI Payment Receipt Screenshot'}
            onChange={(e) => handleSelectChange('c13_agentQrEvidence', 'allowedEvidenceType', e.target.value)}
            className="w-full p-2 bg-slate-50 border rounded-lg"
          >
            <option value="UPI Payment Receipt Screenshot">UPI Payment Receipt Screenshot with UTR Number (Slide 29)</option>
            <option value="Bank Transaction SMS Screenshot">Bank Transaction SMS Screenshot</option>
          </select>
        </div>
      )
    },
    {
      id: 'c14_deliveryAndTransport',
      label: 'C14: Delivery, Transport Charges & Stock Reduction Point',
      desc: 'Is stock reduced at DC generation or at delivery?',
      render: () => (
        <div className="text-xs">
          <label className="text-slate-600 block mb-1">Physical Stock Reduction Point</label>
          <select
            value={localSettings.c14_deliveryAndTransport?.stockReductionPoint || 'At Delivery Challan Generation'}
            onChange={(e) => handleSelectChange('c14_deliveryAndTransport', 'stockReductionPoint', e.target.value)}
            className="w-full p-2 bg-slate-50 border rounded-lg font-bold text-emerald-950"
          >
            <option value="At Delivery Challan Generation">At Delivery Challan Generation (Slide 20 / C14 Proposed)</option>
            <option value="At Physical Delivery Handover">At Physical Delivery Handover</option>
          </select>
        </div>
      )
    },
    {
      id: 'c15_supplierPaymentTiming',
      label: 'C15: Supplier Payment Timing & Terms',
      desc: 'When is supplier paid in each scenario?',
      render: () => (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="text-slate-600 block mb-1">Scenario A Settlement</label>
            <select
              value={localSettings.c15_supplierPaymentTiming?.scenarioATiming || 'Immediate after Buyer Payment received'}
              onChange={(e) => handleSelectChange('c15_supplierPaymentTiming', 'scenarioATiming', e.target.value)}
              className="w-full p-2 bg-slate-50 border rounded-lg font-semibold"
            >
              <option value="Immediate after Buyer Payment received">Immediate after Buyer Payment received (Slide 21)</option>
              <option value="Weekly Batch Settlement">Weekly Batch Settlement</option>
            </select>
          </div>
          <div>
            <label className="text-slate-600 block mb-1">Scenario B Settlement</label>
            <select
              value={localSettings.c15_supplierPaymentTiming?.scenarioBTiming || '15-day Credit Terms after Goods Receipt'}
              onChange={(e) => handleSelectChange('c15_supplierPaymentTiming', 'scenarioBTiming', e.target.value)}
              className="w-full p-2 bg-slate-50 border rounded-lg font-semibold"
            >
              <option value="15-day Credit Terms after Goods Receipt">15-day Credit Terms after Goods Receipt (Slide 31)</option>
              <option value="Immediate upon Warehouse Receipt">Immediate upon Warehouse Receipt</option>
            </select>
          </div>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Open Decisions Configuration (C01–C15)</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
              FPO Decision Register
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            As highlighted in PDF slides 35–36, these 15 business rules are maintained as configurable demo assumptions.
          </p>
        </div>

        <button
          onClick={handleSaveAll}
          className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center space-x-1.5"
        >
          <Save size={15} />
          <span>Save Assumptions Configuration</span>
        </button>
      </div>

      {/* Grid of 15 Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {openPointsList.map((item) => (
          <div key={item.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-3">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-900 text-xs">{item.label}</span>
                <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">PDF Ref</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">{item.desc}</p>
            </div>

            <div className="pt-2 border-t border-slate-100">
              {item.render()}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

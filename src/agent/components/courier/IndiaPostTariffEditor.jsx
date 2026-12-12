import React, { useState } from 'react';
import { Calculator, Package, RotateCcw } from 'lucide-react';
import {
  COURIER_SERVICES,
  TARIFF_ZONES,
  WEIGHT_SLABS,
  DEFAULT_TARIFFS,
  STATE_REGION,
  METRO_PIN_PREFIX,
  calculateIndiaPostCourier,
  pincodeToState,
  formatGrams
} from '../../../shared/utils/indiaPostTariff';

const REGIONS = ['North', 'South', 'West', 'East'];

/**
 * Editable India Post contractual tariff (weight slab × zone) for Speed Post & India Post Parcel.
 * `config` must already be normalised (normalizeCourierConfig); `onChange(nextConfig)` receives the full object.
 */
export const IndiaPostTariffEditor = ({ config, onChange, compact = false }) => {
  const [testPin, setTestPin] = useState('600001');
  const [testKg, setTestKg] = useState('2');
  const [testService, setTestService] = useState(config.defaultService);

  const set = (patch) => onChange({ ...config, ...patch });

  const setRate = (svc, slabId, zoneKey, value) => {
    const t = config.tariffs[svc];
    const next = slabId === 'additional'
      ? { ...t, additionalPerKg: { ...t.additionalPerKg, [zoneKey]: Number(value) || 0 } }
      : { ...t, slabs: { ...t.slabs, [slabId]: { ...t.slabs[slabId], [zoneKey]: Number(value) || 0 } } };
    set({ tariffs: { ...config.tariffs, [svc]: next } });
  };

  const resetTariff = (svc) => set({ tariffs: { ...config.tariffs, [svc]: DEFAULT_TARIFFS[svc] } });

  const toggleService = (svc) => {
    const enabledServices = { ...config.enabledServices, [svc]: !config.enabledServices[svc] };
    if (!enabledServices.speedPost && !enabledServices.indiaPostParcel) return; // keep at least one
    const defaultService = enabledServices[config.defaultService]
      ? config.defaultService
      : (enabledServices.speedPost ? 'speedPost' : 'indiaPostParcel');
    set({ enabledServices, defaultService });
  };

  const hubState = pincodeToState(config.agentPincode);
  const quote = calculateIndiaPostCourier({
    config,
    service: testService,
    destPincode: testPin,
    items: [{ product: { name: 'Test parcel', unit: 'KG', shippingWeightKg: 1 }, quantity: Number(testKg) || 0 }]
  });

  const cell = 'w-full min-w-[56px] px-2 py-1 bg-white border border-slate-200 rounded-md text-xs font-mono text-right focus:outline-none focus:ring-2 focus:ring-emerald-500';

  return (
    <div className="space-y-5">
      {/* Service & billing settings */}
      <div className={`grid grid-cols-1 ${compact ? 'sm:grid-cols-2' : 'md:grid-cols-4'} gap-3 text-xs`}>
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
          <span className="block font-semibold text-slate-600">Services offered to buyers</span>
          {Object.values(COURIER_SERVICES).map((s) => (
            <label key={s.key} className="flex items-center gap-2 font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={Boolean(config.enabledServices[s.key])}
                onChange={() => toggleService(s.key)}
                className="text-emerald-600 focus:ring-emerald-500"
              />
              {s.label}
            </label>
          ))}
        </div>
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
          <label className="block font-semibold text-slate-600 mb-1">Default service at checkout</label>
          <select
            value={config.defaultService}
            onChange={(e) => set({ defaultService: e.target.value })}
            className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-semibold"
          >
            {Object.values(COURIER_SERVICES).filter((s) => config.enabledServices[s.key]).map((s) => (
              <option key={s.key} value={s.key}>{s.label}</option>
            ))}
          </select>
        </div>
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
          <label className="block font-semibold text-slate-600 mb-1">Packaging weight per parcel (grams)</label>
          <input
            type="number"
            min="0"
            value={config.packagingGrams}
            onChange={(e) => set({ packagingGrams: Math.max(0, Number(e.target.value) || 0) })}
            className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-mono"
          />
          <span className="text-[10px] text-slate-400">Added to product weight before picking the slab.</span>
        </div>
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
          <label className="flex items-center gap-2 font-semibold text-slate-600 mb-1">
            <input
              type="checkbox"
              checked={config.applyGst}
              onChange={(e) => set({ applyGst: e.target.checked })}
              className="text-emerald-600 focus:ring-emerald-500"
            />
            Add GST on courier tariff
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              max="28"
              disabled={!config.applyGst}
              value={config.gstPercent}
              onChange={(e) => set({ gstPercent: Number(e.target.value) || 0 })}
              className="w-20 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-mono disabled:opacity-50"
            />
            <span className="text-slate-500">%</span>
          </div>
          <span className="text-[10px] text-slate-400">India Post tariff is GST-exclusive.</span>
        </div>
      </div>

      {/* Tariff tables */}
      <div className={`grid grid-cols-1 ${compact ? '' : 'xl:grid-cols-2'} gap-4`}>
        {Object.values(COURIER_SERVICES).map((s) => (
          <div
            key={s.key}
            className={`rounded-xl border overflow-hidden ${config.enabledServices[s.key] ? 'border-[#0f766e]/30' : 'border-slate-200 opacity-60'}`}
          >
            <div className="flex items-center justify-between px-3 py-2 bg-[#083238] text-white">
              <span className="text-xs font-bold">{s.label} — Contractual Tariff (₹)</span>
              <button
                type="button"
                onClick={() => resetTariff(s.key)}
                className="flex items-center gap-1 text-[10px] font-bold bg-white/15 hover:bg-white/25 px-2 py-0.5 rounded"
              >
                <RotateCcw size={10} /> Reset to India Post rates
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#0f766e] text-white">
                  <tr>
                    <th className="px-2 py-1.5 text-left font-bold">Weight Slab</th>
                    {TARIFF_ZONES.map((z) => (
                      <th key={z.key} className="px-2 py-1.5 text-right font-bold whitespace-nowrap">{z.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {WEIGHT_SLABS.map((w) => (
                    <tr key={w.id} className="bg-white">
                      <td className="px-2 py-1 font-semibold text-slate-700 whitespace-nowrap">{w.label}</td>
                      {TARIFF_ZONES.map((z) => (
                        <td key={z.key} className="px-1 py-1">
                          <input
                            type="number"
                            min="0"
                            value={config.tariffs[s.key].slabs[w.id][z.key]}
                            onChange={(e) => setRate(s.key, w.id, z.key, e.target.value)}
                            className={cell}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr className="bg-emerald-50">
                    <td className="px-2 py-1 font-bold text-slate-800 whitespace-nowrap">Every additional 1 kg</td>
                    {TARIFF_ZONES.map((z) => (
                      <td key={z.key} className="px-1 py-1">
                        <input
                          type="number"
                          min="0"
                          value={config.tariffs[s.key].additionalPerKg[z.key]}
                          onChange={(e) => setRate(s.key, 'additional', z.key, e.target.value)}
                          className={cell}
                        />
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {/* Zone structure */}
      <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 space-y-2">
        <p className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">How the zone is decided (from Hub PIN {config.agentPincode || '—'}{hubState ? `, ${hubState}` : ''})</p>
        <ol className="list-decimal pl-4 space-y-0.5">
          <li><strong>Local</strong> — destination PIN in the same sorting district (first 3 digits match).</li>
          <li><strong>Within State</strong> — destination in the same state / UT as the hub.</li>
          <li><strong>Zone / Metro</strong> — same zone as the hub, or a metro: {Object.values(METRO_PIN_PREFIX).join(', ')}.</li>
          <li><strong>Other States</strong> — every other destination (also used when the PIN is unknown).</li>
        </ol>
        {!compact && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1">
            {REGIONS.map((r) => (
              <div key={r} className="bg-white border border-slate-200 rounded-lg p-2">
                <span className="font-bold text-[#0f766e]">{r} Zone</span>
                <p className="mt-0.5">{Object.keys(STATE_REGION).filter((st) => STATE_REGION[st] === r).join(' | ')}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Rate checker */}
      <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs space-y-2">
        <div className="flex items-center gap-2 font-bold text-emerald-900">
          <Calculator size={14} /> Check a rate (same calculation the buyer sees at checkout)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="text"
            maxLength={6}
            placeholder="Destination PIN"
            value={testPin}
            onChange={(e) => setTestPin(e.target.value.replace(/\D/g, ''))}
            className="px-2.5 py-1.5 bg-white border border-emerald-300 rounded-lg font-mono"
          />
          <div className="flex items-center gap-1">
            <input
              type="number"
              min="0"
              step="0.1"
              placeholder="Weight"
              value={testKg}
              onChange={(e) => setTestKg(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white border border-emerald-300 rounded-lg font-mono"
            />
            <span className="text-emerald-800 font-semibold">kg</span>
          </div>
          <select
            value={testService}
            onChange={(e) => setTestService(e.target.value)}
            className="px-2.5 py-1.5 bg-white border border-emerald-300 rounded-lg font-semibold"
          >
            {Object.values(COURIER_SERVICES).map((s) => (
              <option key={s.key} value={s.key}>{s.label}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-emerald-900">
          <span className="flex items-center gap-1"><Package size={12} /> {formatGrams(quote.weight.totalGrams)} → {quote.slabLabel}</span>
          <span><strong>{quote.zoneLabel}</strong> ({quote.zoneReason})</span>
          <span>
            Tariff ₹{quote.tariffAmount}
            {quote.additionalKg > 0 && ` (₹${quote.baseRate} + ${quote.additionalKg} × ₹${quote.additionalRate})`}
            {quote.gstAmount > 0 && ` + GST ₹${quote.gstAmount}`} = <strong className="text-base">₹{quote.charge}</strong>
          </span>
        </div>
      </div>
    </div>
  );
};

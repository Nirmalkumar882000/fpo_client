import React, { useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, FileSpreadsheet, Save, Info, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PALM_PRODUCTS_MASTER, getProductsForCategory } from '../../../shared/data/palmProductsCatalog';

export const CreateOffer = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedSupplierId = searchParams.get('supplierId');

  const { suppliers, products = [], fpo, createOffer } = useApp();

  const [formData, setFormData] = useState({
    supplierId: preselectedSupplierId || (suppliers[0]?.id || ''),
    productName: PALM_PRODUCTS_MASTER[0].name,
    variety: PALM_PRODUCTS_MASTER[0].variety,
    category: 'Palmyra Products',
    scenario: 'Scenario A', // Scenario A (Commission) vs Scenario B (Procurement)
    quantity: 500,
    unit: PALM_PRODUCTS_MASTER[0].unit,
    expectedQuality: 'Grade A Natural Unrefined Sun-dried',
    harvestDate: new Date().toISOString().split('T')[0],
    farmLocation: 'Palmyra Groves, Udangudi, Thoothukudi',
    supplierExpectedPrice: PALM_PRODUCTS_MASTER[0].baseCost,
    negotiatedPrice: PALM_PRODUCTS_MASTER[0].baseCost,
    salesPrice: 0,
    description: PALM_PRODUCTS_MASTER[0].description,
    images: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80'
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const selectedSupplier = suppliers.find(s => s.id === formData.supplierId);

  const masterProducts = products.filter(p => !(p.id || '').startsWith('PALM-'));
  const getScopedProducts = (cat) => {
    if (masterProducts.length > 0) {
      return masterProducts.filter(p => !cat || p.category === cat);
    }
    return getProductsForCategory(cat, products);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Prevent duplicate offers from double-clicks / repeated Enter presses
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      createOffer({
        supplierId: formData.supplierId,
        supplierName: selectedSupplier ? selectedSupplier.name : 'Unknown Supplier',
        productName: formData.productName,
        variety: formData.variety,
        category: formData.category,
        scenario: formData.scenario,
        quantity: Number(formData.quantity),
        unit: formData.unit,
        expectedQuality: formData.expectedQuality,
        harvestDate: formData.harvestDate,
        farmLocation: formData.farmLocation || selectedSupplier?.farmLocation,
        supplierExpectedPrice: Number(formData.supplierExpectedPrice),
        negotiatedPrice: Number(formData.negotiatedPrice),
        agreedPrice: Number(formData.negotiatedPrice),
        salesPrice: Number(formData.salesPrice) || 0,
        commissionOrMargin: Number(formData.salesPrice) > 0 ? Number(formData.salesPrice) - Number(formData.negotiatedPrice) : 0,
        giEligible: selectedSupplier?.giEligibility || false,
        images: [formData.images],
        status: 'Added to Inventory'
      });
    } catch (err) {
      console.error('Failed to create offer:', err);
      submittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    navigate('/agent/inventory');
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <button
          onClick={() => navigate('/agent/offers')}
          className="text-xs font-semibold text-slate-500 hover:text-emerald-700 flex items-center space-x-1.5 mb-2 transition"
        >
          <ArrowLeft size={14} />
          <span>Back to Offers</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Create Supplier Offer (F02)</h1>
          <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
            Flow F02
          </span>
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Record supplier produce availability and select Scenario A (Commission) or Scenario B (FPO Direct Purchase).
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Scenario Selection Card (F02 / Decision D02) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
            <Info size={16} className="text-emerald-700" />
            <span>Step 1: Select Supplier Deal Type (F02)</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label
              className={`p-4 rounded-xl border-2 cursor-pointer transition flex flex-col justify-between ${
                formData.scenario === 'Scenario A'
                  ? 'border-emerald-600 bg-emerald-50/50'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-emerald-950 text-sm">Scenario A – Commission Model</span>
                  <input
                    type="radio"
                    name="scenario"
                    value="Scenario A"
                    checked={formData.scenario === 'Scenario A'}
                    onChange={() => setFormData({ ...formData, scenario: 'Scenario A' })}
                    className="text-emerald-600 focus:ring-emerald-500"
                  />
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Fixed price with commission. Goods remain stored at the <strong>Supplier Site</strong>. FPO conducts on-farm QC before sale and earns a commission.
                </p>
              </div>
              <span className="text-[11px] font-semibold text-emerald-800 mt-3 inline-block">
                Listing Identity: Supplier Name
              </span>
            </label>

            <label
              className={`p-4 rounded-xl border-2 cursor-pointer transition flex flex-col justify-between ${
                formData.scenario === 'Scenario B'
                  ? 'border-sky-600 bg-sky-50/50'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-sky-950 text-sm">Scenario B – Direct Procurement</span>
                  <input
                    type="radio"
                    name="scenario"
                    value="Scenario B"
                    checked={formData.scenario === 'Scenario B'}
                    onChange={() => setFormData({ ...formData, scenario: 'Scenario B' })}
                    className="text-sky-600 focus:ring-sky-500"
                  />
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Fixed price without commission. <strong>FPO buys and owns goods</strong>, transporting them to the FPO central warehouse and selling with a profit margin.
                </p>
              </div>
              <span className="text-[11px] font-semibold text-sky-800 mt-3 inline-block">
                Listing Identity: FPO Name
              </span>
            </label>
          </div>
        </div>

        {/* Produce & Supplier Details */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
            Step 2: Produce & Supplier Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Select Supplier</label>
              <select
                value={formData.supplierId}
                onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.village}) {s.giEligibility ? '• [GI Certified]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
              <select
                value={formData.category}
                onChange={(e) => {
                  const newCat = e.target.value;
                  const catItems = getScopedProducts(newCat);
                  const first = catItems[0];
                  setFormData({
                    ...formData,
                    category: newCat,
                    ...(first
                      ? {
                          productName: first.name,
                          variety: first.variety || formData.variety,
                          unit: first.unit || formData.unit,
                          description: first.description || formData.description
                        }
                      : {})
                  });
                }}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {fpo?.productCategories?.map((cat, i) => (
                  <option key={i} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Product Name ({formData.category || 'Palm Products'})
              </label>
              {(() => {
                const catProducts = getScopedProducts(formData.category);
                const isKnown = catProducts.some(p => p.name === formData.productName);
                return (
                  <>
                    <select
                      required
                      value={isKnown ? formData.productName : (formData.productName ? '__CUSTOM__' : '')}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '__CUSTOM__') {
                          navigate('/agent/product-details');
                          return;
                        }
                        const matched = catProducts.find(p => p.name === val);
                        if (matched) {
                          setFormData({
                            ...formData,
                            productName: matched.name,
                            variety: matched.variety || formData.variety,
                            unit: matched.unit || 'KG',
                            description: matched.description || formData.description
                          });
                        } else {
                          setFormData({ ...formData, productName: val });
                        }
                      }}
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="">Select Product...</option>
                      {catProducts.map((p) => (
                        <option key={p.name} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                      <option value="__CUSTOM__">+ Custom Product</option>
                    </select>
                    {!isKnown && (
                      <input
                        type="text"
                        required
                        value={formData.productName}
                        onChange={(e) => setFormData({ ...formData, productName: e.target.value })}
                        className="mt-2 w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        placeholder="Enter custom product name"
                      />
                    )}
                  </>
                );
              })()}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Variety / Sub-type</label>
              <input
                type="text"
                required
                value={formData.variety}
                onChange={(e) => setFormData({ ...formData, variety: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="e.g. Traditional Cast Block"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Available Quantity</label>
              <input
                type="number"
                required
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Unit of Measure</label>
              <select
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="KG">KG</option>
                <option value="Quintal">Quintal</option>
                <option value="Piece">Piece</option>
                <option value="Box">Box</option>
                <option value="Dozen">Dozen</option>
                <option value="Bottle (500ml)">Bottle (500ml)</option>
                <option value="Litre">Litre</option>
                <option value="Set">Set</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Agreed Price (₹ per {formData.unit || 'KG'})
              </label>
              <div className="relative">
                <input
                  type="number"
                  required
                  min={1}
                  value={formData.supplierExpectedPrice}
                  onChange={(e) => setFormData({
                    ...formData,
                    supplierExpectedPrice: Number(e.target.value),
                    negotiatedPrice: Number(e.target.value)
                  })}
                  className="w-full pl-3.5 pr-16 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[#0f766e]">
                  / {formData.unit || 'KG'}
                </span>
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block font-mono">
                Total Batch Value: ₹{((Number(formData.quantity) || 0) * (Number(formData.supplierExpectedPrice) || 0)).toLocaleString('en-IN')}
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Harvest / Production Date</label>
              <input
                type="date"
                required
                value={formData.harvestDate}
                onChange={(e) => setFormData({ ...formData, harvestDate: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Quality Specifications Expected</label>
              <input
                type="text"
                value={formData.expectedQuality}
                onChange={(e) => setFormData({ ...formData, expectedQuality: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="e.g. Moisture < 10%, clean aromatic block, no additives"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Product Photo URL</label>
              <input
                type="text"
                value={formData.images}
                onChange={(e) => setFormData({ ...formData, images: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => navigate('/agent/offers')}
            className="px-5 py-2.5 border border-slate-200 text-slate-600 text-xs font-semibold rounded-xl hover:bg-slate-50 text-center"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center justify-center space-x-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Save size={16} />
            <span>{isSubmitting ? 'Submitting…' : 'Submit Offer & Proceed to Price Agreement (F03)'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

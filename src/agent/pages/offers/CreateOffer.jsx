import React, { useState, useRef, useMemo } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, Save, Info, AlertCircle, Package } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PRODUCT_CATEGORIES, getEffectiveMrp } from '../../../shared/data/productCatalogue';
import { getScenarioACommissionPercent, scenarioASupplierRate, scenarioACommissionPerUnit } from '../../../shared/utils/commission';

const inputCls = 'w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500';

export const CreateOffer = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedSupplierId = searchParams.get('supplierId');

  const { suppliers = [], products = [], createOffer, showToast, fpo } = useApp();
  const commissionPct = getScenarioACommissionPercent(fpo);

  // Every field starts empty — the user picks the supplier and a catalogue product.
  const [formData, setFormData] = useState({
    scenario: 'Scenario A', // Scenario A (Commission) vs Scenario B (Procurement)
    supplierId: preselectedSupplierId || '',
    category: '',
    productId: '',
    variety: '',
    quantity: '',
    agreedPrice: '',
    batchSalesPrice: '', // Scenario B only: selling price for this warehouse batch
    harvestDate: '',
    expectedQuality: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const set = (patch) => setFormData(prev => ({ ...prev, ...patch }));

  const selectedSupplier = suppliers.find(s => s.id === formData.supplierId);

  // Only categories that actually have products in the Product Catalogue
  const categories = useMemo(() => {
    const used = new Set(products.map(p => p.category).filter(Boolean));
    const ordered = PRODUCT_CATEGORIES.filter(c => used.has(c));
    const extra = [...used].filter(c => !PRODUCT_CATEGORIES.includes(c)).sort();
    return [...ordered, ...extra];
  }, [products]);

  const categoryProducts = useMemo(
    () => products
      .filter(p => !formData.category || p.category === formData.category)
      .sort((a, b) => (a.name || '').localeCompare(b.name || '')),
    [products, formData.category]
  );

  const selectedProduct = products.find(p => p.id === formData.productId) || null;
  const unit = selectedProduct?.unit || 'KG';
  const sellingPrice = Number(selectedProduct?.salesPrice ?? selectedProduct?.price ?? 0);
  const mrp = selectedProduct ? getEffectiveMrp(selectedProduct) : 0;
  const quantity = Number(formData.quantity) || 0;
  const isScenarioA = formData.scenario === 'Scenario A';
  // Scenario A: supplier price is auto-calculated = Selling Price − FPO commission % (FPO Profile)
  const agreedPrice = isScenarioA
    ? scenarioASupplierRate(sellingPrice, commissionPct)
    : (Number(formData.agreedPrice) || 0);
  const commissionPerUnit = isScenarioA ? scenarioACommissionPerUnit(sellingPrice, commissionPct) : 0;
  // Scenario B (FPO-owned stock) can sell each batch at its own price; blank = catalogue price.
  const batchSellingPrice = !isScenarioA && Number(formData.batchSalesPrice) > 0
    ? Number(formData.batchSalesPrice)
    : sellingPrice;
  const marginPerUnit = (isScenarioA ? sellingPrice : batchSellingPrice) - agreedPrice;
  const priceError = selectedProduct && agreedPrice > 0 && isScenarioA && agreedPrice >= sellingPrice
    ? `For Scenario A the agreed price must be below the catalogue Selling Price (₹${sellingPrice}/${unit}).`
    : '';

  const handleSubmit = (e) => {
    e.preventDefault();
    // Prevent duplicate offers from double-clicks / repeated Enter presses
    if (submittingRef.current) return;

    if (!selectedSupplier) {
      showToast('Please select a supplier.', 'error');
      return;
    }
    if (!selectedProduct) {
      showToast('Please select a product from the Product Catalogue.', 'error');
      return;
    }
    if (quantity <= 0 || agreedPrice <= 0) {
      showToast(isScenarioA ? 'Enter a valid quantity (the product needs a Selling Price in the catalogue).' : 'Enter a valid quantity and agreed price.', 'error');
      return;
    }
    if (priceError) {
      showToast(priceError, 'error');
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    let created = null;
    try {
      created = createOffer({
        supplierId: selectedSupplier.id,
        supplierName: selectedSupplier.name,
        productId: selectedProduct.id,
        productName: selectedProduct.name,
        category: selectedProduct.category,
        variety: formData.variety.trim(),
        scenario: formData.scenario,
        quantity,
        unit,
        expectedQuality: formData.expectedQuality.trim(),
        harvestDate: formData.harvestDate,
        farmLocation: selectedSupplier.farmLocation || '',
        supplierExpectedPrice: agreedPrice,
        negotiatedPrice: agreedPrice,
        agreedPrice,
        batchSalesPrice: isScenarioA ? undefined : batchSellingPrice,
        giEligible: Boolean(selectedSupplier.giEligibility)
      });
    } catch (err) {
      console.error('Failed to create offer:', err);
    }

    if (!created) {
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
                  Fixed price with commission. Goods remain stored at the <strong>Supplier Site</strong>. FPO conducts on-farm QC before sale and earns a <strong>{commissionPct}% commission</strong> per {unit} (supplier gets {100 - commissionPct}% of the Selling Price).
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

          {products.length === 0 ? (
            <div className="p-6 text-center rounded-xl border border-dashed border-slate-300 bg-slate-50 space-y-2">
              <Package size={26} className="mx-auto text-slate-400" />
              <p className="text-sm font-bold text-slate-700">No products in the Product Catalogue yet</p>
              <p className="text-xs text-slate-500">Add the product with its Selling Price & MRP first, then record supply here.</p>
              <Link to="/agent/product-details" className="inline-block mt-1 px-4 py-2 bg-emerald-700 text-white text-xs font-bold rounded-xl">
                Go to Product Catalogue
              </Link>
            </div>
          ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Supplier *</label>
              <select
                required
                value={formData.supplierId}
                onChange={(e) => set({ supplierId: e.target.value })}
                className={inputCls}
              >
                <option value="">Select Supplier...</option>
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.village}) {s.giEligibility ? '• [GI Certified]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Category *</label>
              <select
                required
                value={formData.category}
                onChange={(e) => set({ category: e.target.value, productId: '' })}
                className={inputCls}
              >
                <option value="">Select Category...</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Product * <span className="font-normal text-slate-400">(from Product Catalogue)</span></label>
              <select
                required
                disabled={!formData.category}
                value={formData.productId}
                onChange={(e) => set({ productId: e.target.value })}
                className={`${inputCls} font-semibold disabled:opacity-60`}
              >
                <option value="">{formData.category ? 'Select Product...' : 'Select a category first'}</option>
                {categoryProducts.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Variety / Grade <span className="font-normal text-slate-400">(Optional)</span></label>
              <input
                type="text"
                value={formData.variety}
                onChange={(e) => set({ variety: e.target.value })}
                className={inputCls}
                placeholder="e.g. Traditional Block"
              />
            </div>

            {selectedProduct && (
              <div className="sm:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 text-xs">
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Unit</span>
                  <span className="font-bold text-slate-800">{unit}</span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Selling Price</span>
                  <span className="font-mono font-extrabold text-emerald-700">₹{sellingPrice.toLocaleString('en-IN')} / {unit}</span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">MRP</span>
                  <span className="font-mono text-slate-600">{mrp > 0 ? `₹${mrp.toLocaleString('en-IN')}` : '—'}</span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Current Stock</span>
                  <span className="font-mono text-slate-700">{Number(selectedProduct.availableQuantity || 0).toLocaleString('en-IN')} {unit}</span>
                </div>
                <p className="col-span-2 sm:col-span-4 text-[10px] text-slate-500">
                  {isScenarioA
                    ? 'Prices come from the Product Catalogue and can only be changed there.'
                    : 'Scenario B: you can set a separate selling price for this warehouse batch below.'}
                </p>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Available Quantity ({unit}) *</label>
              <input
                type="number"
                required
                min={1}
                value={formData.quantity}
                onChange={(e) => set({ quantity: e.target.value })}
                className={inputCls}
                placeholder="0"
              />
            </div>

            {isScenarioA ? (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Agreed Supplier Price (₹ per {unit}) <span className="font-normal text-slate-400">— auto @ {commissionPct}% commission</span>
                </label>
                <div className="relative">
                  <div className={`${inputCls} pr-16 font-mono font-bold text-emerald-900 bg-emerald-50 border-emerald-300`}>
                    {selectedProduct ? `₹${agreedPrice.toLocaleString('en-IN')}` : '—'}
                  </div>
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[#0f766e]">
                    / {unit}
                  </span>
                </div>
                <span className="text-[10px] text-slate-500 mt-1 block font-mono">
                  {selectedProduct
                    ? <>Selling ₹{sellingPrice.toLocaleString('en-IN')} − {commissionPct}% FPO commission ₹{commissionPerUnit.toLocaleString('en-IN')} = Supplier ₹{agreedPrice.toLocaleString('en-IN')}/{unit}</>
                    : 'Select a product to calculate the supplier price.'}
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5 block font-mono">
                  Total Batch Value (supplier): ₹{(quantity * agreedPrice).toLocaleString('en-IN')} •{' '}
                  <Link to="/agent/fpo-profile" className="text-emerald-700 font-semibold hover:underline">Change % in FPO Profile</Link>
                </span>
              </div>
            ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                FPO Purchase Price (₹ per {unit}) *
              </label>
              <div className="relative">
                <input
                  type="number"
                  required
                  min={1}
                  value={formData.agreedPrice}
                  onChange={(e) => set({ agreedPrice: e.target.value })}
                  className={`${inputCls} pr-16 font-mono font-semibold ${priceError ? 'border-rose-400 focus:ring-rose-400' : ''}`}
                  placeholder="0"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[#0f766e]">
                  / {unit}
                </span>
              </div>
              {priceError ? (
                <span className="text-[11px] font-semibold text-rose-600 mt-1 flex items-center gap-1">
                  <AlertCircle size={12} />
                  <span>{priceError}</span>
                </span>
              ) : (
                <span className="text-[10px] text-slate-400 mt-1 block font-mono">
                  Total Batch Value: ₹{(quantity * agreedPrice).toLocaleString('en-IN')}
                  {selectedProduct && agreedPrice > 0 && (
                    <> • FPO Margin: ₹{marginPerUnit.toLocaleString('en-IN')}/{unit}</>
                  )}
                </span>
              )}
            </div>
            )}

            {!isScenarioA && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Batch Selling Price (₹ per {unit}) <span className="font-normal text-slate-400">(Scenario B)</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={1}
                    value={formData.batchSalesPrice}
                    onChange={(e) => set({ batchSalesPrice: e.target.value })}
                    className={`${inputCls} pr-16 font-mono font-semibold`}
                    placeholder={sellingPrice ? String(sellingPrice) : '0'}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[#0f766e]">
                    / {unit}
                  </span>
                </div>
                <span className={`text-[10px] mt-1 block font-mono ${agreedPrice > 0 && batchSellingPrice <= agreedPrice ? 'text-amber-700 font-semibold' : 'text-slate-400'}`}>
                  {formData.batchSalesPrice
                    ? `Buyer Portal shows this batch as a separate card at ₹${batchSellingPrice}/${unit}.`
                    : `Blank = catalogue Selling Price ₹${sellingPrice}/${unit}.`}
                  {agreedPrice > 0 && batchSellingPrice <= agreedPrice && ' Selling price is not above the purchase price.'}
                </span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Harvest / Production Date <span className="font-normal text-slate-400">(Optional)</span></label>
              <input
                type="date"
                value={formData.harvestDate}
                onChange={(e) => set({ harvestDate: e.target.value })}
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Quality Specification <span className="font-normal text-slate-400">(Optional)</span></label>
              <input
                type="text"
                value={formData.expectedQuality}
                onChange={(e) => set({ expectedQuality: e.target.value })}
                className={inputCls}
                placeholder="e.g. Moisture < 10%, no additives"
              />
            </div>
          </div>
          )}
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
            disabled={isSubmitting || products.length === 0 || Boolean(priceError)}
            className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center justify-center space-x-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Save size={16} />
            <span>{isSubmitting ? 'Submitting…' : 'Submit & Add to Inventory'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

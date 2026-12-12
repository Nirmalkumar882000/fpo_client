import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ShoppingCart, UserPlus, Save, Building2, Truck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { calculateOrderGstSummary, getItemGstRate } from '../../../shared/utils/gstCalculator';
import { getWholesaleTierPricing, isWholesaleClient, computeClientCreditSummary } from '../../../shared/utils/wholesaleEngine';
import { getScenarioACommissionPercent, scenarioASupplierRate } from '../../../shared/utils/commission';

// Numbered section heading used by each form step.
const StepTitle = ({ n, icon: Icon, title, hint, right }) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
    <div className="flex items-center gap-2.5">
      <span className="w-6 h-6 rounded-full bg-emerald-700 text-white text-xs font-bold flex items-center justify-center shrink-0">{n}</span>
      <div>
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
          <Icon size={16} className="text-emerald-700" /> {title}
        </h2>
        {hint && <p className="text-xs text-slate-500">{hint}</p>}
      </div>
    </div>
    {right}
  </div>
);

export const ManualOrderEntry = () => {
  const navigate = useNavigate();
  const { products, fpo, clients = [], orders = [], createManualOrder, showToast } = useApp();

  const initialClient = clients[0] || null;
  const [selectedClientId, setSelectedClientId] = useState(initialClient?.id || 'custom');
  const [buyerName, setBuyerName] = useState(initialClient ? `${initialClient.name} (${initialClient.businessName})` : 'Sri Krishna Sweets (Tiruppur)');
  const [buyerPhone, setBuyerPhone] = useState(initialClient?.phone || '+91 94431 88200');
  const [buyerEmail, setBuyerEmail] = useState(initialClient?.email || 'orders@srikrishna.in');
  const [buyerAddress, setBuyerAddress] = useState(initialClient?.billingAddress || '14, Kumaran Road, Tiruppur, Tamil Nadu');
  const [district, setDistrict] = useState(initialClient?.district || 'Tiruppur');
  const [pincode, setPincode] = useState(initialClient?.pincode || '641601');
  const [orderCategory, setOrderCategory] = useState(isWholesaleClient(initialClient) ? 'Wholesale B2B' : 'Retail / Direct');
  const [poNumber, setPoNumber] = useState(isWholesaleClient(initialClient) ? `PO-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}` : '');
  const [buyerGstNumber, setBuyerGstNumber] = useState(initialClient?.gstNumber || '');
  const [applyWholesaleSlab, setApplyWholesaleSlab] = useState(true);

  const selectedClient = clients.find(c => c.id === selectedClientId) || null;
  const clientCredit = computeClientCreditSummary(selectedClient, orders);

  const handleClientSelect = (clientId) => {
    setSelectedClientId(clientId);
    if (clientId === 'custom') {
      setBuyerName('');
      setBuyerPhone('');
      setBuyerEmail('');
      setBuyerAddress('');
      setDistrict('');
      setPincode('');
      setBuyerGstNumber('');
      setOrderCategory('Retail / Direct');
      setPoNumber('');
      setPaymentMode('Cash on Delivery');
      return;
    }
    const client = clients.find(c => c.id === clientId);
    if (client) {
      setBuyerName(client.businessName ? `${client.name} (${client.businessName})` : client.name);
      setBuyerPhone(client.phone || '');
      setBuyerEmail(client.email || '');
      setBuyerAddress(client.billingAddress || '');
      setDistrict(client.district || 'Coimbatore');
      setPincode(client.pincode || '641012');
      setBuyerGstNumber(client.gstNumber || '');
      const ws = isWholesaleClient(client);
      setOrderCategory(ws ? 'Wholesale B2B' : 'Retail / Direct');
      setPoNumber(ws ? `PO-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}` : '');
      setPaymentMode(ws ? 'Wholesale Credit (Net 30)' : 'Cash on Delivery');
    }
  };

  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id || '');
  const [quantity, setQuantity] = useState(50);
  const [deliveryMode, setDeliveryMode] = useState('Courier Delivery');
  const [deliveryCharges, setDeliveryCharges] = useState(350);
  const [gstOption, setGstOption] = useState('auto'); // 'auto' | 0 | 5 | 12
  const [paymentMode, setPaymentMode] = useState(isWholesaleClient(initialClient) ? 'Wholesale Credit (Net 30)' : 'Cash on Delivery');

  const selectedProduct = products.find(p => p.id === selectedProductId) || products[0];

  const tierPricing = getWholesaleTierPricing(
    selectedProduct,
    Number(quantity) || 1,
    selectedClient,
    orderCategory === 'Wholesale B2B' && applyWholesaleSlab
  );
  const effectiveUnitRate = (orderCategory === 'Wholesale B2B' && applyWholesaleSlab)
    ? tierPricing.effectiveUnitPrice
    : Number(selectedProduct?.salesPrice || 0);

  const effectiveDelivery = deliveryMode === 'Buyer Pickup from Supplier Site' ? 0 : Number(deliveryCharges);
  const gstSummary = calculateOrderGstSummary({
    items: selectedProduct
      ? [{ ...selectedProduct, quantity: Number(quantity) || 1, unitPrice: effectiveUnitRate }]
      : [],
    deliveryCharges: effectiveDelivery,
    discountAmount: 0,
    gstOverride: gstOption
  });
  const subtotal = gstSummary.rawItemsSubtotal;
  const detectedRate = getItemGstRate(selectedProduct, gstOption);
  const grandTotal = gstSummary.grandTotal;

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!selectedProduct) {
      showToast('Please select a valid product.', 'error');
      return;
    }

    // Decision D11: Validate stock
    if (selectedProduct.availableQuantity < Number(quantity)) {
      showToast(`Only ${selectedProduct.availableQuantity} ${selectedProduct.unit} available. Please reduce the quantity.`, 'error');
      return;
    }

    // Wholesale Net-30 credit check
    if (paymentMode === 'Wholesale Credit (Net 30)' && selectedClient && grandTotal > clientCredit.availableCredit) {
      showToast(
        `Insufficient B2B credit limit for ${selectedClient.businessName}. Available Credit: ₹${clientCredit.availableCredit.toLocaleString('en-IN')}, Order Total: ₹${grandTotal.toLocaleString('en-IN')}.`,
        'error'
      );
      return;
    }

    const orderPayload = {
      buyer: {
        clientId: selectedClient?.id || '',
        name: buyerName,
        phone: buyerPhone,
        email: buyerEmail,
        address: buyerAddress,
        gstNumber: buyerGstNumber,
        district,
        pincode
      },
      orderCategory,
      poNumber: orderCategory === 'Wholesale B2B' ? poNumber : '',
      buyerGstNumber,
      wholesaleDiscountAmount: orderCategory === 'Wholesale B2B' && applyWholesaleSlab ? tierPricing.wholesaleSavings : 0,
      scenario: selectedProduct.scenario,
      items: [
        {
          productId: selectedProduct.id,
          productName: selectedProduct.name,
          supplierId: selectedProduct.supplierId,
          supplierName: selectedProduct.sellerName,
          unitPrice: effectiveUnitRate,
          supplierPrice: selectedProduct.scenario === 'Scenario A'
            ? scenarioASupplierRate(effectiveUnitRate, getScenarioACommissionPercent(fpo))
            : (selectedProduct.purchasePrice || selectedProduct.supplierPrice),
          commissionPercent: selectedProduct.scenario === 'Scenario A' ? getScenarioACommissionPercent(fpo) : undefined,
          quantity: Number(quantity),
          unit: selectedProduct.unit,
          wholesaleSlabBadge: orderCategory === 'Wholesale B2B' && applyWholesaleSlab ? tierPricing.slabBadge : null,
          subtotal
        }
      ],
      itemsSubtotal: subtotal,
      deliveryMode,
      deliveryCharges: effectiveDelivery,
      gstRate: gstSummary.gstRate,
      gstAmount: gstSummary.gstAmount,
      cgst: gstSummary.cgst,
      sgst: gstSummary.sgst,
      grandTotal,
      paymentMode,
      paymentStatus:
        paymentMode === 'Online Payment Link' || paymentMode === 'NEFT / RTGS Bulk Transfer'
          ? 'Paid'
          : paymentMode === 'Wholesale Credit (Net 30)'
            ? 'Credit Approved - Due Net 30'
            : 'COD'
    };

    const created = createManualOrder(orderPayload);
    if (created) {
      navigate('/agent/orders');
    }
  };

  const unit = selectedProduct?.unit || 'KG';
  const qtyNum = Number(quantity) || 0;
  const available = Number(selectedProduct?.availableQuantity || 0);
  const overStock = qtyNum > available;
  const isWholesale = orderCategory === 'Wholesale B2B';
  const slabActive = isWholesale && applyWholesaleSlab && tierPricing.isWholesaleApplied;
  const overCredit = paymentMode === 'Wholesale Credit (Net 30)' && selectedClient && grandTotal > clientCredit.availableCredit;
  const money = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`;

  const inputCls = 'w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition';
  const labelCls = 'block text-xs font-semibold text-slate-600 mb-1';
  const cardCls = 'bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3';

  const DELIVERY_OPTIONS = [
    { value: 'Courier Delivery', label: 'Courier', sub: '+₹350' },
    { value: 'FPO Vehicle Dispatch (DC + Gatepass)', label: 'FPO Vehicle', sub: '+₹350' },
    { value: 'Buyer Pickup from Supplier Site', label: 'Self Pickup', sub: 'Free' }
  ];

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      {/* Header */}
      <div>
        <button
          onClick={() => navigate('/agent/orders')}
          className="text-xs font-semibold text-slate-500 hover:text-emerald-700 flex items-center gap-1.5 mb-1 transition"
        >
          <ArrowLeft size={14} />
          <span>Back to Orders</span>
        </button>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">New Manual Order</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Book an order received by phone or in person. Stock is checked and reserved when you create it.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        {/* ---------- Form ---------- */}
        <div className="lg:col-span-2 space-y-4">
          {/* Step 1: Buyer */}
          <section className={cardCls}>
            <StepTitle
              n={1}
              icon={UserPlus}
              title="Buyer"
              right={
                <select
                  value={selectedClientId}
                  onChange={(e) => handleClientSelect(e.target.value)}
                  className="w-full sm:w-72 text-sm font-semibold bg-emerald-50 text-emerald-950 border border-emerald-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                >
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.businessName || c.name} ({c.district})
                    </option>
                  ))}
                  <option value="custom">+ New buyer (not registered)</option>
                </select>
              }
            />

            {selectedClient && (
              <div className="p-3 bg-indigo-50/60 border border-indigo-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-2">
                  <Building2 size={15} className="text-indigo-700" />
                  <span className="font-bold text-indigo-950">{selectedClient.businessName || selectedClient.name}</span>
                  {selectedClient.type && <span className="text-indigo-700">· {selectedClient.type}</span>}
                </span>
                <span className="flex items-center gap-3">
                  <span className="text-slate-600">Credit limit <strong className="text-slate-900">{money(clientCredit.creditLimit)}</strong></span>
                  <span className="text-emerald-800">Available <strong>{money(clientCredit.availableCredit)}</strong></span>
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Name *</label>
                <input type="text" required value={buyerName} onChange={(e) => setBuyerName(e.target.value)} className={inputCls} placeholder="Customer or business name" />
              </div>
              <div>
                <label className={labelCls}>Phone *</label>
                <input type="tel" required value={buyerPhone} onChange={(e) => setBuyerPhone(e.target.value)} className={`${inputCls} font-mono`} placeholder="+91 ..." />
              </div>
              <div>
                <label className={labelCls}>Email</label>
                <input type="email" value={buyerEmail} onChange={(e) => setBuyerEmail(e.target.value)} className={inputCls} placeholder="name@example.com" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>District *</label>
                  <input type="text" required value={district} onChange={(e) => setDistrict(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Pincode</label>
                  <input type="text" inputMode="numeric" value={pincode} onChange={(e) => setPincode(e.target.value)} className={`${inputCls} font-mono`} />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Delivery address *</label>
                <textarea
                  required
                  rows={1}
                  value={buyerAddress}
                  onChange={(e) => setBuyerAddress(e.target.value)}
                  className={`${inputCls} resize-none`}
                  placeholder="Door no, street, area, city"
                />
              </div>
            </div>

            {/* Business details */}
            <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>Order type</label>
                <select value={orderCategory} onChange={(e) => setOrderCategory(e.target.value)} className={inputCls}>
                  <option value="Retail / Direct">Retail</option>
                  <option value="Wholesale B2B">Wholesale (B2B)</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Buyer GSTIN</label>
                <input
                  type="text"
                  placeholder="Optional"
                  value={buyerGstNumber}
                  onChange={(e) => setBuyerGstNumber(e.target.value.toUpperCase())}
                  className={`${inputCls} font-mono`}
                />
              </div>
              {isWholesale && (
                <div>
                  <label className={labelCls}>Client PO number</label>
                  <input
                    type="text"
                    placeholder="PO-2026-001"
                    value={poNumber}
                    onChange={(e) => setPoNumber(e.target.value)}
                    className={`${inputCls} font-mono`}
                  />
                </div>
              )}
            </div>
          </section>

          {/* Step 2: Produce */}
          <section className={cardCls}>
            <StepTitle n={2} icon={ShoppingCart} title="Produce & quantity" />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className={labelCls}>Produce</label>
                <select value={selectedProductId} onChange={(e) => setSelectedProductId(e.target.value)} className={`${inputCls} font-semibold`}>
                  {products.map(p => (
                    <option key={p.id} value={p.id} disabled={Number(p.availableQuantity) <= 0}>
                      {p.name} — ₹{p.salesPrice}/{p.unit} · {p.availableQuantity} {p.unit} left
                    </option>
                  ))}
                </select>
                {selectedProduct && (
                  <p className="text-xs text-slate-500 mt-1.5">
                    {String(selectedProduct.scenario || '').toUpperCase().endsWith('A') ? 'Ships from supplier site' : 'From FPO warehouse'}
                    {selectedProduct.sellerName ? ` · ${selectedProduct.sellerName}` : ''}
                  </p>
                )}
              </div>

              <div>
                <label className={labelCls}>Quantity ({unit})</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={available || 99999}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className={`${inputCls} font-bold ${overStock ? 'border-rose-400 focus:ring-rose-400' : ''}`}
                />
                <p className={`text-xs font-semibold mt-1.5 ${overStock ? 'text-rose-600' : 'text-emerald-700'}`}>
                  {overStock ? `Only ${available} ${unit} available` : `${available} ${unit} available`}
                </p>
              </div>
            </div>

            {isWholesale && (
              <label className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs cursor-pointer">
                <span className="flex items-center gap-2 font-semibold text-indigo-950">
                  <input
                    type="checkbox"
                    checked={applyWholesaleSlab}
                    onChange={(e) => setApplyWholesaleSlab(e.target.checked)}
                    className="rounded text-indigo-600"
                  />
                  <span>
                    Wholesale volume discount
                    <span className="block font-normal text-indigo-700">25+ = 5% · 50+ = 8% · 100+ = 12% off</span>
                  </span>
                </span>
                {slabActive && (
                  <span className="px-2.5 py-1 bg-indigo-700 text-white rounded-full font-bold text-[11px]">
                    {tierPricing.slabBadge} · ₹{effectiveUnitRate}/{unit} · Save {money(tierPricing.wholesaleSavings)}
                  </span>
                )}
              </label>
            )}
          </section>

          {/* Step 3: Delivery & payment */}
          <section className={cardCls}>
            <StepTitle n={3} icon={Truck} title="Delivery & payment" />

            <div>
              <label className={labelCls}>Delivery</label>
              <div className="grid grid-cols-3 gap-2">
                {DELIVERY_OPTIONS.map(opt => {
                  const active = deliveryMode === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setDeliveryMode(opt.value);
                        setDeliveryCharges(opt.value === 'Buyer Pickup from Supplier Site' ? 0 : 350);
                      }}
                      className={`px-3 py-2 rounded-xl border text-left transition ${
                        active ? 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600' : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <span className={`block text-sm font-bold ${active ? 'text-emerald-900' : 'text-slate-800'}`}>{opt.label}</span>
                      <span className="block text-xs text-slate-500">{opt.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Payment</label>
                <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)} className={inputCls}>
                  <option value="Cash on Delivery">Cash on Delivery</option>
                  <option value="Agent UPI QR">Agent UPI QR</option>
                  <option value="Online Payment Link">Online payment link (paid)</option>
                  <option value="NEFT / RTGS Bulk Transfer">Bank transfer – NEFT / RTGS (paid)</option>
                  {selectedClient && <option value="Wholesale Credit (Net 30)">Credit – pay in 30 days</option>}
                </select>
                {overCredit && (
                  <p className="text-xs text-rose-600 font-semibold mt-1.5">
                    Order total is more than the available credit ({money(clientCredit.availableCredit)}).
                  </p>
                )}
              </div>
              <div>
                <label className={labelCls}>GST</label>
                <select value={gstOption} onChange={(e) => setGstOption(e.target.value)} className={inputCls}>
                  <option value="auto">Auto by produce ({detectedRate}%)</option>
                  <option value="0">0% (exempt)</option>
                  <option value="5">5%</option>
                  <option value="12">12%</option>
                </select>
              </div>
            </div>
          </section>
        </div>

        {/* ---------- Summary (sticky) ---------- */}
        <aside className="lg:sticky lg:top-20">
          <section className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-slate-900">Order summary</h2>

            <div className="text-xs space-y-1">
              <p className="font-semibold text-slate-900 text-sm truncate" title={buyerName}>{buyerName || 'No buyer yet'}</p>
              {buyerPhone && <p className="text-slate-500 font-mono">{buyerPhone}</p>}
              <p className="text-slate-500">{isWholesale ? 'Wholesale' : 'Retail'}{district ? ` · ${district}` : ''}</p>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl text-xs">
              <p className="font-semibold text-slate-900">{selectedProduct?.name || 'No produce selected'}</p>
              <p className="text-slate-500 mt-0.5">{qtyNum} {unit} × ₹{effectiveUnitRate}</p>
            </div>

            <dl className="text-sm space-y-2">
              <div className="flex justify-between text-slate-600">
                <dt>Subtotal</dt>
                <dd className="font-semibold text-slate-800">{money(subtotal)}</dd>
              </div>
              {slabActive && tierPricing.wholesaleSavings > 0 && (
                <div className="flex justify-between text-indigo-700">
                  <dt>Wholesale discount</dt>
                  <dd className="font-semibold">−{money(tierPricing.wholesaleSavings)}</dd>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <dt>Delivery</dt>
                <dd className="font-semibold text-slate-800">{effectiveDelivery === 0 ? 'Free' : money(effectiveDelivery)}</dd>
              </div>
              <div className="flex justify-between text-slate-600">
                <dt>GST ({gstSummary.gstRate}%)</dt>
                <dd className="font-semibold text-slate-800">{money(gstSummary.gstAmount)}</dd>
              </div>
              <div className="flex justify-between items-center pt-3 border-t border-slate-200">
                <dt className="font-bold text-slate-900">Total</dt>
                <dd className="text-xl font-extrabold text-emerald-900">{money(grandTotal)}</dd>
              </div>
            </dl>

            <p className="text-xs text-slate-500">Payment: <span className="font-semibold text-slate-700">{paymentMode}</span></p>

            <button
              type="submit"
              disabled={overStock || overCredit || !selectedProduct}
              className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-sm rounded-xl shadow-sm transition flex items-center justify-center gap-2"
            >
              <Save size={16} />
              Create Order
            </button>
            {(overStock || overCredit) && (
              <p className="text-xs text-rose-600 font-semibold text-center">
                {overStock ? 'Reduce the quantity to available stock.' : 'Order is above the available credit.'}
              </p>
            )}
            <button
              type="button"
              onClick={() => navigate('/agent/orders')}
              className="w-full py-2 text-slate-600 text-xs font-semibold rounded-xl hover:bg-slate-50"
            >
              Cancel
            </button>
          </section>
        </aside>
      </form>
    </div>
  );
};

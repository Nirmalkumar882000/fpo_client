import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ShoppingCart, UserPlus, Save, Building2, ShieldCheck, Layers } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { calculateOrderGstSummary, getItemGstRate } from '../../../shared/utils/gstCalculator';
import { getWholesaleTierPricing, isWholesaleClient, computeClientCreditSummary } from '../../../shared/utils/wholesaleEngine';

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
    }
  };

  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id || '');
  const [quantity, setQuantity] = useState(50);
  const [deliveryMode, setDeliveryMode] = useState('FPO Delivery');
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
      showToast(`Decision D11: Quantity exceeds available stock (${selectedProduct.availableQuantity} ${selectedProduct.unit}). Reduce quantity.`, 'error');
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
          supplierPrice: selectedProduct.supplierPrice || selectedProduct.purchasePrice,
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

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <button
          onClick={() => navigate('/agent/orders')}
          className="text-xs font-semibold text-slate-500 hover:text-emerald-700 flex items-center space-x-1.5 mb-2 transition"
        >
          <ArrowLeft size={14} />
          <span>Back to Orders Queue</span>
        </button>

        <div className="flex items-center space-x-2">
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Manual Order Booking (Flow F09)</h1>
          <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
            Flow F09
          </span>
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Record customer orders received over phone or in person. Validates available stock and immediately locks inventory.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Buyer Registration */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
              <UserPlus size={16} className="text-emerald-700" />
              <span>Step 1: Buyer / Client Information</span>
            </h2>
            <div className="flex items-center space-x-2">
              <span className="text-xs text-slate-500 font-semibold">Registered Client:</span>
              <select
                value={selectedClientId}
                onChange={(e) => handleClientSelect(e.target.value)}
                className="text-xs font-bold bg-emerald-50 text-emerald-950 border border-emerald-300 rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
              >
                {clients.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.businessName || c.name} ({c.district})
                  </option>
                ))}
                <option value="custom">+ Unregistered Custom Buyer</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Customer / Enterprise Name</label>
              <input
                type="text"
                required
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Contact Phone</label>
              <input
                type="text"
                required
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Email Address</label>
              <input
                type="email"
                value={buyerEmail}
                onChange={(e) => setBuyerEmail(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">District</label>
              <input
                type="text"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Complete Delivery Address</label>
              <input
                type="text"
                required
                value={buyerAddress}
                onChange={(e) => setBuyerAddress(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Order Trade Channel</label>
              <select
                value={orderCategory}
                onChange={(e) => setOrderCategory(e.target.value)}
                className="w-full px-3.5 py-2 bg-indigo-50/70 border border-indigo-200 rounded-xl text-xs font-bold text-indigo-950 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Wholesale B2B">Wholesale B2B (Bulk Slabs & Net-30 Credit)</option>
                <option value="Retail / Direct">Retail / Direct Customer</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Buyer GSTIN</label>
                <input
                  type="text"
                  placeholder="33AAB..."
                  value={buyerGstNumber}
                  onChange={(e) => setBuyerGstNumber(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Client PO Reference</label>
                <input
                  type="text"
                  placeholder="PO-2026-001"
                  value={poNumber}
                  onChange={(e) => setPoNumber(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>
            </div>
          </div>

          {selectedClient && (
            <div className="p-3 bg-indigo-50/60 border border-indigo-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center space-x-2">
                <Building2 size={15} className="text-indigo-700" />
                <span className="font-bold text-indigo-950">{selectedClient.businessName}</span>
                <span className="text-indigo-700">({selectedClient.type})</span>
              </div>
              <div className="flex items-center space-x-3 font-mono">
                <span>
                  Credit Limit: <strong>₹{clientCredit.creditLimit.toLocaleString('en-IN')}</strong>
                </span>
                <span className="text-emerald-800">
                  Available Credit: <strong>₹{clientCredit.availableCredit.toLocaleString('en-IN')}</strong>
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Product Selection & Stock Validation (Decision D11) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
            <ShoppingCart size={16} className="text-emerald-700" />
            <span>Step 2: Produce & Quantity (Decision D11 Stock Check)</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Select Catalogue Produce</label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold"
              >
                {products.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} - ₹{p.salesPrice}/{p.unit} [{p.scenario}] (Available: {p.availableQuantity} {p.unit})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Order Quantity ({selectedProduct?.unit})
              </label>
              <input
                type="number"
                required
                min={1}
                max={selectedProduct?.availableQuantity || 99999}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <span className="text-[11px] text-emerald-700 font-semibold block mt-1">
                Available to lock: {selectedProduct?.availableQuantity} {selectedProduct?.unit}
              </span>
            </div>
          </div>

          {orderCategory === 'Wholesale B2B' && (
            <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs">
              <label className="flex items-center space-x-2 cursor-pointer font-semibold text-indigo-950">
                <input
                  type="checkbox"
                  checked={applyWholesaleSlab}
                  onChange={(e) => setApplyWholesaleSlab(e.target.checked)}
                  className="text-indigo-600 rounded"
                />
                <span>Apply Wholesale Volume Slab Discount (25+ = 5% off, 50+ = 8% off, 100+ = 12% off)</span>
              </label>
              {applyWholesaleSlab && tierPricing.isWholesaleApplied && (
                <span className="px-2.5 py-0.5 bg-indigo-700 text-white rounded-full font-bold text-[11px]">
                  {tierPricing.slabBadge} • Rate ₹{effectiveUnitRate}/{selectedProduct?.unit} (Save ₹{tierPricing.wholesaleSavings.toLocaleString('en-IN')})
                </span>
              )}
            </div>
          )}
        </div>

        {/* Delivery, GST & Payment Options */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
            Step 3: Delivery Mode, Applicable GST (F08-5 / F09) & Payment Method
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Delivery Option</label>
              <select
                value={deliveryMode}
                onChange={(e) => {
                  setDeliveryMode(e.target.value);
                  if (e.target.value === 'Buyer Pickup from Supplier Site') {
                    setDeliveryCharges(0);
                  } else if (e.target.value === 'Supplier Direct Delivery') {
                    setDeliveryCharges(400);
                  } else {
                    setDeliveryCharges(350);
                  }
                }}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="FPO Delivery">FPO Logistics Delivery (+₹350)</option>
                <option value="Supplier Direct Delivery">Supplier Direct Delivery (+₹400)</option>
                <option value="Buyer Pickup from Supplier Site">Buyer Pickup from Supplier Site (₹0)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">GST Tax Slab (F09)</label>
              <select
                value={gstOption}
                onChange={(e) => setGstOption(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold"
              >
                <option value="auto">Auto by Produce ({detectedRate}% GST)</option>
                <option value="0">0% GST (Raw Agri Exempt)</option>
                <option value="5">5% GST (2.5% CGST + 2.5% SGST)</option>
                <option value="12">12% GST (6% CGST + 6% SGST)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Payment Mode</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold"
              >
                <option value="Wholesale Credit (Net 30)">Wholesale B2B Credit (Net 30 Days)</option>
                <option value="NEFT / RTGS Bulk Transfer">NEFT / RTGS Bank Transfer (Paid)</option>
                <option value="Cash on Delivery">Cash on Delivery (COD)</option>
                <option value="Online Payment Link">Online Payment (Razorpay Link)</option>
                <option value="Agent UPI QR">Agent UPI QR</option>
              </select>
            </div>
          </div>

          {/* Cost Summary Box */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">
                Produce Subtotal ({quantity} {selectedProduct?.unit} × ₹{effectiveUnitRate}
                {tierPricing.isWholesaleApplied && applyWholesaleSlab && orderCategory === 'Wholesale B2B' ? ` • ${tierPricing.slabBadge}` : ''}):
              </span>
              <span className="font-semibold text-slate-800">₹{subtotal.toLocaleString()}</span>
            </div>
            {orderCategory === 'Wholesale B2B' && applyWholesaleSlab && tierPricing.wholesaleSavings > 0 && (
              <div className="flex justify-between text-indigo-800 font-semibold">
                <span>Wholesale Trade Discount Applied:</span>
                <span>-₹{tierPricing.wholesaleSavings.toLocaleString()} vs standard price</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-500">Delivery Fee ({deliveryMode}):</span>
              <span className="font-semibold text-slate-800">₹{effectiveDelivery.toLocaleString()}</span>
            </div>
            <div className="flex justify-between bg-white px-2.5 py-1.5 rounded-lg border border-slate-200">
              <span className="text-slate-600 font-medium">
                Applicable GST ({gstSummary.gstRate}% {gstSummary.gstRate > 0 ? `• CGST ₹${gstSummary.cgst} + SGST ₹${gstSummary.sgst}` : 'Agri Produce Exempt'}):
              </span>
              <span className="font-bold text-slate-900 font-mono">₹{gstSummary.gstAmount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
              <span>Grand Total (Items + Delivery + GST):</span>
              <span className="text-emerald-900 font-mono">₹{grandTotal.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end space-x-3">
          <button
            type="button"
            onClick={() => navigate('/agent/orders')}
            className="px-5 py-2.5 border border-slate-200 text-slate-600 text-xs font-semibold rounded-xl hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center space-x-2"
          >
            <Save size={16} />
            <span>Create Order & Lock Stock (F09/F11)</span>
          </button>
        </div>
      </form>
    </div>
  );
};

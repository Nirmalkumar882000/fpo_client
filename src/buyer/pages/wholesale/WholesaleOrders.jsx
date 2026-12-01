import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  Plus,
  Trash2,
  FileSpreadsheet,
  ShoppingCart,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  Layers
} from 'lucide-react';
import { useBuyer } from '../../context/BuyerContext';
import { useCart } from '../../context/CartContext';
import { getWholesaleTierPricing, computeClientCreditSummary, WHOLESALE_SLABS } from '../../../shared/utils/wholesaleEngine';
import { calculateOrderGstSummary } from '../../../shared/utils/gstCalculator';
import { resolveProduceImage } from '../../../shared/utils/produceImageResolver';

export const WholesaleOrders = () => {
  const navigate = useNavigate();
  const {
    products = [],
    activeClient,
    clients = [],
    switchClient,
    orders = [],
    wholesaleRfqs = [],
    submitWholesaleRfq,
    acceptWholesaleRfqToOrder,
    createOrder
  } = useBuyer();
  const { showToast } = useCart();

  const inStockProducts = products.filter(p => (Number(p.availableQuantity) || 0) > 0 && p.status === 'Published');
  const [lineItems, setLineItems] = useState([]);
  const [poNumber, setPoNumber] = useState(`PO-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`);
  const [deliveryMode, setDeliveryMode] = useState('FPO Delivery');
  const [neededByDate, setNeededByDate] = useState('');
  const [paymentMode, setPaymentMode] = useState('Wholesale Credit (Net 30)');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (inStockProducts.length > 0 && lineItems.length === 0) {
      const first = inStockProducts[0];
      setLineItems([
        {
          productId: first.id,
          quantity: Math.min(Number(first.availableQuantity) || 25, 25),
          targetUnitPrice: ''
        }
      ]);
    }
  }, [inStockProducts.length]);

  const creditSummary = computeClientCreditSummary(activeClient, orders);

  const enrichedLines = lineItems.map(line => {
    const prod = inStockProducts.find(p => p.id === line.productId) || inStockProducts[0];
    if (!prod) return null;
    const avail = Math.max(0, Number(prod.availableQuantity) || 0);
    const qty = Math.max(1, Math.min(avail || 1, Number(line.quantity) || 1));
    const pricing = getWholesaleTierPricing(prod, qty, activeClient, true);
    const customTarget = line.targetUnitPrice ? Number(line.targetUnitPrice) : null;
    return {
      ...line,
      product: prod,
      availableQty: avail,
      quantity: qty,
      pricing,
      effectiveRate: pricing.effectiveUnitPrice,
      lineTotal: pricing.effectiveUnitPrice * qty,
      customTarget
    };
  }).filter(Boolean);

  const baseSubtotal = enrichedLines.reduce((s, l) => s + l.pricing.lineBaseTotal, 0);
  const wholesaleRebate = enrichedLines.reduce((s, l) => s + l.pricing.wholesaleSavings, 0);
  const deliveryCharges = deliveryMode === 'Buyer Pickup from Supplier Site' ? 0 : (deliveryMode === 'Supplier Direct Delivery' ? 400 : 350);

  const gstSummary = calculateOrderGstSummary({
    items: enrichedLines.map(l => ({
      ...l.product,
      quantity: l.quantity,
      unitPrice: l.effectiveRate
    })),
    deliveryCharges,
    discountAmount: 0
  });

  const handleAddLine = () => {
    const unused = inStockProducts.find(p => !lineItems.some(l => l.productId === p.id)) || inStockProducts[0];
    if (!unused) return;
    setLineItems(prev => [
      ...prev,
      {
        productId: unused.id,
        quantity: Math.min(Number(unused.availableQuantity) || 25, 25),
        targetUnitPrice: ''
      }
    ]);
  };

  const handleUpdateLine = (idx, field, val) => {
    setLineItems(prev => prev.map((l, i) => (i === idx ? { ...l, [field]: val } : l)));
  };

  const handleRemoveLine = (idx) => {
    setLineItems(prev => prev.filter((_, i) => i !== idx));
  };

  const handleInstantWholesaleOrder = () => {
    setErrorMsg('');
    if (enrichedLines.length === 0) {
      setErrorMsg('Add at least one in-stock produce line item.');
      return;
    }

    if (paymentMode === 'Wholesale Credit (Net 30)' && gstSummary.grandTotal > creditSummary.availableCredit) {
      setErrorMsg(
        `Insufficient Net-30 Credit. Available: ₹${creditSummary.availableCredit.toLocaleString('en-IN')}, Order Total: ₹${gstSummary.grandTotal.toLocaleString('en-IN')}. Request a custom quote or switch to NEFT / Razorpay.`
      );
      return;
    }

    const created = createOrder({
      buyer: {
        clientId: activeClient?.id,
        name: `${activeClient?.name || 'Buyer'} (${activeClient?.businessName || 'Wholesale'})`,
        phone: activeClient?.phone || '+91 98432 55410',
        email: activeClient?.email || '',
        address: activeClient?.billingAddress || '',
        gstNumber: activeClient?.gstNumber || '',
        district: activeClient?.district || 'Coimbatore',
        pincode: activeClient?.pincode || '641012'
      },
      orderCategory: 'Wholesale B2B',
      poNumber,
      buyerGstNumber: activeClient?.gstNumber || '',
      wholesaleDiscountAmount: wholesaleRebate,
      scenario: enrichedLines[0]?.product?.scenario || 'Scenario A',
      items: enrichedLines.map(l => ({
        productId: l.product.id,
        productName: l.product.name,
        name: l.product.name,
        scenario: l.product.scenario || 'Scenario A',
        sellerName: l.product.sellerName || 'Velaan Bay FPO Central',
        supplierName: l.product.sellerName || 'Velaan Bay FPO Central',
        unitPrice: l.effectiveRate,
        price: l.effectiveRate,
        quantity: l.quantity,
        unit: l.product.unit || 'KG',
        subtotal: l.lineTotal,
        total: l.lineTotal,
        wholesaleSlabBadge: l.pricing.slabBadge,
        image: resolveProduceImage(l.product)
      })),
      itemsSubtotal: gstSummary.rawItemsSubtotal,
      deliveryMode,
      deliveryCharges,
      gstRate: gstSummary.gstRate,
      gstAmount: gstSummary.gstAmount,
      cgst: gstSummary.cgst,
      sgst: gstSummary.sgst,
      grandTotal: gstSummary.grandTotal,
      deliveryAddress: activeClient?.billingAddress || '',
      paymentMode,
      paymentStatus:
        paymentMode === 'Wholesale Credit (Net 30)'
          ? 'Credit Approved - Due Net 30'
          : paymentMode === 'NEFT / RTGS Bulk Transfer'
            ? 'Paid'
            : 'COD'
    });

    showToast(`Wholesale B2B Order ${created.id} booked cleanly!`, 'success');
    navigate(`/buyer/orders/${created.id}`);
  };

  const handleRequestCustomQuote = () => {
    setErrorMsg('');
    if (enrichedLines.length === 0) {
      setErrorMsg('Add at least one produce item to request a wholesale quote.');
      return;
    }

    const rfq = submitWholesaleRfq({
      poNumber,
      neededByDate,
      deliveryMode,
      deliveryCharges,
      deliveryAddress: activeClient?.billingAddress || '',
      district: activeClient?.district || 'Coimbatore',
      pincode: activeClient?.pincode || '641012',
      wholesaleDiscountAmount: wholesaleRebate,
      estimatedSubtotal: gstSummary.rawItemsSubtotal,
      gstRate: gstSummary.gstRate,
      gstAmount: gstSummary.gstAmount,
      cgst: gstSummary.cgst,
      sgst: gstSummary.sgst,
      estimatedGrandTotal: gstSummary.grandTotal,
      notes,
      items: enrichedLines.map(l => ({
        productId: l.product.id,
        productName: l.product.name,
        scenario: l.product.scenario || 'Scenario A',
        sellerName: l.product.sellerName || 'Velaan Bay FPO Central',
        supplierId: l.product.supplierId || '',
        unit: l.product.unit || 'KG',
        quantity: l.quantity,
        baseUnitPrice: l.pricing.basePrice,
        unitPrice: l.customTarget || l.effectiveRate,
        targetUnitPrice: l.customTarget || null,
        slabBadge: l.pricing.slabBadge
      }))
    });

    showToast(`Wholesale Quote RFQ ${rfq.id} sent to Agent B2B Desk!`, 'success');
    setNotes('');
  };

  const myRfqs = wholesaleRfqs.filter(r => !activeClient?.id || r.clientId === activeClient.id);
  const myWholesaleOrders = orders.filter(
    o =>
      (o.orderCategory === 'Wholesale B2B' || (o.orderType || '').toLowerCase().includes('wholesale') || Boolean(o.poNumber)) &&
      (!activeClient?.id || !o.buyer?.clientId || o.buyer.clientId === activeClient.id)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-16 space-y-8">
      {/* Header & Active Enterprise Account Card */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-lg space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2.5 py-0.5 rounded-full">
              <Building2 size={12} />
              <span>B2B Wholesale Bulk Procurement Portal</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Wholesale Bulk Orders & Custom Rate RFQs
            </h1>
            <p className="text-xs text-slate-300 max-w-2xl">
              Place volume wholesale orders with automatic tier slabs, Net-30 FPO credit, GSTIN B2B invoicing, or submit a custom quote (RFQ) directly to our FPO trade desk.
            </p>
          </div>

          <div className="bg-white/10 border border-white/15 rounded-2xl p-3 space-y-1.5 text-xs shrink-0">
            <span className="text-[10px] uppercase text-emerald-300 font-bold block">Active B2B Buyer Account</span>
            <select
              value={activeClient?.id}
              onChange={(e) => switchClient(e.target.value)}
              className="bg-emerald-950 text-white font-bold text-xs px-3 py-1.5 rounded-xl border border-emerald-600 focus:outline-none w-full"
            >
              {clients.map(c => (
                <option key={c.id} value={c.id}>
                  {c.businessName || c.name} ({c.district})
                </option>
              ))}
            </select>
            <div className="flex items-center justify-between gap-4 pt-1 text-[11px] font-mono">
              <span>GSTIN: {activeClient?.gstNumber || 'N/A'}</span>
              <span className="text-emerald-300 font-bold">
                Avail. Credit: ₹{creditSummary.availableCredit.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>

        {/* Wholesale Volume Tier Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-white/10 text-xs">
          {WHOLESALE_SLABS.slice().reverse().map(slab => (
            <div key={slab.minQty} className="bg-white/5 border border-white/10 rounded-xl p-2.5 flex items-center justify-between">
              <span className="text-slate-200 font-semibold">{slab.label}</span>
              <span className="px-2 py-0.5 bg-amber-400 text-slate-950 font-extrabold rounded-md text-[11px]">
                {slab.badge}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Main Bulk Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left: Multi-line Wholesale Produce Selector */}
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
              <Layers size={16} className="text-emerald-700" />
              <span>1. Build Wholesale Manifest (Multi-SKU Bulk Lot)</span>
            </h2>
            <button
              type="button"
              onClick={handleAddLine}
              className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold rounded-xl flex items-center space-x-1"
            >
              <Plus size={14} />
              <span>Add Produce Row</span>
            </button>
          </div>

          <div className="space-y-3">
            {enrichedLines.map((line, idx) => (
              <div key={idx} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl grid grid-cols-1 sm:grid-cols-12 gap-3 items-end text-xs">
                <div className="sm:col-span-5">
                  <label className="block font-semibold text-slate-600 mb-1">Produce Item</label>
                  <select
                    value={line.product.id}
                    onChange={(e) => handleUpdateLine(idx, 'productId', e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800"
                  >
                    {inStockProducts.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} (₹{p.salesPrice}/{p.unit} • Avail: {p.availableQuantity})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-600 mb-1">
                    Qty ({line.product.unit})
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={line.availableQty}
                    value={line.quantity}
                    onChange={(e) => handleUpdateLine(idx, 'quantity', e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold font-mono"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-600 mb-1">
                    Target Rate (RFQ)
                  </label>
                  <input
                    type="number"
                    placeholder={`₹${line.effectiveRate}`}
                    value={line.targetUnitPrice}
                    onChange={(e) => handleUpdateLine(idx, 'targetUnitPrice', e.target.value)}
                    className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl font-mono text-xs"
                  />
                </div>

                <div className="sm:col-span-2 text-right">
                  <span className="text-[10px] text-slate-500 block">
                    ₹{line.effectiveRate}/{line.product.unit}
                    {line.pricing.slabBadge && (
                      <span className="ml-1 text-emerald-700 font-bold">({line.pricing.discountPercent}% off)</span>
                    )}
                  </span>
                  <span className="text-sm font-extrabold text-slate-900 font-mono">
                    ₹{line.lineTotal.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="sm:col-span-1 text-right">
                  <button
                    type="button"
                    disabled={enrichedLines.length <= 1}
                    onClick={() => handleRemoveLine(idx)}
                    className="p-2 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                    title="Remove row"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Client PO Reference #</label>
              <input
                type="text"
                value={poNumber}
                onChange={(e) => setPoNumber(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Delivery Logistics</label>
              <select
                value={deliveryMode}
                onChange={(e) => setDeliveryMode(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
              >
                <option value="FPO Delivery">FPO Central Logistics (+₹350)</option>
                <option value="Buyer Pickup from Supplier Site">Buyer Self-Pickup (₹0 D10)</option>
                <option value="Supplier Direct Delivery">Supplier Direct (+₹400)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Required Delivery Date</label>
              <input
                type="date"
                value={neededByDate}
                onChange={(e) => setNeededByDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="text-xs">
            <label className="block font-semibold text-slate-700 mb-1">Wholesale Dispatch / Grading Notes (for Agent)</label>
            <textarea
              rows="2"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Palletized 50KG Grade-A export sacks, B2B e-Way bill & GI certificate required..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
        </div>

        {/* Right: Wholesale Settlement Summary */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-3">
            2. Wholesale Financial Summary
          </h2>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Catalogue Value ({enrichedLines.reduce((s, l) => s + l.quantity, 0)} units):</span>
              <span className="font-mono font-semibold">₹{baseSubtotal.toLocaleString('en-IN')}</span>
            </div>
            {wholesaleRebate > 0 && (
              <div className="flex justify-between text-emerald-800 bg-emerald-50 p-2 rounded-xl font-bold">
                <span>Wholesale Volume Rebate:</span>
                <span className="font-mono">-₹{wholesaleRebate.toLocaleString('en-IN')}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Delivery Fee:</span>
              <span className="font-mono font-semibold">₹{deliveryCharges.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>GST ({gstSummary.gstRate}%):</span>
              <span className="font-mono font-semibold">₹{gstSummary.gstAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-base font-black text-slate-900 pt-3 border-t border-slate-200">
              <span>Wholesale Total:</span>
              <span className="text-emerald-950 font-mono text-lg">
                ₹{gstSummary.grandTotal.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <div className="text-xs pt-1">
            <label className="block font-semibold text-slate-700 mb-1">Settlement Method (Instant Order)</label>
            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800"
            >
              <option value="Wholesale Credit (Net 30)">
                Wholesale B2B Credit (Net 30 • Avail ₹{creditSummary.availableCredit.toLocaleString('en-IN')})
              </option>
              <option value="NEFT / RTGS Bulk Transfer">NEFT / RTGS Corporate Bank Transfer</option>
              <option value="Cash on Delivery">Pay on Delivery (COD)</option>
            </select>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-[11px] text-rose-800 font-semibold flex items-start space-x-1.5">
              <AlertTriangle size={14} className="shrink-0 mt-0.5 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={handleInstantWholesaleOrder}
              className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-sm flex items-center justify-center space-x-2"
            >
              <ShoppingCart size={15} />
              <span>Place Instant Wholesale Order</span>
            </button>

            <button
              type="button"
              onClick={handleRequestCustomQuote}
              className="w-full py-2.5 bg-slate-900 hover:bg-black text-white font-bold text-xs rounded-xl flex items-center justify-center space-x-2"
            >
              <FileSpreadsheet size={15} />
              <span>Submit Custom Rate Quote (RFQ to Agent)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Tables: My Wholesale RFQs & Active Wholesale B2B Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* RFQs */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-900 text-sm">My Wholesale Rate Quotes (RFQs)</h3>
            <span className="text-[11px] font-bold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full">
              {myRfqs.length} Quotes
            </span>
          </div>

          {myRfqs.length === 0 ? (
            <p className="text-xs text-slate-500">
              No custom RFQs submitted yet. Use "Submit Custom Rate Quote" above when negotiating custom bulk pricing with the FPO Agent.
            </p>
          ) : (
            <div className="space-y-3">
              {myRfqs.map(rfq => (
                <div key={rfq.id} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono font-bold text-slate-900">{rfq.id}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        rfq.status === 'Converted to Order'
                          ? 'bg-emerald-100 text-emerald-800'
                          : rfq.status === 'Quote Approved'
                            ? 'bg-sky-100 text-sky-900'
                            : 'bg-amber-100 text-amber-800'
                      }`}>
                        {rfq.status}
                      </span>
                    </div>
                    <span className="font-bold font-mono text-emerald-950">
                      ₹{Number(rfq.quotedGrandTotal || rfq.estimatedGrandTotal || 0).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-600">
                    {(rfq.items || []).map(i => `${i.quantity} ${i.unit} × ${i.productName}`).join(' • ')}
                  </p>
                  {rfq.agentRemarks && (
                    <p className="text-[11px] text-sky-900 bg-sky-50 px-2.5 py-1.5 rounded-lg border border-sky-200">
                      <strong>Agent Quote Note:</strong> {rfq.agentRemarks}
                    </p>
                  )}

                  {rfq.status === 'Quote Approved' && (
                    <button
                      type="button"
                      onClick={() => {
                        const ord = acceptWholesaleRfqToOrder(rfq.id, paymentMode);
                        if (ord) {
                          showToast(`Approved quote ${rfq.id} converted to Order ${ord.id}!`, 'success');
                          navigate(`/buyer/orders/${ord.id}`);
                        }
                      }}
                      className="w-full py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5"
                    >
                      <CheckCircle2 size={14} />
                      <span>Accept Quote & Confirm Wholesale Order</span>
                    </button>
                  )}

                  {rfq.convertedOrderId && (
                    <Link
                      to={`/buyer/orders/${rfq.convertedOrderId}`}
                      className="inline-flex items-center space-x-1 text-emerald-700 font-bold text-[11px] hover:underline"
                    >
                      <span>View Confirmed Order {rfq.convertedOrderId}</span>
                      <ArrowRight size={12} />
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Wholesale Orders History */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-900 text-sm">Active Wholesale B2B Orders</h3>
            <span className="text-[11px] font-bold bg-emerald-50 text-emerald-800 px-2.5 py-0.5 rounded-full">
              {myWholesaleOrders.length} Orders
            </span>
          </div>

          {myWholesaleOrders.length === 0 ? (
            <p className="text-xs text-slate-500">
              No wholesale B2B orders placed yet for this client account.
            </p>
          ) : (
            <div className="space-y-3">
              {myWholesaleOrders.map(ord => (
                <Link
                  key={ord.id}
                  to={`/buyer/orders/${ord.id}`}
                  className="block p-4 bg-slate-50 hover:bg-emerald-50/40 border border-slate-200 rounded-2xl text-xs space-y-1.5 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-slate-900">
                      {ord.id} {ord.poNumber && `• PO: ${ord.poNumber}`}
                    </span>
                    <span className="font-extrabold font-mono text-emerald-950">
                      ₹{Number(ord.grandTotal || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-600">{ord.paymentMode} ({ord.paymentStatus})</span>
                    <span className="px-2 py-0.5 bg-white border border-slate-200 rounded-full font-bold text-slate-800">
                      {ord.orderStatus}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import {
  Truck,
  MapPin,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  QrCode,
  Package
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useBuyerAuth } from '../../context/AuthContext';
import { useBuyer } from '../../context/BuyerContext';
import { calculateOrderGstSummary } from '../../../shared/utils/gstCalculator';
import {
  calculateIndiaPostCourier,
  normalizeCourierConfig,
  COURIER_SERVICES,
  formatGrams
} from '../../../shared/utils/indiaPostTariff';
import { unifiedStorageService } from '../../../shared/services/unifiedStorageService';
import { isWholesaleClient } from '../../../shared/utils/wholesaleEngine';

// Saved addresses (Profile → Saved Warehouses & Delivery Sites) use recipient/addressLine1;
// map them onto the checkout form fields.
const toDeliveryForm = (addr) => ({
  name: addr?.recipient || addr?.name || '',
  phone: addr?.phone || '',
  address: addr?.addressLine1 || addr?.address || '',
  district: addr?.district || addr?.city || '',
  pincode: addr?.pincode || '',
  digipin: addr?.digipin || ''
});

export const Checkout = () => {
  const navigate = useNavigate();
  const { cartItems, enrichedCartItems = [], isWholesaleAccount, wholesaleSavings = 0, subtotal, finalSubtotal, discountAmount = 0, appliedCoupon } = useCart();
  const { user } = useBuyerAuth();
  const { addresses, saveAddress, activeClient, fpo, products: liveProducts = [] } = useBuyer();

  // Detect dominant scenario
  const primaryScenario = cartItems[0]?.product?.scenario || 'Scenario A';

  // Default to the buyer's Primary Delivery Site saved in Profile
  const savedAddresses = addresses?.length ? addresses : (user?.addresses || []);
  const primaryAddress = savedAddresses.find(a => a.isDefault) || savedAddresses[0] || null;
  const [selectedAddressId, setSelectedAddressId] = useState(primaryAddress?.id || '');

  const [deliveryInfo, setDeliveryInfo] = useState(() => {
    const fromSaved = toDeliveryForm(primaryAddress);
    return {
      name: fromSaved.name || activeClient?.name || user?.name || '',
      phone: fromSaved.phone || activeClient?.phone || user?.phone || '',
      email: activeClient?.email || user?.email || '',
      address: fromSaved.address || activeClient?.billingAddress || '',
      district: fromSaved.district || activeClient?.district || activeClient?.city || '',
      pincode: fromSaved.pincode || activeClient?.pincode || '',
      digipin: fromSaved.digipin || ''
    };
  });

  const applySavedAddress = (addrId) => {
    setSelectedAddressId(addrId);
    const addr = savedAddresses.find(a => a.id === addrId);
    if (addr) {
      setDeliveryInfo(prev => ({ ...prev, ...toDeliveryForm(addr), phone: addr.phone || prev.phone }));
    }
  };

  // Editing a field by hand means the form no longer matches a saved address
  const editDelivery = (patch) => {
    setSelectedAddressId('');
    setDeliveryInfo(prev => ({ ...prev, ...patch }));
  };

  const isWholesaleOrder = false;
  const [orderCategory, setOrderCategory] = useState('Retail / Direct');
  const [poNumber, setPoNumber] = useState('');
  const [buyerGstNumber, setBuyerGstNumber] = useState(activeClient?.gstNumber || user?.gstNumber || '');

  // Delivery Option: Show ONLY Courier Delivery or Self Pickup
  const [deliveryOption, setDeliveryOption] = useState('Courier Delivery');

  // Decision D10: India Post contractual tariff (weight slab × zone) vs Self Pickup (₹0)
  const platformSettings = unifiedStorageService.get('vb_platform_settings') || {};
  const courierCfg = normalizeCourierConfig(platformSettings.d10_courierPricing || {});
  const enabledServices = Object.values(COURIER_SERVICES).filter(s => courierCfg.enabledServices[s.key]);
  const [courierService, setCourierService] = useState(courierCfg.defaultService);

  // Shipping weight comes from the live catalogue (cart snapshots may predate the weight field)
  const shipmentItems = cartItems.map(item => {
    const live = liveProducts.find(p => p.id === item.product.id);
    return {
      product: { ...item.product, shippingWeightKg: live?.shippingWeightKg ?? item.product.shippingWeightKg },
      quantity: item.quantity
    };
  });
  const quoteFor = (service) => calculateIndiaPostCourier({
    config: courierCfg,
    service,
    destPincode: deliveryInfo.pincode,
    destAddress: deliveryInfo.address,
    items: shipmentItems
  });
  const serviceQuotes = Object.fromEntries(enabledServices.map(s => [s.key, quoteFor(s.key)]));
  const courierCalc = serviceQuotes[courierService] || quoteFor(courierService);
  const deliveryCharge = deliveryOption === 'Buyer Pickup from Supplier Site' ? 0 : courierCalc.charge;
  const netSubtotal = finalSubtotal !== undefined ? finalSubtotal : subtotal;

  // Flow F08 Step 5: Order total = items (with wholesale slab pricing if applicable) + delivery charge + GST
  const gstSummary = calculateOrderGstSummary({
    items: cartItems.map(item => {
      const enriched = enrichedCartItems.find(e => e.product?.id === item.product.id)?.pricing;
      const effectivePrice = enriched?.effectiveUnitPrice ?? Number(item.product.salesPrice || item.product.price || 100);
      return {
        ...item.product,
        quantity: item.quantity,
        unitPrice: effectivePrice
      };
    }),
    deliveryCharges: deliveryCharge,
    discountAmount
  });
  const grandTotal = gstSummary.grandTotal;

  if (cartItems.length === 0) {
    return <Navigate to="/buyer/cart" replace />;
  }

  const handleProceedToPayment = (e) => {
    e.preventDefault();

    // Store draft checkout state in sessionStorage for Payment step
    const checkoutDraft = {
      buyer: {
        ...deliveryInfo,
        clientId: activeClient?.id || user?.id,
        gstNumber: buyerGstNumber
      },
      orderCategory,
      poNumber: orderCategory === 'Wholesale B2B' ? poNumber : '',
      buyerGstNumber,
      wholesaleDiscountAmount: wholesaleSavings,
      items: cartItems.map(item => {
        const enriched = enrichedCartItems.find(e => e.product?.id === item.product.id)?.pricing;
        const itemPrice = enriched?.effectiveUnitPrice ?? Number(item.product.salesPrice || item.product.price || 100);
        const itemQty = Number(item.quantity) || 1;
        const itemSubtotal = itemPrice * itemQty;
        return {
          productId: item.product.id,
          productName: item.product.name,
          name: item.product.name,
          category: item.product.category,
          scenario: item.product.scenario || primaryScenario,
          sellerName: item.product.sellerName || 'Velaan Bay Farmers Collective',
          supplierName: item.product.sellerName || item.product.supplierName || 'Velaan Bay Farmers Collective',
          supplierId: item.product.supplierId || '',
          pickupAddress: item.product.pickupAddress || '',
          unitPrice: itemPrice,
          price: itemPrice,
          quantity: itemQty,
          unit: item.product.unit || 'KG',
          subtotal: itemSubtotal,
          total: itemSubtotal,
          wholesaleSlabBadge: enriched?.slabBadge || null,
          image: item.product.images?.[0] || ''
        };
      }),
      scenario: primaryScenario,
      itemsSubtotal: subtotal,
      discountAmount: discountAmount,
      couponCode: appliedCoupon?.code || null,
      finalSubtotal: netSubtotal,
      deliveryMode: deliveryOption,
      deliveryCharges: deliveryCharge,
      courierDetails: deliveryOption === 'Courier Delivery'
        ? {
            service: courierCalc.service,
            serviceLabel: courierCalc.serviceLabel,
            zoneKey: courierCalc.zoneKey,
            zoneLabel: courierCalc.zoneLabel,
            zoneReason: courierCalc.zoneReason,
            originPincode: courierCalc.originPincode,
            destPincode: courierCalc.destPincode,
            originState: courierCalc.originState,
            destState: courierCalc.destState,
            netWeightGrams: courierCalc.weight.netGrams,
            packagingGrams: courierCalc.weight.packagingGrams,
            chargeableWeightGrams: courierCalc.weight.totalGrams,
            slabLabel: courierCalc.slabLabel,
            baseRate: courierCalc.baseRate,
            additionalKg: courierCalc.additionalKg,
            additionalRate: courierCalc.additionalRate,
            tariffAmount: courierCalc.tariffAmount,
            gstPercent: courierCalc.gstPercent,
            gstAmount: courierCalc.gstAmount,
            totalCharge: courierCalc.charge
          }
        : null,
      gstRate: gstSummary.gstRate,
      gstAmount: gstSummary.gstAmount,
      cgst: gstSummary.cgst,
      sgst: gstSummary.sgst,
      grandTotal
    };

    sessionStorage.setItem('velaan_checkout_draft', JSON.stringify(checkoutDraft));
    navigate('/buyer/payment');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Delivery & Checkout</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Select delivery method and confirm recipient address for farm dispatch
        </p>
      </div>

      <form onSubmit={handleProceedToPayment} className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left: Address & Delivery Mode */}
        <div className="lg:col-span-2 space-y-6">
          {/* Recipient Details Card */}
          <div className="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
              <MapPin size={16} className="text-emerald-700" />
              <span>Step 1: Recipient & Delivery Address</span>
            </h2>

            {savedAddresses.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Deliver to a saved address</span>
                  <button
                    type="button"
                    onClick={() => navigate('/buyer/profile')}
                    className="px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-[11px] font-bold transition"
                  >
                    + Add New Address
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {savedAddresses.map(addr => {
                    const f = toDeliveryForm(addr);
                    const selected = selectedAddressId === addr.id;
                    return (
                      <label
                        key={addr.id}
                        className={`p-3 rounded-2xl border-2 cursor-pointer text-xs transition ${
                          selected ? 'border-emerald-600 bg-emerald-50/50' : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 font-bold text-slate-900">
                            <input
                              type="radio"
                              name="savedAddress"
                              checked={selected}
                              onChange={() => applySavedAddress(addr.id)}
                              className="text-emerald-600 focus:ring-emerald-500"
                            />
                            {f.name || 'Delivery Site'}
                          </span>
                          {addr.isDefault && (
                            <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">Primary</span>
                          )}
                        </div>
                        <p className="text-slate-600 mt-1 pl-5">{f.address}{f.pincode && !f.address.includes(f.pincode) ? ` - ${f.pincode}` : ''}</p>
                        {f.phone && <p className="text-slate-500 font-mono text-[11px] pl-5">{f.phone}</p>}
                        {f.digipin && (
                          <span className="inline-block ml-5 mt-1 px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded font-mono text-[10px] font-bold">
                            DIGIPIN: {f.digipin}
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
                {!selectedAddressId && (
                  <p className="text-[11px] text-amber-700">Using the address typed below for this order.</p>
                )}
              </div>
            ) : (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between gap-3">
                <p className="text-xs text-slate-600">
                  No saved delivery address yet. Add an address with DIGIPIN in your profile.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/buyer/profile')}
                  className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shrink-0 transition"
                >
                  + Add New Address
                </button>
              </div>
            )}

            {/* Manual address inputs hidden — managed via Saved Addresses & Profile */}
            {/* <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Customer / Contact Name</label>
                <input
                  type="text"
                  required
                  value={deliveryInfo.name}
                  onChange={(e) => editDelivery({ name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mobile Phone Number</label>
                <input
                  type="text"
                  required
                  value={deliveryInfo.phone}
                  onChange={(e) => editDelivery({ phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Street Address</label>
                <input
                  type="text"
                  required
                  value={deliveryInfo.address}
                  onChange={(e) => editDelivery({ address: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">District</label>
                <input
                  type="text"
                  required
                  value={deliveryInfo.district}
                  onChange={(e) => editDelivery({ district: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pincode</label>
                <input
                  type="text"
                  required
                  value={deliveryInfo.pincode}
                  onChange={(e) => editDelivery({ pincode: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Delivery DIGIPIN (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. 39J-49L-L8T4"
                  value={deliveryInfo.digipin || ''}
                  onChange={(e) => editDelivery({ digipin: e.target.value.toUpperCase() })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Order Type / Trade Channel</label>
                <select
                  value={orderCategory}
                  onChange={(e) => setOrderCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  <option value="Retail / Direct">Standard Direct Order</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">GSTIN (Optional)</label>
                <input
                  type="text"
                  placeholder="GSTIN"
                  value={buyerGstNumber}
                  onChange={(e) => setBuyerGstNumber(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>
            </div> */}
          </div>

          {/* Delivery Option Selection (Flow F08 & Decision D10) */}
          <div className="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
              <Truck size={16} className="text-emerald-700" />
              <span>Step 2: Choose Delivery Mode (Decision D10)</span>
            </h2>

            <div className="space-y-3">
              {/* Option 1: Courier Delivery */}
              <label
                className={`p-4 rounded-2xl border-2 cursor-pointer transition flex items-start justify-between gap-3 ${
                  deliveryOption === 'Courier Delivery'
                    ? 'border-emerald-600 bg-emerald-50/50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start space-x-3">
                  <input
                    type="radio"
                    name="delivery"
                    value="Courier Delivery"
                    checked={deliveryOption === 'Courier Delivery'}
                    onChange={() => setDeliveryOption('Courier Delivery')}
                    className="mt-1 text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <span className="font-bold text-slate-900 text-xs block">
                      Courier Delivery
                    </span>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      FPO coordinates with the seller / dispatch partner to send your produce via courier to your address.
                    </p>
                    {deliveryOption === 'Courier Delivery' && (
                      <div className="mt-3 space-y-2">
                        {enabledServices.length > 1 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {enabledServices.map(s => {
                              const q = serviceQuotes[s.key];
                              const active = courierService === s.key;
                              return (
                                <button
                                  key={s.key}
                                  type="button"
                                  onClick={(e) => { e.preventDefault(); setCourierService(s.key); }}
                                  className={`text-left p-2.5 rounded-xl border-2 transition ${active ? 'border-emerald-600 bg-white' : 'border-slate-200 bg-white/60 hover:border-slate-300'}`}
                                >
                                  <span className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-bold text-slate-900">{s.label}</span>
                                    <span className="text-xs font-extrabold text-slate-900">₹{q.charge}</span>
                                  </span>
                                  <span className="block text-[10px] text-slate-500">{s.tagline} · approx. {s.eta}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <div className="bg-white border border-slate-200 rounded-xl p-2.5 text-[11px] text-slate-600 space-y-1">
                          <p className="font-bold text-slate-800 flex items-center gap-1.5">
                            <Package size={12} className="text-emerald-700" />
                            {courierCalc.serviceLabel} — India Post contractual tariff
                          </p>
                          <div className="flex justify-between gap-2">
                            <span>Route</span>
                            <span className="font-semibold text-slate-800 text-right">
                              PIN {courierCalc.originPincode || '—'}{courierCalc.originState ? ` (${courierCalc.originState})` : ''} → PIN {courierCalc.destPincode || '—'}{courierCalc.destState ? ` (${courierCalc.destState})` : ''}
                            </span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span>Zone</span>
                            <span className="font-semibold text-slate-800 text-right">{courierCalc.zoneLabel} <span className="font-normal text-slate-500">· {courierCalc.zoneReason}</span></span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span>Parcel weight</span>
                            <span className="font-semibold text-slate-800 text-right">
                              {formatGrams(courierCalc.weight.totalGrams)}
                              {courierCalc.weight.packagingGrams > 0 && <span className="font-normal text-slate-500"> (incl. {courierCalc.weight.packagingGrams} g packing)</span>}
                              {' '}→ {courierCalc.slabLabel}
                            </span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span>Tariff</span>
                            <span className="font-mono font-semibold text-slate-800">
                              ₹{courierCalc.baseRate}
                              {courierCalc.additionalKg > 0 && ` + ${courierCalc.additionalKg} kg × ₹${courierCalc.additionalRate}`}
                              {' '}= ₹{courierCalc.tariffAmount}
                            </span>
                          </div>
                          {courierCalc.gstAmount > 0 && (
                            <div className="flex justify-between gap-2">
                              <span>GST on courier ({courierCalc.gstPercent}%)</span>
                              <span className="font-mono font-semibold text-slate-800">₹{courierCalc.gstAmount}</span>
                            </div>
                          )}
                          <div className="flex justify-between gap-2 pt-1 border-t border-slate-100 text-slate-900 font-bold">
                            <span>Courier charge</span>
                            <span className="font-mono">₹{courierCalc.charge}</span>
                          </div>
                          {courierCalc.weight.lines.length > 1 && (
                            <details className="pt-1">
                              <summary className="cursor-pointer text-emerald-700 font-semibold">Weight by item</summary>
                              <ul className="mt-1 space-y-0.5">
                                {courierCalc.weight.lines.map((l, i) => (
                                  <li key={i} className="flex justify-between gap-2">
                                    <span>{l.name} — {l.quantity} {l.unit} × {l.unitWeightKg} kg</span>
                                    <span className="font-mono">{formatGrams(l.grams)}</span>
                                  </li>
                                ))}
                              </ul>
                            </details>
                          )}
                          {!courierCalc.resolved && (
                            <p className="text-amber-700 font-semibold flex items-start gap-1">
                              <AlertCircle size={12} className="shrink-0 mt-0.5" />
                              <span>Add a 6-digit PIN to this delivery address for an exact zone rate. Other States rate applied for now.</span>
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                    {deliveryOption === 'Courier Delivery' && (
                      <p className="mt-2 text-[11px] text-emerald-900 bg-white border border-emerald-200 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5">
                        <QrCode size={13} className="shrink-0 mt-0.5" />
                        <span>
                          Payment: pay the grand total to the <strong>FPO Agent UPI QR / UPI ID</strong> on the next step, then upload the payment screenshot and UTR number. Your Tax Invoice is generated once the agent verifies the payment.
                        </span>
                      </p>
                    )}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-bold text-slate-900 text-xs block">+₹{courierCalc.charge}</span>
                  <span className="text-[10px] text-emerald-700 font-semibold block">
                    {courierCalc.zoneLabel} · {formatGrams(courierCalc.weight.totalGrams)}
                  </span>
                </div>
              </label>

              {/* Option 2: Self Pickup (DECISION D10: ZERO CHARGES) */}
              <label
                className={`p-4 rounded-2xl border-2 cursor-pointer transition flex items-start justify-between gap-3 ${
                  deliveryOption === 'Buyer Pickup from Supplier Site'
                    ? 'border-emerald-600 bg-emerald-50/50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start space-x-3">
                  <input
                    type="radio"
                    name="delivery"
                    value="Buyer Pickup from Supplier Site"
                    checked={deliveryOption === 'Buyer Pickup from Supplier Site'}
                    onChange={() => setDeliveryOption('Buyer Pickup from Supplier Site')}
                    className="mt-1 text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-slate-900 text-xs">
                        Self Pickup
                      </span>
                      <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.2 rounded-full">
                        FREE (Decision D10)
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Collect directly at ₹0 charge from: {cartItems[0]?.product?.pickupAddress || 'Farm / FPO Hub'}
                    </p>
                  </div>
                </div>
                <span className="font-bold text-emerald-800 text-xs shrink-0">₹0</span>
              </label>
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider pb-3 border-b border-slate-100">
            Order Review
          </h2>

          <div className="space-y-3 max-h-60 overflow-y-auto divide-y divide-slate-100">
            {cartItems.map(({ product, quantity }) => {
              const enriched = enrichedCartItems.find(e => e.product?.id === product.id)?.pricing;
              const unitRate = enriched?.effectiveUnitPrice ?? Number(product.salesPrice || product.price || 100);
              return (
                <div key={product.id} className="pt-2 text-xs flex justify-between">
                  <div>
                    <p className="font-bold text-slate-900">{product.name}</p>
                    <p className="text-[10px] text-slate-400">
                      {quantity} {product.unit} × ₹{unitRate}
                      {enriched?.isWholesaleApplied && (
                        <span className="ml-1 text-indigo-700 font-bold">({enriched.slabBadge})</span>
                      )}
                    </p>
                  </div>
                  <span className="font-bold text-slate-800">
                    ₹{(unitRate * quantity).toLocaleString()}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Items Subtotal ({orderCategory}):</span>
              <span className="font-semibold text-slate-800">₹{subtotal.toLocaleString()}</span>
            </div>

            {wholesaleSavings > 0 && (
              <div className="flex justify-between text-indigo-800 font-semibold bg-indigo-50 p-1.5 rounded-lg">
                <span>Wholesale Volume Savings Included:</span>
                <span className="font-mono">-₹{wholesaleSavings.toLocaleString()}</span>
              </div>
            )}

            {discountAmount > 0 && (
              <div className="flex justify-between text-rose-600 font-semibold bg-rose-50 p-1.5 rounded-lg">
                <span>Coupon Discount ({appliedCoupon?.code}):</span>
                <span className="font-mono">-₹{discountAmount.toLocaleString()}</span>
              </div>
            )}

            <div className="flex justify-between text-slate-600">
              <span>
                {deliveryOption === 'Courier Delivery'
                  ? `Courier (${courierCalc.serviceLabel} · ${courierCalc.zoneLabel} · ${formatGrams(courierCalc.weight.totalGrams)}${courierCalc.gstAmount > 0 ? ' · incl. GST' : ''}):`
                  : `Delivery Fee (${deliveryOption}):`}
              </span>
              <span className="font-semibold text-slate-800">
                {deliveryCharge === 0 ? '₹0 (Free Pickup)' : `₹${deliveryCharge}`}
              </span>
            </div>

            <div className="flex justify-between text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100">
              <span>
                Applicable GST (F08 Step 5)
                {gstSummary.gstRate > 0 ? ` (${gstSummary.gstRate}% = CGST ₹${gstSummary.cgst} + SGST ₹${gstSummary.sgst})` : ' (0% Agri Exempt)'}:
              </span>
              <span className="font-semibold text-slate-800 font-mono">
                ₹{gstSummary.gstAmount.toLocaleString()}
              </span>
            </div>

            <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2 border-t border-slate-200">
              <span>Grand Total:</span>
              <span className="text-emerald-950 font-mono text-lg">₹{grandTotal.toLocaleString()}</span>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-800/20 transition flex items-center justify-center space-x-2"
          >
            <span>{deliveryOption === 'Courier Delivery' ? 'Proceed to UPI Payment' : 'Proceed to Payment Simulation'}</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </form>
    </div>
  );
};

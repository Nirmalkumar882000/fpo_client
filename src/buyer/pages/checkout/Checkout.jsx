import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Truck,
  MapPin,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useBuyerAuth } from '../../context/AuthContext';
import { useBuyer } from '../../context/BuyerContext';
import { calculateOrderGstSummary } from '../../../shared/utils/gstCalculator';
import { isWholesaleClient } from '../../../shared/utils/wholesaleEngine';

export const Checkout = () => {
  const navigate = useNavigate();
  const { cartItems, enrichedCartItems = [], isWholesaleAccount, wholesaleSavings = 0, subtotal, finalSubtotal, discountAmount = 0, appliedCoupon } = useCart();
  const { user } = useBuyerAuth();
  const { addresses, saveAddress, activeClient } = useBuyer();

  // If cart empty, redirect
  if (cartItems.length === 0) {
    navigate('/buyer/cart');
    return null;
  }

  // Detect dominant scenario
  const primaryScenario = cartItems[0]?.product?.scenario || 'Scenario A';

  const defaultAddr = user?.addresses?.[0] || {
    name: activeClient?.name || user?.name || 'Senthil Kumar',
    phone: activeClient?.phone || user?.phone || '+91 98433 12901',
    address: activeClient?.billingAddress || '42, South Veli Street, Madurai',
    district: activeClient?.district || 'Madurai',
    pincode: activeClient?.pincode || '625001'
  };

  const [deliveryInfo, setDeliveryInfo] = useState({
    name: activeClient?.businessName ? `${activeClient.name} (${activeClient.businessName})` : defaultAddr.name,
    phone: activeClient?.phone || defaultAddr.phone,
    email: activeClient?.email || user?.email || 'buyer@velaanbay.com',
    address: activeClient?.billingAddress || defaultAddr.address,
    district: activeClient?.district || defaultAddr.district || 'Madurai',
    pincode: activeClient?.pincode || defaultAddr.pincode || '625001'
  });

  const isWholesaleOrder = isWholesaleAccount || isWholesaleClient(activeClient) || wholesaleSavings > 0;
  const [orderCategory, setOrderCategory] = useState(isWholesaleOrder ? 'Wholesale B2B' : 'Retail / Direct');
  const [poNumber, setPoNumber] = useState(isWholesaleOrder ? `PO-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}` : '');
  const [buyerGstNumber, setBuyerGstNumber] = useState(activeClient?.gstNumber || user?.gstNumber || '');

  // Delivery Option (Flow F08 & Decision D10)
  const [deliveryOption, setDeliveryOption] = useState('FPO Delivery');

  // Decision D10: Buyer pickup from supplier site has ZERO delivery charges
  const deliveryCharge = deliveryOption === 'Buyer Pickup from Supplier Site' ? 0 : (deliveryOption === 'Supplier Direct Delivery' ? 400 : 350);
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
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
              <MapPin size={16} className="text-emerald-700" />
              <span>Step 1: Recipient & Delivery Address</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Customer / Contact Name</label>
                <input
                  type="text"
                  required
                  value={deliveryInfo.name}
                  onChange={(e) => setDeliveryInfo({ ...deliveryInfo, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mobile Phone Number</label>
                <input
                  type="text"
                  required
                  value={deliveryInfo.phone}
                  onChange={(e) => setDeliveryInfo({ ...deliveryInfo, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Street Address</label>
                <input
                  type="text"
                  required
                  value={deliveryInfo.address}
                  onChange={(e) => setDeliveryInfo({ ...deliveryInfo, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">District</label>
                <input
                  type="text"
                  required
                  value={deliveryInfo.district}
                  onChange={(e) => setDeliveryInfo({ ...deliveryInfo, district: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pincode</label>
                <input
                  type="text"
                  required
                  value={deliveryInfo.pincode}
                  onChange={(e) => setDeliveryInfo({ ...deliveryInfo, pincode: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Order Type / Trade Channel</label>
                <select
                  value={orderCategory}
                  onChange={(e) => setOrderCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-indigo-50/70 border border-indigo-200 rounded-xl text-xs font-bold text-indigo-950 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="Wholesale B2B">Wholesale B2B Order (GST Tax Invoice & Net-30 Credit Eligible)</option>
                  <option value="Retail / Direct">Standard Retail / Direct Order</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {orderCategory === 'Wholesale B2B' ? 'Buyer GSTIN & PO Reference' : 'GSTIN (Optional)'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="GSTIN"
                    value={buyerGstNumber}
                    onChange={(e) => setBuyerGstNumber(e.target.value.toUpperCase())}
                    className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                  />
                  <input
                    type="text"
                    placeholder="PO Number"
                    value={poNumber}
                    onChange={(e) => setPoNumber(e.target.value)}
                    className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Delivery Option Selection (Flow F08 & Decision D10) */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
              <Truck size={16} className="text-emerald-700" />
              <span>Step 2: Choose Delivery Mode (Decision D10)</span>
            </h2>

            <div className="space-y-3">
              {/* Option 1: FPO Delivery */}
              <label
                className={`p-4 rounded-2xl border-2 cursor-pointer transition flex items-start justify-between ${
                  deliveryOption === 'FPO Delivery'
                    ? 'border-emerald-600 bg-emerald-50/50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start space-x-3">
                  <input
                    type="radio"
                    name="delivery"
                    value="FPO Delivery"
                    checked={deliveryOption === 'FPO Delivery'}
                    onChange={() => setDeliveryOption('FPO Delivery')}
                    className="mt-1 text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <span className="font-bold text-slate-900 text-xs block">
                      FPO Central Logistics Delivery
                    </span>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      FPO vehicle collects produce and delivers directly to your doorstep.
                    </p>
                  </div>
                </div>
                <span className="font-bold text-slate-900 text-xs shrink-0">+₹350</span>
              </label>

              {/* Option 2: Buyer Pickup (DECISION D10: ZERO CHARGES) */}
              <label
                className={`p-4 rounded-2xl border-2 cursor-pointer transition flex items-start justify-between ${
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
                        Buyer Self-Pickup from Farm / Hub
                      </span>
                      <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.2 rounded-full">
                        FREE (Decision D10)
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Pickup location: {cartItems[0]?.product?.pickupAddress || 'Supplier Site'}
                    </p>
                  </div>
                </div>
                <span className="font-bold text-emerald-800 text-xs shrink-0">₹0</span>
              </label>

              {/* Option 3: Supplier Delivery */}
              <label
                className={`p-4 rounded-2xl border-2 cursor-pointer transition flex items-start justify-between ${
                  deliveryOption === 'Supplier Direct Delivery'
                    ? 'border-emerald-600 bg-emerald-50/50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start space-x-3">
                  <input
                    type="radio"
                    name="delivery"
                    value="Supplier Direct Delivery"
                    checked={deliveryOption === 'Supplier Direct Delivery'}
                    onChange={() => setDeliveryOption('Supplier Direct Delivery')}
                    className="mt-1 text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <span className="font-bold text-slate-900 text-xs block">
                      Supplier Direct Farm Delivery
                    </span>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Direct transport by registered grower.
                    </p>
                  </div>
                </div>
                <span className="font-bold text-slate-900 text-xs shrink-0">+₹400</span>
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
              <span>Delivery Fee ({deliveryOption}):</span>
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
            <span>Proceed to Payment Simulation</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </form>
    </div>
  );
};

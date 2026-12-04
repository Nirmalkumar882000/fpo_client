import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  Trash2,
  ArrowRight,
  Minus,
  Plus,
  ArrowLeft,
  ShieldCheck,
  Truck,
  Tag,
  Sparkles,
  Check,
  Flame,
  X
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useBuyer } from '../../context/BuyerContext';
import { resolveProduceImage } from '../../../shared/utils/produceImageResolver';

export const Cart = () => {
  const navigate = useNavigate();
  const { activeClient } = useBuyer();
  const { products = [] } = useBuyer();
  const {
    cartItems,
    enrichedCartItems = [],
    isWholesaleAccount,
    baseSubtotal,
    wholesaleSavings = 0,
    updateQuantity,
    removeFromCart,
    clearCart,
    subtotal,
    finalSubtotal,
    appliedCoupon,
    discountAmount,
    applyCoupon,
    removeCoupon,
    availableCoupons,
    totalItemCount,
    showToast
  } = useCart();

  const [couponInput, setCouponInput] = useState('');

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const success = applyCoupon(couponInput);
    if (success) {
      setCouponInput('');
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-700 mx-auto flex items-center justify-center">
          <ShoppingCart size={28} />
        </div>
        <h1 className="text-xl font-bold text-slate-800">Your Agricultural Produce Cart is Empty</h1>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          Explore our certified palmyra palm jaggery, fresh tender coconuts, and traditional heritage millets.
        </p>
        <Link
          to="/buyer/shop"
          className="inline-flex items-center space-x-2 px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition mt-2"
        >
          <span>Start Shopping Produce</span>
          <ArrowRight size={15} />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Your Produce Shopping Cart</h1>
          <p className="text-xs text-slate-500 mt-0.5">{totalItemCount} items selected for checkout</p>
        </div>
        <button
          onClick={clearCart}
          className="text-xs font-semibold text-rose-600 hover:text-rose-800 hover:underline"
        >
          Clear Cart
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Column: Cart Produce Items List */}
        <div className="lg:col-span-2 space-y-4">
          {cartItems.map(({ product, quantity }) => {
            const liveProd = products.find(p => p.id === product.id) || product;
            const liveAvailableQty =
              liveProd.availableQuantity !== null && liveProd.availableQuantity !== undefined && !isNaN(liveProd.availableQuantity)
                ? Math.max(0, Number(liveProd.availableQuantity))
                : 0;
            const atMaxStock = quantity >= liveAvailableQty;
            const displayImage = resolveProduceImage(product);
            const enriched = enrichedCartItems.find(e => e.product?.id === product.id)?.pricing;
            const baseUnitPrice = Number(liveProd.price ?? liveProd.salesPrice ?? product.price ?? product.salesPrice ?? 100);
            const unitPrice = enriched?.effectiveUnitPrice ?? baseUnitPrice;
            const lineTotal = unitPrice * quantity;

            return (
              <div
                key={product.id}
                className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                {/* Produce Thumbnail & Details */}
                <div className="flex items-start sm:items-center space-x-3 sm:space-x-4 w-full sm:w-auto min-w-0">
                  <img
                    src={displayImage}
                    alt={product.name}
                    onError={(e) => {
                      e.currentTarget.src = resolveProduceImage(product.name, product.category);
                    }}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                      {product.category}
                    </span>
                    <h3 className="font-bold text-slate-900 text-sm leading-snug">
                      {product.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs text-slate-500 font-mono">
                        ₹{unitPrice.toLocaleString()}/{product.unit || 'KG'}
                        {enriched?.isWholesaleApplied && (
                          <span className="ml-1.5 line-through text-slate-400">₹{baseUnitPrice}</span>
                        )}
                      </p>
                      {enriched?.isWholesaleApplied && (
                        <span className="px-2 py-0.5 bg-indigo-50 text-indigo-800 border border-indigo-200 rounded-full text-[10px] font-bold">
                          {enriched.slabBadge}
                        </span>
                      )}
                      {isWholesaleAccount && enriched?.nextSlab && liveAvailableQty >= enriched.nextSlab.minQty && (
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, enriched.nextSlab.minQty)}
                          className="text-[10px] font-bold text-indigo-700 hover:text-indigo-900 underline"
                        >
                          Order {enriched.nextSlab.minQty}+ for {enriched.nextSlab.discountPercent}% off
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Seller: {product.scenario === 'Scenario A' ? (product.sellerName || 'Member Farmer') : 'Velaan Bay FPO Central'}
                    </p>
                  </div>
                </div>

                {/* Quantity Controls & Line Total */}
                <div className="flex flex-col items-end gap-1.5 w-full sm:w-auto">
                  <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-3 sm:gap-6">
                    <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50">
                      <button
                        type="button"
                        onClick={() => updateQuantity(product.id, quantity - 1)}
                        className="p-1.5 text-slate-500 hover:text-slate-800"
                      >
                        <Minus size={14} />
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={liveAvailableQty}
                        value={quantity}
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (raw === '') return;
                          const parsed = parseInt(raw, 10);
                          if (isNaN(parsed) || parsed < 1) {
                            updateQuantity(product.id, 1);
                            return;
                          }
                          if (parsed > liveAvailableQty) {
                            showToast(`System limit: Only ${liveAvailableQty} ${product.unit || 'KG'} available in stock!`, 'warning');
                            updateQuantity(product.id, liveAvailableQty);
                            return;
                          }
                          updateQuantity(product.id, parsed);
                        }}
                        aria-label="Quantity"
                        className="w-14 text-center text-xs font-bold text-slate-900 bg-transparent focus:outline-none focus:bg-white rounded py-1 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (atMaxStock) {
                            showToast(`Only ${liveAvailableQty} ${product.unit || 'KG'} available in stock!`, 'warning');
                            return;
                          }
                          updateQuantity(product.id, quantity + 1);
                        }}
                        aria-disabled={atMaxStock}
                        className={`p-1.5 transition ${
                          atMaxStock ? 'text-slate-300 cursor-not-allowed' : 'text-slate-500 hover:text-slate-800'
                        }`}
                        title={atMaxStock ? `Maximum available quantity reached (${liveAvailableQty})` : 'Increase quantity'}
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <div className="text-right">
                      <span className="font-bold text-slate-900 text-sm block font-mono">
                        ₹{lineTotal.toLocaleString()}
                      </span>
                      <span className="text-[10px] text-slate-400">{quantity} {product.unit || 'KG'}</span>
                    </div>

                    <button
                      onClick={() => removeFromCart(product.id)}
                      className="p-2 text-slate-400 hover:text-rose-600 transition"
                      title="Remove item"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <span className={`text-[10px] font-semibold ${atMaxStock ? 'text-amber-700' : 'text-slate-400'}`}>
                    {atMaxStock
                      ? `Max available stock reached (${liveAvailableQty} ${product.unit || 'KG'})`
                      : `Available stock: ${liveAvailableQty} ${product.unit || 'KG'}`}
                  </span>
                </div>
              </div>
            );
          })}

          <Link
            to="/buyer/shop"
            className="inline-flex items-center space-x-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 pt-2"
          >
            <ArrowLeft size={14} />
            <span>Continue Shopping Farm Produce</span>
          </Link>
        </div>

        {/* Right Column: Order Financial Summary & Coupons */}
        <div className="space-y-4">
          {/* Coupon Code Application Box */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
              <Tag size={16} className="text-emerald-700" />
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Discount Coupon & Offers
              </h2>
            </div>

            {appliedCoupon ? (
              <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200 flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-1.5">
                    <Check size={14} className="text-emerald-700 font-bold" />
                    <span className="text-xs font-mono font-bold text-emerald-950 uppercase">{appliedCoupon.code}</span>
                  </div>
                  <p className="text-[11px] text-emerald-700 mt-0.5">{appliedCoupon.description}</p>
                </div>
                <button
                  onClick={removeCoupon}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-white transition"
                  title="Remove coupon"
                >
                  <X size={15} />
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter code (e.g. FARMDIRECT10)"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  className="flex-1 min-w-0 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-semibold uppercase focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition"
                >
                  Apply
                </button>
              </form>
            )}

            {/* Quick-Apply Suggested Coupons */}
            {!appliedCoupon && (
              <div className="space-y-1.5 pt-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Available Discount Offers:</span>
                <div className="flex flex-wrap gap-1.5">
                  {availableCoupons.map((c) => (
                    <button
                      key={c.code}
                      onClick={() => applyCoupon(c.code)}
                      className="px-2 py-1 bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-lg text-[10px] font-mono font-semibold text-slate-700 hover:text-emerald-800 transition"
                      title={c.description}
                    >
                      {c.code} ({c.type === 'PERCENT' ? `${c.value}% OFF` : `₹${c.value} OFF`})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Financial Summary Card */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider pb-3 border-b border-slate-100">
              Order Financial Summary
            </h2>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>{wholesaleSavings > 0 ? 'Base Catalogue Value:' : `Items Subtotal (${totalItemCount} units):`}</span>
                <span className="font-semibold text-slate-800 font-mono">
                  ₹{(wholesaleSavings > 0 ? baseSubtotal : subtotal).toLocaleString()}
                </span>
              </div>

              {wholesaleSavings > 0 && (
                <div className="flex justify-between text-indigo-800 font-semibold bg-indigo-50 p-2 rounded-xl border border-indigo-100">
                  <span>Volume Discount:</span>
                  <span className="font-mono">-₹{wholesaleSavings.toLocaleString()}</span>
                </div>
              )}

              {discountAmount > 0 && (
                <div className="flex justify-between text-rose-600 font-semibold bg-rose-50 p-2 rounded-xl">
                  <span className="flex items-center space-x-1">
                    <Flame size={12} className="fill-rose-500" />
                    <span>Coupon Discount ({appliedCoupon?.code}):</span>
                  </span>
                  <span className="font-mono">-₹{discountAmount.toLocaleString()}</span>
                </div>
              )}

              <div className="flex justify-between text-slate-600">
                <span>Delivery Charge:</span>
                <span className="text-emerald-700 font-semibold">Calculated at Checkout (₹0 for Pickup)</span>
              </div>

              <div className="flex justify-between text-slate-600">
                <span>Agri Produce GST:</span>
                <span className="font-semibold text-slate-800">₹0 (Zero GST Exempt)</span>
              </div>

              <div className="flex justify-between text-base font-extrabold text-slate-900 pt-3 border-t border-slate-200">
                <span>Net Subtotal:</span>
                <span className="text-emerald-950 font-mono text-lg">
                  ₹{finalSubtotal.toLocaleString()}
                </span>
              </div>
            </div>

            <button
              onClick={() => navigate('/buyer/checkout')}
              className="w-full py-3.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md shadow-emerald-800/20 transition flex items-center justify-center space-x-2"
            >
              <span>Proceed to Delivery & Checkout</span>
              <ArrowRight size={16} />
            </button>

            <div className="pt-2 text-center text-[11px] text-slate-400">
              🔒 100% Quality Assurance Guarantee • Stock Locked Upon Order
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  Award,
  ShoppingCart,
  Star,
  CheckCircle2,
  ShieldCheck,
  Flame,
  Minus,
  Plus,
  ExternalLink,
  Sparkles,
  BellRing
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useBuyer } from '../../context/BuyerContext';
import { resolveProduceImage, computeProducePricing } from '../../../shared/utils/produceImageResolver';
import { NotifyMeModal } from './NotifyMeModal';

export const QuickViewModal = ({ product, isOpen, onClose }) => {
  const navigate = useNavigate();
  const { addToCart, cartItems = [], showToast } = useCart();
  const { activeClient } = useBuyer();
  const [quantity, setQuantity] = useState(1);
  const [isNotifyOpen, setIsNotifyOpen] = useState(false);

  if (!isOpen || !product) return null;

  const rawQty = product.availableQuantity;
  const availableQty = (rawQty !== null && rawQty !== undefined && !isNaN(rawQty))
    ? Math.max(0, Number(rawQty))
    : Math.max(0, Number(product.totalStock || product.totalQuantity || 100) - Number(product.lockedQuantity || 0));
  const isOutOfStock = availableQty <= 0;
  const inCartQty = cartItems.find(c => c.product.id === product.id)?.quantity || 0;
  const maxAddable = Math.max(0, availableQty - inCartQty);
  const atMaxLimit = quantity >= maxAddable;

  const displayImage = resolveProduceImage(product);
  const { price, mrp, savings, discountPercent } = computeProducePricing(product);

  const sellerDisplayName = product.scenario === 'Scenario A' || product.scenario === 'A'
    ? (product.sellerName || 'Member Farmer')
    : 'Velaan Bay FPO Central';

  const handleAdd = () => {
    addToCart({ ...product, availableQuantity: availableQty, price, salesPrice: price }, quantity);
    onClose();
  };

  const handleBuyNow = () => {
    addToCart({ ...product, availableQuantity: availableQty, price, salesPrice: price }, quantity);
    onClose();
    navigate('/buyer/cart');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 z-20 p-2 rounded-full bg-white/80 hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition shadow-sm"
          title="Close Quick View"
        >
          <X size={18} />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 p-4 sm:p-6">
          {/* Left: Produce Image & Badges */}
          <div className="relative aspect-square rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
            <img
              src={displayImage}
              alt={product.name}
              onError={(e) => {
                e.currentTarget.src = resolveProduceImage(product.name, product.category);
              }}
              className="w-full h-full object-cover"
            />

            {discountPercent > 0 && (
              <span className="absolute top-3 left-3 bg-rose-600 text-white text-xs font-extrabold px-2.5 py-1 rounded-md shadow-md flex items-center space-x-1">
                <Flame size={12} className="fill-white" />
                <span>{discountPercent}% OFF</span>
              </span>
            )}

            {product.giTag && (
              <span className="absolute bottom-3 left-3 bg-amber-500 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-md flex items-center space-x-1">
                <Award size={12} />
                <span>GI Tag Verified</span>
              </span>
            )}
          </div>

          {/* Right: Produce Details & Actions */}
          <div className="space-y-4 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-emerald-800">{product.category}</span>
                <span className={`font-bold ${isOutOfStock ? 'text-rose-600' : 'text-emerald-700'}`}>
                  {isOutOfStock ? 'Out of Stock' : `${availableQty} ${product.unit || 'KG'} available`}
                </span>
              </div>

              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight leading-tight">
                {product.name}
              </h2>

              <div className="flex items-center space-x-1 text-xs">
                <Star size={13} className="fill-amber-400 text-amber-400" />
                <span className="font-bold text-slate-800">{product.rating || 4.8}</span>
                <span className="text-slate-400">({product.reviewsCount || 24} customer reviews)</span>
              </div>

              <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed">
                {product.description}
              </p>

              {/* Price Difference Box */}
              <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-200 leading-tight">
                <div className="flex items-baseline space-x-2">
                  <span className="text-2xl font-black text-emerald-950 font-mono">
                    ₹{price.toLocaleString()}
                  </span>
                  <span className="text-xs text-slate-500">/{product.unit || 'KG'}</span>
                  {mrp > price && (
                    <span className="text-sm text-slate-400 line-through">
                      ₹{mrp.toLocaleString()}
                    </span>
                  )}
                </div>
                {savings > 0 && (
                  <span className="text-[11px] text-emerald-700 font-bold block mt-1">
                    Save ₹{savings.toLocaleString()} directly from farmers
                  </span>
                )}
              </div>

              <div className="text-[11px] text-slate-500">
                Origin / Producer: <strong className="text-slate-800">{sellerDisplayName}</strong>
              </div>
            </div>

            {/* Quantity and Action Buttons */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              {isOutOfStock ? (
                <div className="space-y-2.5">
                  <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-[11px] text-rose-800 font-semibold">
                    Currently Out of Stock (Rule B-P3 / C12). Request a restock alert to be notified by SMS/WhatsApp.
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsNotifyOpen(true)}
                    className="w-full py-2.5 px-3 bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold text-xs rounded-xl shadow-xs transition flex items-center justify-center space-x-1.5"
                  >
                    <BellRing size={14} />
                    <span>Notify Me When Back in Stock</span>
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-semibold text-slate-700 block">Quantity ({product.unit || 'KG'}):</span>
                      {inCartQty > 0 && (
                        <span className="text-[10px] text-amber-700 font-semibold">
                          {inCartQty} in cart • Max addable: {maxAddable}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center border border-slate-300 rounded-xl bg-slate-50">
                      <button
                        type="button"
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        disabled={quantity <= 1}
                        className="p-1.5 text-slate-600 hover:text-slate-900 disabled:opacity-30"
                      >
                        <Minus size={13} />
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={maxAddable}
                        value={quantity}
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (raw === '') return;
                          const parsed = parseInt(raw, 10);
                          if (isNaN(parsed) || parsed < 1) {
                            setQuantity(1);
                            return;
                          }
                          if (parsed > maxAddable) {
                            showToast(`System limit: Only ${maxAddable} ${product.unit || 'KG'} available to add!`, 'warning');
                            setQuantity(maxAddable);
                            return;
                          }
                          setQuantity(parsed);
                        }}
                        aria-label="Quantity"
                        className="w-14 text-center text-xs font-bold font-mono text-slate-800 bg-transparent focus:outline-none focus:bg-white rounded py-1"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (atMaxLimit) {
                            showToast(`System limit: Only ${availableQty} ${product.unit || 'KG'} available (${inCartQty} already in cart).`, 'warning');
                            return;
                          }
                          setQuantity(Math.min(maxAddable, quantity + 1));
                        }}
                        aria-disabled={atMaxLimit}
                        className={`p-1.5 transition ${atMaxLimit ? 'text-slate-300 cursor-not-allowed' : 'text-slate-600 hover:text-slate-900'}`}
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <button
                      onClick={handleAdd}
                      className="py-2.5 px-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center space-x-1.5"
                    >
                      <ShoppingCart size={14} />
                      <span>Add to Cart</span>
                    </button>

                    <button
                      onClick={handleBuyNow}
                      className="py-2.5 px-3 bg-slate-900 hover:bg-black text-white font-bold text-xs rounded-xl shadow-xs transition"
                    >
                      Buy Now
                    </button>
                  </div>
                </>
              )}

              <button
                onClick={() => {
                  onClose();
                  navigate(`/buyer/product/${product.id}`);
                }}
                className="w-full text-center text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center justify-center space-x-1 pt-1"
              >
                <span>View Full Details & Farm Traceability</span>
                <ExternalLink size={11} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <NotifyMeModal
        product={product}
        isOpen={isNotifyOpen}
        onClose={() => setIsNotifyOpen(false)}
      />
    </div>
  );
};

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
  Sparkles
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { resolveProduceImage, computeProducePricing } from '../../../shared/utils/produceImageResolver';

export const QuickViewModal = ({ product, isOpen, onClose }) => {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);

  if (!isOpen || !product) return null;

  const rawQty = product.availableQuantity;
  const availableQty = (rawQty !== null && rawQty !== undefined && !isNaN(rawQty))
    ? Math.max(0, Number(rawQty))
    : Math.max(0, Number(product.totalStock || product.totalQuantity || 100) - Number(product.lockedQuantity || 0));
  const isOutOfStock = availableQty <= 0;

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-2xl bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 z-20 p-2 rounded-full bg-white/80 hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition shadow-xs"
          title="Close Quick View"
        >
          <X size={18} />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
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
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">Quantity ({product.unit || 'KG'}):</span>
                <div className="flex items-center border border-slate-300 rounded-xl bg-slate-50">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="p-1.5 text-slate-600 hover:text-slate-900"
                  >
                    <Minus size={13} />
                  </button>
                  <span className="px-3 text-xs font-bold font-mono text-slate-800">{quantity}</span>
                  <button
                    onClick={() => setQuantity(Math.min(availableQty, quantity + 1))}
                    className="p-1.5 text-slate-600 hover:text-slate-900"
                    disabled={quantity >= availableQty}
                  >
                    <Plus size={13} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={handleAdd}
                  disabled={isOutOfStock}
                  className="py-2.5 px-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center space-x-1.5"
                >
                  <ShoppingCart size={14} />
                  <span>Add to Cart</span>
                </button>

                <button
                  onClick={handleBuyNow}
                  disabled={isOutOfStock}
                  className="py-2.5 px-3 bg-slate-900 hover:bg-black text-white font-bold text-xs rounded-xl shadow-xs transition"
                >
                  Buy Now
                </button>
              </div>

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
    </div>
  );
};

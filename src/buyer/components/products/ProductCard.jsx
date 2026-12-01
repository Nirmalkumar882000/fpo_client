import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Award, ShoppingCart, Heart, Eye, Star, Flame, Sparkles, BellRing, CheckCircle2 } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useBuyer } from '../../context/BuyerContext';
import { resolveProduceImage, computeProducePricing } from '../../../shared/utils/produceImageResolver';
import { isWholesaleClient } from '../../../shared/utils/wholesaleEngine';
import { NotifyMeModal } from './NotifyMeModal';

export const ProductCard = ({ product, onQuickView }) => {
  const navigate = useNavigate();
  const { addToCart, cartItems = [], updateQuantity, showToast } = useCart();
  const { wishlist, toggleWishlist, activeClient, stockRequests = [] } = useBuyer();
  const [isNotifyModalOpen, setIsNotifyModalOpen] = useState(false);

  // Robust available quantity calculation
  const rawQty = product.availableQuantity;
  const availableQty = (rawQty !== null && rawQty !== undefined && !isNaN(rawQty))
    ? Math.max(0, Number(rawQty))
    : Math.max(0, Number(product.totalStock || product.totalQuantity || 100) - Number(product.lockedQuantity || 0));

  const isOutOfStock = availableQty <= 0;
  const inCartItem = cartItems.find(c => c.product.id === product.id);
  const inCartQty = inCartItem ? Number(inCartItem.quantity) || 0 : 0;
  const atMaxStock = inCartQty >= availableQty;
  const isWishlisted = wishlist.some(w => w.id === product.id);
  const isWholesale = isWholesaleClient(activeClient);
  const myPendingNotify = stockRequests.find(
    r => r.productId === product.id && r.status !== 'Closed' && (r.clientId === activeClient?.id || !activeClient?.id)
  );

  // Business Rule: Scenario A with zero stock should NOT be rendered in listings (A-P3 / Decision D09)
  const isScenarioA = product.scenario === 'Scenario A' || product.scenario === 'A';
  if (isScenarioA && isOutOfStock) {
    return null;
  }

  // Display Identity Rule: Scenario A displays Supplier Name; Scenario B displays FPO Name (A-I6 vs B-I6)
  const sellerDisplayName = isScenarioA
    ? (product.sellerName || 'Member Farmer')
    : 'Velaan Bay FPO Central';

  // Authentic Agricultural Image Resolution
  const displayImage = resolveProduceImage(product);

  // E-commerce pricing and discount calculation
  const { price, mrp, savings, discountPercent } = computeProducePricing(product);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between group hover:-translate-y-0.5 relative">
      <div>
        {/* Image & Badges Container */}
        <div className="relative h-48 bg-slate-100 overflow-hidden">
          <Link to={`/buyer/product/${product.id}`} className="block w-full h-full">
            <img
              src={displayImage}
              alt={product.name}
              onError={(e) => {
                e.currentTarget.src = resolveProduceImage(product.name, product.category);
              }}
              className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${
                isOutOfStock ? 'grayscale opacity-75' : ''
              }`}
            />
          </Link>

          {/* Top Left Badges: Scenario & Discount */}
          <div className="absolute top-2.5 left-2.5 flex flex-col items-start space-y-1.5 z-10">
            {discountPercent > 0 && (
              <span className="bg-rose-600 text-white text-[10.5px] font-extrabold px-2 py-0.5 rounded-md shadow-md flex items-center space-x-1">
                <Flame size={11} className="fill-white" />
                <span>{discountPercent}% OFF</span>
              </span>
            )}

            <span className={`px-2 py-0.5 rounded text-[10px] font-bold shadow-xs ${
              product.scenario === 'Scenario A'
                ? 'bg-emerald-800 text-white'
                : 'bg-sky-800 text-white'
            }`}>
              {product.scenario === 'Scenario A' ? 'Commission (Supplier Site)' : 'FPO Central Procurement'}
            </span>
          </div>

          {/* Top Right Badges: Wishlist & GI Cert */}
          <div className="absolute top-2.5 right-2.5 flex flex-col items-end space-y-1 z-10">
            <button
              onClick={() => toggleWishlist(product)}
              className={`p-1.5 rounded-full backdrop-blur-md transition ${
                isWishlisted
                  ? 'bg-rose-500 text-white shadow-md'
                  : 'bg-white/90 text-slate-600 hover:text-rose-500 hover:bg-white shadow-xs'
              }`}
              title={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
            >
              <Heart size={14} className={isWishlisted ? 'fill-white' : ''} />
            </button>

            {product.giTag && (
              <span className="bg-amber-500 text-white text-[10px] px-2 py-0.5 rounded-full font-bold shadow-sm flex items-center space-x-1">
                <Award size={11} />
                <span>GI Certified</span>
              </span>
            )}
          </div>

          {/* Quick View Button Hover Overlay */}
          <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
            {onQuickView && (
              <button
                type="button"
                onClick={() => onQuickView(product)}
                className="pointer-events-auto px-3.5 py-1.5 bg-white/95 hover:bg-white text-slate-900 font-bold text-xs rounded-xl shadow-lg flex items-center space-x-1.5 transform translate-y-2 group-hover:translate-y-0 transition-transform"
              >
                <Eye size={13} className="text-emerald-700" />
                <span>Quick View</span>
              </button>
            )}
          </div>

          {/* Out of Stock Overlay */}
          {isOutOfStock && product.scenario === 'Scenario B' && (
            <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 text-center z-20">
              <span className="bg-rose-600 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-md">
                Out of Stock
              </span>
            </div>
          )}
        </div>

        {/* Product Details Content */}
        <div className="p-4 space-y-2">
          {/* Category & Available Stock */}
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span className="font-medium text-slate-600">{product.category}</span>
            <span className={`font-semibold ${isOutOfStock ? 'text-rose-600' : 'text-emerald-700'}`}>
              {isOutOfStock ? 'Out of Stock' : `${availableQty} ${product.unit || 'KG'} left`}
            </span>
          </div>

          {/* Title */}
          <Link to={`/buyer/product/${product.id}`} className="block">
            <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-1 hover:text-emerald-700 transition" title={product.name}>
              {product.name}
            </h3>
          </Link>

          {/* Rating & Review Stars */}
          <div className="flex items-center space-x-1 text-xs">
            <div className="flex items-center text-amber-500">
              <Star size={12} className="fill-amber-400 text-amber-400" />
              <span className="font-bold ml-1 text-slate-800 text-[11px]">{product.rating || 4.8}</span>
            </div>
            <span className="text-slate-400 text-[11px]">({product.reviewsCount || 24} reviews)</span>
          </div>

          {/* Description */}
          <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
            {product.description}
          </p>

          {/* Seller / Origin attribution */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-400">Sold By:</span>
            <strong className="text-slate-800 font-semibold truncate max-w-[140px]" title={sellerDisplayName}>
              {sellerDisplayName}
            </strong>
          </div>
        </div>
      </div>

      {/* Price Difference & Action Section */}
      <div className="p-4 pt-2.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between">
        <div className="leading-tight">
          <div className="flex items-baseline space-x-1.5">
            <span className="text-base font-black text-emerald-950 font-mono">
              ₹{price.toLocaleString()}
            </span>
            <span className="text-[11px] text-slate-500 font-medium">/{product.unit || 'KG'}</span>
            {mrp > price && (
              <span className="text-xs text-slate-400 line-through">
                ₹{mrp}
              </span>
            )}
          </div>
          {savings > 0 ? (
            <span className="text-[10px] text-emerald-700 font-bold block mt-0.5">
              Save ₹{savings}/{product.unit || 'KG'} Direct
            </span>
          ) : (
            <span className="text-[10px] text-slate-400 block mt-0.5">FPO Farm Direct</span>
          )}
          {isWholesale && !isOutOfStock && (
            <span className="inline-block mt-1 px-1.5 py-0.5 bg-indigo-50 text-indigo-800 border border-indigo-200 rounded text-[9px] font-bold">
              Wholesale: 25+ (-5%) • 50+ (-8%)
            </span>
          )}
        </div>

        {isOutOfStock ? (
          <button
            type="button"
            onClick={() => setIsNotifyModalOpen(true)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-xs ${
              myPendingNotify
                ? 'bg-emerald-50 border border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                : 'bg-amber-400 hover:bg-amber-500 text-slate-950 hover:shadow-md'
            }`}
            title="Request agent notification when item returns to stock"
          >
            {myPendingNotify ? <CheckCircle2 size={13} /> : <BellRing size={13} />}
            <span>{myPendingNotify ? 'Notify Active' : 'Notify Me'}</span>
          </button>
        ) : inCartQty > 0 ? (
          <div className="flex items-center space-x-1 bg-white border border-emerald-200 rounded-xl px-1 py-0.5 shadow-2xs">
            <button
              type="button"
              onClick={() => updateQuantity(product.id, inCartQty - 1)}
              className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center"
              title="Decrease cart quantity"
            >
              -
            </button>
            <span className="px-1.5 text-xs font-extrabold text-emerald-900 font-mono" title="Quantity in cart">
              {inCartQty}
            </span>
            <button
              type="button"
              onClick={() => {
                if (atMaxStock) {
                  showToast(`System Check: Max available stock reached (${availableQty} ${product.unit || 'KG'}).`, 'warning');
                  return;
                }
                addToCart({ ...product, availableQuantity: availableQty, price, salesPrice: price }, 1);
              }}
              aria-disabled={atMaxStock}
              className={`w-6 h-6 rounded-lg font-bold text-xs flex items-center justify-center transition ${
                atMaxStock
                  ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                  : 'bg-emerald-700 hover:bg-emerald-800 text-white'
              }`}
              title={atMaxStock ? `Max available reached (${availableQty})` : 'Add 1 more'}
            >
              +
            </button>
          </div>
        ) : (
          <button
            onClick={() => addToCart({ ...product, availableQuantity: availableQty, price, salesPrice: price }, 1)}
            className="px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-xs bg-emerald-700 hover:bg-emerald-800 text-white hover:shadow-md"
            title="Add to Cart"
          >
            <ShoppingCart size={13} />
            <span>Add to Cart</span>
          </button>
        )}
      </div>

      <NotifyMeModal
        product={product}
        isOpen={isNotifyModalOpen}
        onClose={() => setIsNotifyModalOpen(false)}
      />
    </div>
  );
};

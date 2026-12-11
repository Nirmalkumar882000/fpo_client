import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { GiBadge } from '../../../shared/components/GiBadge';
import {
  ArrowLeft,
  Award,
  ShieldCheck,
  Truck,
  MapPin,
  ShoppingCart,
  Heart,
  CheckCircle2,
  AlertTriangle,
  Minus,
  Plus
} from 'lucide-react';
import { useBuyer } from '../../context/BuyerContext';
import { useCart } from '../../context/CartContext';
import { resolveProduceImage, computeProducePricing } from '../../../shared/utils/produceImageResolver';
import { getWholesaleTierPricing, isWholesaleClient, WHOLESALE_SLABS } from '../../../shared/utils/wholesaleEngine';
import { NotifyMeModal } from '../../components/products/NotifyMeModal';
import { isBuyerListable } from '../../../shared/utils/inventoryStock';
import { Star, Flame, Sparkles, BellRing, Layers } from 'lucide-react';

export const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { products, wishlist, toggleWishlist, activeClient, stockRequests = [] } = useBuyer();
  const { addToCart, cartItems = [], showToast } = useCart();

  // Exact card first; a bare catalogue id (e.g. from a Back-in-Stock alert) opens the
  // product's live card — Scenario B warehouse batch first, then a supplier card.
  const product = products.find(p => p.id === id)
    || products.find(p => p.catalogueId === id && isBuyerListable(p) && p.scenario === 'Scenario B')
    || products.find(p => p.catalogueId === id && isBuyerListable(p));

  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [isNotifyOpen, setIsNotifyOpen] = useState(false);

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto p-12 text-center">
        <p className="text-base font-bold text-slate-700">Produce item not found.</p>
        <button
          onClick={() => navigate('/buyer/shop')}
          className="mt-3 px-4 py-2 bg-emerald-700 text-white text-xs font-bold rounded-xl"
        >
          Return to Marketplace
        </button>
      </div>
    );
  }

  const rawQty = product.availableQuantity;
  const availableQty = (rawQty !== null && rawQty !== undefined && !isNaN(rawQty))
    ? Math.max(0, Number(rawQty))
    : Math.max(0, Number(product.totalStock || product.totalQuantity || 100) - Number(product.lockedQuantity || 0));
  const isOutOfStock = availableQty <= 0;
  const inCartQty = cartItems.find(c => c.product.id === product.id)?.quantity || 0;
  const maxAddable = Math.max(0, availableQty - inCartQty);
  const atMaxLimit = quantity >= maxAddable;
  const isWishlisted = wishlist.some(w => w.id === product.id);

  const displayImage = resolveProduceImage(product);
  const { price, mrp, savings, discountPercent } = computeProducePricing(product);
  const isWholesale = isWholesaleClient(activeClient);
  const tierPricing = getWholesaleTierPricing(product, quantity, activeClient);
  const myPendingNotify = stockRequests.find(
    r => r.productId === product.id && r.status !== 'Closed' && r.status !== 'Restocked & Notified' && (r.clientId === activeClient?.id || !activeClient?.id)
  );

  const handleAddToCart = () => {
    const success = addToCart({ ...product, availableQuantity: availableQty, price, salesPrice: price }, quantity);
    return success;
  };

  const handleBuyNow = () => {
    const success = handleAddToCart();
    if (success) {
      navigate('/buyer/cart');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
      {/* Back button */}
      <Link
        to="/buyer/shop"
        className="text-xs font-semibold text-slate-500 hover:text-emerald-700 flex items-center space-x-1.5 transition"
      >
        <ArrowLeft size={14} />
        <span>Back to Produce Catalogue</span>
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-start">
        {/* Left: Product Imagery Gallery */}
        <div className="space-y-4">
          <div className="relative aspect-square bg-slate-100 rounded-3xl overflow-hidden border border-slate-200 shadow-xs">
            <img
              src={displayImage}
              alt={product.name}
              className={`w-full h-full object-cover ${isOutOfStock ? 'grayscale opacity-75' : ''}`}
            />

            {/* Badges */}
            <div className="absolute top-4 left-4">
              <span className={`px-2.5 py-1 rounded-lg text-xs font-bold shadow-xs ${
                product.scenario === 'Scenario A' ? 'bg-emerald-700 text-white' : 'bg-sky-700 text-white'
              }`}>
                {product.scenario === 'Scenario A' ? 'Scenario A (Commission Model)' : 'Scenario B (FPO Central Procurement)'}
              </span>
            </div>

            <div className="absolute top-4 right-4 flex flex-col items-end space-y-1.5 z-20">
              {product.giTag && <GiBadge size="lg" className="shadow-md" />}
              {product.fpoTag && (
                <span className="bg-emerald-950/80 backdrop-blur-sm text-emerald-300 text-xs px-2.5 py-1 rounded-full font-semibold">
                  FPO Verified
                </span>
              )}
            </div>

            {isOutOfStock && product.scenario === 'Scenario B' && (
              <div className="absolute inset-0 z-10 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 text-center">
                <span className="bg-rose-600 text-white text-sm font-bold px-4 py-1.5 rounded-full uppercase tracking-wider">
                  Out of Stock
                </span>
              </div>
            )}
          </div>

          {/* Thumbnails if multiple images */}
          {product.images?.length > 1 && (
            <div className="flex space-x-2">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(idx)}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition ${
                    selectedImage === idx ? 'border-emerald-600' : 'border-slate-200 opacity-60'
                  }`}
                >
                  <img src={img} alt="thumbnail" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Details & Purchase Controls */}
        <div className="space-y-6">
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500">
              <span>{product.category}</span>
              <span>•</span>
              <span>{product.variety}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
              {product.name}
            </h1>

            {/* Seller attribution rule: Scenario A displays supplier name, Scenario B displays FPO name */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex items-center justify-between">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Seller & Origin (A-I6/B-I6)</span>
                <span className="font-bold text-slate-900 text-sm">
                  {product.scenario === 'Scenario A' ? (product.sellerName || 'Member Farmer') : 'Velaan Bay FPO Central'}
                </span>
              </div>
              <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                Verified Producer
              </span>
            </div>
          </div>

          {/* Real-time E-Commerce Price & Savings Box */}
          <div className="p-4 bg-gradient-to-r from-emerald-50 via-teal-50/50 to-white rounded-2xl border border-emerald-200 shadow-sm space-y-2">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-3xl font-black text-emerald-950 font-mono">₹{price.toLocaleString()}</span>
              <span className="text-slate-500 text-xs font-semibold">per {product.unit} (Inclusive of taxes)</span>
              {mrp > price && (
                <span className="text-sm text-slate-400 line-through font-mono">MRP: ₹{mrp.toLocaleString()}</span>
              )}
              {discountPercent > 0 && (
                <span className="bg-rose-600 text-white text-xs font-extrabold px-2.5 py-0.5 rounded-full shadow-xs flex items-center space-x-1">
                  <Flame size={12} className="fill-white" />
                  <span>{discountPercent}% OFF</span>
                </span>
              )}
            </div>

            {savings > 0 && (
              <div className="pt-2 border-t border-emerald-200/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-emerald-800 font-bold flex items-center space-x-1">
                  <Sparkles size={13} className="text-amber-500" />
                  <span>FPO Direct Savings: Save ₹{savings.toLocaleString()} per {product.unit}</span>
                </span>
                <span className="text-[11px] text-slate-500">Zero Middlemen Markups</span>
              </div>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Produce Description</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Stock Availability */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
            <span className="text-slate-600 font-medium">Available Fresh Stock:</span>
            <span className={`font-bold ${isOutOfStock ? 'text-rose-600' : 'text-emerald-800'}`}>
              {isOutOfStock ? 'Out of Stock' : `${availableQty} ${product.unit}`}
            </span>
          </div>

          {/* Delivery & Farm Pickup Information (Flow F08 & Decision D10) */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
            <h4 className="font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
              <Truck size={14} className="text-emerald-700" />
              <span>Fulfilment & Delivery Options</span>
            </h4>
            <div className="space-y-1.5 text-slate-600">
              <p>• <strong>FPO Express Delivery:</strong> Direct refrigerated farm-to-door transit.</p>
              <p>• <strong>Buyer Pickup from Farm Site:</strong> Free pickup (<strong>₹0 delivery charge</strong>) at {product.pickupAddress || 'Farm Location'}.</p>
            </div>
          </div>

          {/* Quantity Selector & Purchase Actions */}
          {!isOutOfStock ? (
            <div className="space-y-4 pt-2">
              {isWholesale && (
                <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-2xl space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-indigo-950 flex items-center space-x-1.5">
                      <Layers size={14} className="text-indigo-700" />
                      <span>Wholesale B2B Volume Slabs ({activeClient?.businessName || 'Institutional'})</span>
                    </span>
                    {tierPricing.isWholesaleApplied && (
                      <span className="px-2 py-0.5 bg-indigo-700 text-white rounded-full text-[10px] font-bold">
                        {tierPricing.slabBadge} Active (₹{tierPricing.effectiveUnitPrice}/{product.unit})
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {WHOLESALE_SLABS.slice().reverse().map(slab => {
                      const canMeet = maxAddable >= slab.minQty;
                      const slabRate = Math.round(price * (1 - slab.discountPercent / 100));
                      const active = quantity >= slab.minQty && (
                        slab.discountPercent === tierPricing.discountPercent
                      );
                      return (
                        <button
                          key={slab.minQty}
                          type="button"
                          disabled={!canMeet}
                          onClick={() => setQuantity(Math.min(maxAddable, slab.minQty))}
                          className={`p-2 rounded-xl border text-left transition ${
                            active
                              ? 'bg-indigo-900 text-white border-indigo-900 shadow-xs'
                              : canMeet
                                ? 'bg-white border-indigo-200 hover:border-indigo-400 text-slate-800'
                                : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          <span className="block font-extrabold text-[11px]">{slab.minQty}+ {product.unit}</span>
                          <span className="block font-mono text-[10px] opacity-90">
                            ₹{slabRate}/{product.unit} ({slab.discountPercent}% Off)
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-bold text-slate-700">Select Quantity:</span>
                <div className="flex items-center border border-slate-200 rounded-xl bg-white shadow-xs">
                  <button
                    type="button"
                    onClick={() => setQuantity(q => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    className="p-2 text-slate-500 hover:text-slate-800 disabled:opacity-30"
                  >
                    <Minus size={15} />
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
                    className="w-16 text-center font-bold text-sm text-slate-900 bg-transparent focus:outline-none focus:bg-slate-50 rounded py-1 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (quantity >= maxAddable) {
                        showToast(
                          inCartQty > 0
                            ? `Cannot exceed available stock (${availableQty} ${product.unit}). You already have ${inCartQty} in cart.`
                            : `Cannot exceed available quantity (${availableQty} ${product.unit}).`,
                          'warning'
                        );
                        return;
                      }
                      setQuantity(q => Math.min(maxAddable, q + 1));
                    }}
                    aria-disabled={atMaxLimit}
                    className={`p-2 transition ${atMaxLimit ? 'text-slate-300 cursor-not-allowed' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    <Plus size={15} />
                  </button>
                </div>
                <span className="text-xs text-slate-500 font-medium">
                  {product.unit} {inCartQty > 0 && `• ${inCartQty} already in cart (Max left: ${maxAddable})`}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  onClick={handleAddToCart}
                  className="py-3 px-4 border border-emerald-700 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-bold text-xs sm:text-sm rounded-xl transition flex items-center justify-center space-x-2"
                >
                  <ShoppingCart size={16} />
                  <span>Add to Cart {tierPricing.isWholesaleApplied ? `(₹${tierPricing.lineEffectiveTotal.toLocaleString()})` : ''}</span>
                </button>
                <button
                  onClick={handleBuyNow}
                  className="py-3 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md shadow-emerald-800/20 transition flex items-center justify-center space-x-2"
                >
                  <span>Buy Now</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-800 space-y-3">
              <div className="flex items-center space-x-2 font-bold">
                <AlertTriangle size={16} className="text-rose-600" />
                <span>Currently Out of Stock (Rule B-P3 / C12)</span>
              </div>
              <p>
                This batch has sold out. Submit a restock request below and our FPO Agent desk will alert you on WhatsApp or SMS once fresh stock is locked.
              </p>
              {myPendingNotify ? (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 font-semibold flex flex-wrap items-center justify-between gap-2">
                  <span>
                    ✓ Alert Active ({myPendingNotify.id}): {myPendingNotify.requestedQuantity} {myPendingNotify.unit} via {myPendingNotify.preferredChannel}
                  </span>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-emerald-200 rounded-full">
                    {myPendingNotify.status}
                  </span>
                </div>
              ) : null}
              <button
                type="button"
                onClick={() => setIsNotifyOpen(true)}
                className="w-full py-2.5 px-4 bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold text-xs rounded-xl shadow-xs flex items-center justify-center space-x-2 transition"
              >
                <BellRing size={15} />
                <span>{myPendingNotify ? 'Submit Another Stock Request' : 'Notify Me When Back in Stock (SMS / WhatsApp)'}</span>
              </button>
            </div>
          )}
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

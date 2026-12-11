import React, { createContext, useContext, useState, useEffect } from 'react';
import { buyerStorageService, BUYER_STORAGE_KEYS } from '../services/storageService';
import { getWholesaleTierPricing, isWholesaleClient } from '../../shared/utils/wholesaleEngine';
import { unifiedStorageService } from '../../shared/services/unifiedStorageService';
import { buildBuyerListings, isPublished } from '../../shared/utils/inventoryStock';
import { initialClients } from '../../shared/data/initialData';

export const AVAILABLE_COUPONS = [
  { code: 'FARMDIRECT10', description: '10% Instant Discount on Farm Fresh Produce', type: 'PERCENT', value: 10, minOrder: 0 },
  { code: 'VELAAN100', description: 'Flat ₹100 OFF on Orders Above ₹1,000', type: 'FLAT', value: 100, minOrder: 1000 },
  { code: 'PALMYRA20', description: '20% Special Discount on Palmyra Heritage', type: 'PERCENT', value: 20, minOrder: 500 },
  { code: 'WHOLESALE5', description: '5% Extra B2B Wholesale Bulk Discount', type: 'PERCENT', value: 5, minOrder: 2500 }
];

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState(() => {
    return buyerStorageService.getData(BUYER_STORAGE_KEYS.CART) || [];
  });

  const [liveDiscounts, setLiveDiscounts] = useState(() => {
    const stored = buyerStorageService.getData(BUYER_STORAGE_KEYS.DISCOUNTS);
    return Array.isArray(stored) ? stored : [];
  });

  useEffect(() => {
    const syncDiscounts = () => {
      const stored = buyerStorageService.getData(BUYER_STORAGE_KEYS.DISCOUNTS);
      if (Array.isArray(stored)) {
        setLiveDiscounts(stored);
      }
    };
    window.addEventListener('velaan_storage_update', syncDiscounts);
    window.addEventListener('velaan_buyer_storage_update', syncDiscounts);
    window.addEventListener('storage', syncDiscounts);
    return () => {
      window.removeEventListener('velaan_storage_update', syncDiscounts);
      window.removeEventListener('velaan_buyer_storage_update', syncDiscounts);
      window.removeEventListener('storage', syncDiscounts);
    };
  }, []);

  const activeAvailableCoupons = liveDiscounts.filter(d => d.isActive !== false);

  const [appliedCoupon, setAppliedCoupon] = useState(() => {
    try {
      const saved = sessionStorage.getItem('vb_applied_coupon');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  const [toasts, setToasts] = useState([]);

  const showToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3500);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  useEffect(() => {
    buyerStorageService.setData(BUYER_STORAGE_KEYS.CART, cartItems);
  }, [cartItems]);

  const getLiveAvailableQty = (product) => {
    const liveCatalog = buyerStorageService.getData(BUYER_STORAGE_KEYS.PRODUCTS) || [];
    // Each listing (Scenario A supplier site / Scenario B FPO warehouse) has its own stock.
    const listings = buildBuyerListings(liveCatalog, unifiedStorageService.get('vb_platform_inventory') || []);
    const liveProd = listings.find(p => p.id === product?.id) || product || {};
    if (liveProd.status && !isPublished(liveProd)) return 0;
    const rawQty = liveProd.availableQuantity;
    if (rawQty !== null && rawQty !== undefined && !isNaN(rawQty)) {
      return Math.max(0, Number(rawQty));
    }
    return Math.max(0, Number(liveProd.totalStock || liveProd.totalQuantity || 100) - Number(liveProd.lockedQuantity || 0));
  };

  const addToCart = (product, quantity = 1) => {
    const qty = Math.max(1, Number(quantity) || 1);
    const available = getLiveAvailableQty(product);

    // Validate available quantity (F07 / F21 / Decisions D09 & D25)
    if (available <= 0) {
      const liveCatalog = buyerStorageService.getData(BUYER_STORAGE_KEYS.PRODUCTS) || [];
      const listing = buildBuyerListings(liveCatalog, unifiedStorageService.get('vb_platform_inventory') || [])
        .find(p => p.id === product?.id);
      if (listing?.status && !isPublished(listing)) {
        showToast(`${product.name || 'This item'} is not available on the Buyer Portal right now.`, 'error');
        return false;
      }
      showToast(`${product.name || 'This item'} is currently out of stock!`, 'error');
      return false;
    }

    const existingItem = cartItems.find(item => item.product.id === product.id);
    const currentInCart = existingItem ? Number(existingItem.quantity) || 0 : 0;

    if (currentInCart + qty > available) {
      showToast(
        currentInCart > 0
          ? `Cannot exceed available stock (${available} ${product.unit || 'units'}). You already have ${currentInCart} in cart.`
          : `Cannot add ${qty} ${product.unit || 'unit'}. Only ${available} available!`,
        'warning'
      );
      return false;
    }

    setCartItems(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        const newQty = Math.min(available, existing.quantity + qty);
        showToast(`Updated ${product.name} quantity to ${newQty}`);
        return prev.map(item =>
          item.product.id === product.id
            ? { ...item, product: { ...item.product, availableQuantity: available }, quantity: newQty }
            : item
        );
      } else {
        showToast(`Added ${qty} ${product.unit || 'unit'} of ${product.name} to cart`);
        return [...prev, { product: { ...product, availableQuantity: available }, quantity: qty }];
      }
    });

    return true;
  };

  const updateQuantity = (productId, newQuantity) => {
    const qty = Number(newQuantity);
    if (qty <= 0) {
      removeFromCart(productId);
      return;
    }

    const existing = cartItems.find(item => item.product.id === productId);
    if (!existing) return;

    const maxAvail = getLiveAvailableQty(existing.product);
    if (qty > maxAvail) {
      showToast(`System limit: Only ${maxAvail} ${existing.product.unit || 'units'} available in stock!`, 'warning');
      return;
    }

    setCartItems(prev =>
      prev.map(item =>
        item.product.id === productId
          ? { ...item, product: { ...item.product, availableQuantity: maxAvail }, quantity: qty }
          : item
      )
    );
  };

  const removeFromCart = (productId) => {
    setCartItems(prev => prev.filter(item => item.product.id !== productId));
    showToast('Item removed from cart');
  };

  const clearCart = () => {
    setCartItems([]);
    buyerStorageService.setData(BUYER_STORAGE_KEYS.CART, []);
    setAppliedCoupon(null);
    sessionStorage.removeItem('vb_applied_coupon');
  };

  // Active client lookup for wholesale slab pricing
  const resolveActiveClient = () => {
    const authUser = buyerStorageService.getData(BUYER_STORAGE_KEYS.AUTH)?.user;
    const storedClients = unifiedStorageService.get('vb_platform_clients') || initialClients;
    return storedClients.find(c => c.id === authUser?.id) || storedClients[0] || initialClients[0];
  };

  // Cart financial & wholesale volume slab calculations
  const totalItemCount = cartItems.reduce((acc, curr) => acc + (Number(curr.quantity) || 0), 0);
  const currentActiveClient = resolveActiveClient();
  const isWholesaleAccount = isWholesaleClient(currentActiveClient);

  const enrichedCartItems = cartItems.map(curr => {
    const p = curr.product || {};
    const qty = Number(curr.quantity) || 1;
    const pricing = getWholesaleTierPricing(p, qty, currentActiveClient);
    return {
      ...curr,
      pricing
    };
  });

  const baseSubtotal = enrichedCartItems.reduce((acc, curr) => acc + curr.pricing.lineBaseTotal, 0);
  const wholesaleSavings = enrichedCartItems.reduce((acc, curr) => acc + curr.pricing.wholesaleSavings, 0);
  const subtotal = enrichedCartItems.reduce((acc, curr) => acc + curr.pricing.lineEffectiveTotal, 0);

  // Real-time e-commerce discount calculations (respects maxDiscount cap if set)
  let discountAmount = 0;
  if (appliedCoupon && subtotal > 0) {
    if (appliedCoupon.type === 'PERCENT') {
      const rawPct = Math.round((subtotal * appliedCoupon.value) / 100);
      discountAmount = Number(appliedCoupon.maxDiscount) > 0
        ? Math.min(rawPct, Number(appliedCoupon.maxDiscount))
        : rawPct;
    } else if (appliedCoupon.type === 'FLAT') {
      discountAmount = Math.min(subtotal, Number(appliedCoupon.value));
    }
  }

  const finalSubtotal = Math.max(0, subtotal - discountAmount);

  const applyCoupon = (rawCode) => {
    const code = (rawCode || '').trim().toUpperCase();
    const match = activeAvailableCoupons.find(c => c.code === code);
    if (!match) {
      showToast(`Invalid or inactive coupon "${code}". Check available offers.`, 'error');
      return false;
    }
    if (subtotal < Number(match.minOrder || 0)) {
      showToast(`Coupon "${code}" requires minimum order of ₹${match.minOrder}`, 'warning');
      return false;
    }
    if ((match.scope || '').toLowerCase().includes('wholesale') && !isWholesaleAccount) {
      showToast(`Coupon "${code}" is valid for Wholesale B2B accounts only.`, 'warning');
      return false;
    }
    setAppliedCoupon(match);
    sessionStorage.setItem('vb_applied_coupon', JSON.stringify(match));
    const rawSaved = match.type === 'PERCENT' ? Math.round((subtotal * match.value) / 100) : Number(match.value);
    const saved = match.type === 'PERCENT' && Number(match.maxDiscount) > 0 ? Math.min(rawSaved, Number(match.maxDiscount)) : rawSaved;
    showToast(`Coupon "${code}" applied! You save ₹${saved.toLocaleString()}`, 'success');
    return true;
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    sessionStorage.removeItem('vb_applied_coupon');
    showToast('Coupon removed');
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        enrichedCartItems,
        isWholesaleAccount,
        baseSubtotal,
        wholesaleSavings,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        totalItemCount,
        subtotal,
        finalSubtotal,
        appliedCoupon,
        discountAmount,
        applyCoupon,
        removeCoupon,
        availableCoupons: activeAvailableCoupons,
        toasts,
        showToast,
        removeToast
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);

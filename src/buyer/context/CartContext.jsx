import React, { createContext, useContext, useState, useEffect } from 'react';
import { buyerStorageService, BUYER_STORAGE_KEYS } from '../services/storageService';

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

  const addToCart = (product, quantity = 1) => {
    const qty = Math.max(1, Number(quantity) || 1);

    // Defensive stock check: never allow null/NaN
    const rawQty = product.availableQuantity;
    const available = (rawQty !== null && rawQty !== undefined && !isNaN(rawQty))
      ? Math.max(0, Number(rawQty))
      : Math.max(0, Number(product.totalStock || product.totalQuantity || 100) - Number(product.lockedQuantity || 0));

    // Validate available quantity (F07 / F21 / Decisions D09 & D25)
    if (available <= 0) {
      showToast(`${product.name || 'This item'} is currently out of stock!`, 'error');
      return false;
    }

    if (qty > available) {
      showToast(`Cannot add ${qty} ${product.unit || 'unit'}. Only ${available} available!`, 'error');
      return false;
    }

    setCartItems(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        const newQty = existing.quantity + qty;
        if (newQty > available) {
          showToast(`Total quantity exceeds available stock (${available} ${product.unit || 'unit'})`, 'warning');
          return prev;
        }
        showToast(`Updated ${product.name} quantity to ${newQty}`);
        return prev.map(item =>
          item.product.id === product.id ? { ...item, quantity: newQty } : item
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

    setCartItems(prev => {
      return prev.map(item => {
        if (item.product.id === productId) {
          const rawQty = item.product.availableQuantity;
          const maxAvail = (rawQty !== null && rawQty !== undefined && !isNaN(rawQty))
            ? Number(rawQty)
            : Math.max(1, Number(item.product.totalStock || 100));
          if (qty > maxAvail) {
            showToast(`Cannot exceed available stock of ${maxAvail} ${item.product.unit || 'units'}`, 'warning');
            return item;
          }
          return { ...item, quantity: qty };
        }
        return item;
      });
    });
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

  // Cart financial calculations
  const totalItemCount = cartItems.reduce((acc, curr) => acc + (Number(curr.quantity) || 0), 0);
  const subtotal = cartItems.reduce((acc, curr) => {
    const p = curr.product || {};
    const unitPrice = Number(p.price ?? p.salesPrice ?? 100);
    const qty = Number(curr.quantity) || 1;
    return acc + (unitPrice * qty);
  }, 0);

  // Real-time e-commerce discount calculations
  let discountAmount = 0;
  if (appliedCoupon && subtotal > 0) {
    if (appliedCoupon.type === 'PERCENT') {
      discountAmount = Math.round((subtotal * appliedCoupon.value) / 100);
    } else if (appliedCoupon.type === 'FLAT') {
      discountAmount = Math.min(subtotal, appliedCoupon.value);
    }
  }

  const finalSubtotal = Math.max(0, subtotal - discountAmount);

  const applyCoupon = (rawCode) => {
    const code = (rawCode || '').trim().toUpperCase();
    const match = AVAILABLE_COUPONS.find(c => c.code === code);
    if (!match) {
      showToast(`Invalid coupon "${code}". Try "FARMDIRECT10"`, 'error');
      return false;
    }
    if (subtotal < match.minOrder) {
      showToast(`Coupon "${code}" requires minimum order of ₹${match.minOrder}`, 'warning');
      return false;
    }
    setAppliedCoupon(match);
    sessionStorage.setItem('vb_applied_coupon', JSON.stringify(match));
    const saved = match.type === 'PERCENT' ? Math.round((subtotal * match.value) / 100) : match.value;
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
        availableCoupons: AVAILABLE_COUPONS,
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

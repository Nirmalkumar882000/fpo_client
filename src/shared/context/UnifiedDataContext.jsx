import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { unifiedStorageService, UNIFIED_STORAGE_KEYS } from '../services/unifiedStorageService';
import { demoStaffUsers, initialCategories } from '../data/initialData';

const UnifiedDataContext = createContext(null);

export const UnifiedDataProvider = ({ children }) => {
  // Initialize default data if empty
  useEffect(() => {
    unifiedStorageService.initialize();
  }, []);

  // Core Data States
  const [products, setProducts] = useState(() => unifiedStorageService.get(UNIFIED_STORAGE_KEYS.PRODUCTS, []));
  const [orders, setOrders] = useState(() => unifiedStorageService.get(UNIFIED_STORAGE_KEYS.ORDERS, []));
  const [suppliers, setSuppliers] = useState(() => unifiedStorageService.get(UNIFIED_STORAGE_KEYS.SUPPLIERS, []));
  const [offers, setOffers] = useState(() => unifiedStorageService.get(UNIFIED_STORAGE_KEYS.OFFERS, []));
  const [qcRecords, setQcRecords] = useState(() => unifiedStorageService.get(UNIFIED_STORAGE_KEYS.QC_RECORDS, []));
  const [challans, setChallans] = useState(() => unifiedStorageService.get(UNIFIED_STORAGE_KEYS.CHALLANS, []));
  const [invoices, setInvoices] = useState(() => unifiedStorageService.get(UNIFIED_STORAGE_KEYS.INVOICES, []));
  const [complaints, setComplaints] = useState(() => unifiedStorageService.get(UNIFIED_STORAGE_KEYS.COMPLAINTS, []));
  const [ledger, setLedger] = useState(() => unifiedStorageService.get(UNIFIED_STORAGE_KEYS.LEDGER, []));
  const [fpoProfile, setFpoProfile] = useState(() => unifiedStorageService.get(UNIFIED_STORAGE_KEYS.PROFILE, {}));
  const [decisions, setDecisions] = useState(() => unifiedStorageService.get(UNIFIED_STORAGE_KEYS.DECISIONS, {}));
  const [categories] = useState(initialCategories);

  // Cart & Wishlist
  const [cart, setCart] = useState(() => unifiedStorageService.get(UNIFIED_STORAGE_KEYS.CART, []));
  const [wishlist, setWishlist] = useState(() => unifiedStorageService.get(UNIFIED_STORAGE_KEYS.WISHLIST, []));

  // Auth States
  const [agentUser, setAgentUser] = useState(() => unifiedStorageService.get(UNIFIED_STORAGE_KEYS.AGENT_AUTH, demoStaffUsers[0]));
  const [buyerUser, setBuyerUser] = useState(() => unifiedStorageService.get(UNIFIED_STORAGE_KEYS.BUYER_AUTH, null));

  // Global Toasts
  const [toasts, setToasts] = useState([]);
  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3800);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // Reload all states from LocalStorage
  const reloadFromStorage = useCallback(() => {
    setProducts(unifiedStorageService.get(UNIFIED_STORAGE_KEYS.PRODUCTS, []));
    setOrders(unifiedStorageService.get(UNIFIED_STORAGE_KEYS.ORDERS, []));
    setSuppliers(unifiedStorageService.get(UNIFIED_STORAGE_KEYS.SUPPLIERS, []));
    setOffers(unifiedStorageService.get(UNIFIED_STORAGE_KEYS.OFFERS, []));
    setQcRecords(unifiedStorageService.get(UNIFIED_STORAGE_KEYS.QC_RECORDS, []));
    setChallans(unifiedStorageService.get(UNIFIED_STORAGE_KEYS.CHALLANS, []));
    setInvoices(unifiedStorageService.get(UNIFIED_STORAGE_KEYS.INVOICES, []));
    setComplaints(unifiedStorageService.get(UNIFIED_STORAGE_KEYS.COMPLAINTS, []));
    setLedger(unifiedStorageService.get(UNIFIED_STORAGE_KEYS.LEDGER, []));
    setFpoProfile(unifiedStorageService.get(UNIFIED_STORAGE_KEYS.PROFILE, {}));
    setDecisions(unifiedStorageService.get(UNIFIED_STORAGE_KEYS.DECISIONS, {}));
    setCart(unifiedStorageService.get(UNIFIED_STORAGE_KEYS.CART, []));
    setWishlist(unifiedStorageService.get(UNIFIED_STORAGE_KEYS.WISHLIST, []));
    setAgentUser(unifiedStorageService.get(UNIFIED_STORAGE_KEYS.AGENT_AUTH, null));
    setBuyerUser(unifiedStorageService.get(UNIFIED_STORAGE_KEYS.BUYER_AUTH, null));
  }, []);

  // Real-time synchronization listener (both cross-tab storage events and same-tab custom events)
  useEffect(() => {
    const handleSync = (e) => {
      reloadFromStorage();
    };

    window.addEventListener('storage', handleSync);
    window.addEventListener('velaan_platform_sync', handleSync);

    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('velaan_platform_sync', handleSync);
    };
  }, [reloadFromStorage]);

  // ==========================================
  // REAL-TIME ACTIONS (Shared between Agent & Buyer)
  // ==========================================

  // 1. Buyer Places Order (F08, F10, F22, F23)
  const placeBuyerOrder = (orderData) => {
    const orderId = `VB-ORD-${Math.floor(1000 + Math.random() * 9000)}`;
    const currentProducts = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.PRODUCTS, []);

    // Lock stock immediately upon order placement (Flow F11 / Decision C07)
    const updatedProducts = currentProducts.map(prod => {
      const orderedItem = orderData.items.find(item => item.productId === prod.id);
      if (orderedItem) {
        const qtyToLock = Number(orderedItem.quantity);
        return {
          ...prod,
          availableQuantity: Math.max(0, prod.availableQuantity - qtyToLock),
          lockedQuantity: (prod.lockedQuantity || 0) + qtyToLock
        };
      }
      return prod;
    });

    const newOrder = {
      ...orderData,
      id: orderId,
      createdAt: new Date().toISOString(),
      stockLocked: true,
      dcGenerated: false,
      invoiceGenerated: false,
      status: orderData.paymentMode?.includes('UPI') ? 'Pending Verification' : 'Confirmed'
    };

    const currentOrders = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.ORDERS, []);
    const updatedOrders = [newOrder, ...currentOrders];

    // Save to storage
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.PRODUCTS, updatedProducts);
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.ORDERS, updatedOrders);
    
    // Clear cart
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.CART, []);
    setCart([]);

    addToast(`Order ${orderId} placed successfully! Stock locked in FPO system.`, 'success');
    return newOrder;
  };

  // 2. Agent Manual Order (F09)
  const addManualOrder = (manualOrder) => {
    return placeBuyerOrder(manualOrder);
  };

  // 3. Agent Confirms Order / Verifies Payment (F11, F23)
  const verifyOrderPayment = (orderId) => {
    const currentOrders = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.ORDERS, []);
    const updatedOrders = currentOrders.map(o => {
      if (o.id === orderId) {
        return { ...o, paymentStatus: 'Verified', status: 'Confirmed' };
      }
      return o;
    });
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.ORDERS, updatedOrders);
    addToast(`Payment verified for order ${orderId}!`, 'success');
  };

  // 4. Generate Delivery Challan (F12, Decision C14)
  // Permanently reduces physical stock and auto-generates Tax Invoice (F13)
  const generateDeliveryChallan = (orderId, challanDetails) => {
    const currentOrders = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.ORDERS, []);
    const currentProducts = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.PRODUCTS, []);
    const currentChallans = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.CHALLANS, []);
    const currentInvoices = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.INVOICES, []);
    const currentLedger = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.LEDGER, []);

    const targetOrder = currentOrders.find(o => o.id === orderId);
    if (!targetOrder) return { success: false, message: 'Order not found' };

    const challanId = `DC-VB-2026-${String(currentChallans.length + 1).padStart(4, '0')}`;
    const invoiceId = `INV-VB-2026-${String(currentInvoices.length + 1).padStart(4, '0')}`;

    // Physical stock permanent decrement (C14)
    const updatedProducts = currentProducts.map(prod => {
      const orderItem = targetOrder.items.find(item => item.productId === prod.id);
      if (orderItem) {
        const qty = Number(orderItem.quantity);
        return {
          ...prod,
          lockedQuantity: Math.max(0, (prod.lockedQuantity || 0) - qty),
          totalQuantity: Math.max(0, prod.totalQuantity - qty),
          soldQuantity: (prod.soldQuantity || 0) + qty
        };
      }
      return prod;
    });

    const newChallan = {
      id: challanId,
      orderId: targetOrder.id,
      date: new Date().toISOString().split('T')[0],
      vehicleNo: challanDetails.vehicleNo || 'TN 38 BS 9104',
      driverName: challanDetails.driverName || 'K. Rangarajan',
      driverPhone: challanDetails.driverPhone || '+91 97890 44102',
      deliveryMode: targetOrder.deliveryMode,
      items: targetOrder.items,
      status: 'Dispatched'
    };

    const gstRate = 0.05;
    const gstAmount = Math.round(targetOrder.subtotal * gstRate);
    const totalWithGst = targetOrder.subtotal + gstAmount + (targetOrder.deliveryFee || 0);

    const newInvoice = {
      id: invoiceId,
      orderId: targetOrder.id,
      date: new Date().toISOString().split('T')[0],
      buyerName: targetOrder.buyerName,
      buyerPhone: targetOrder.buyerPhone,
      buyerEmail: targetOrder.buyerEmail,
      items: targetOrder.items,
      subtotal: targetOrder.subtotal,
      gstAmount,
      deliveryFee: targetOrder.deliveryFee || 0,
      totalAmount: totalWithGst,
      status: 'Paid',
      scenario: targetOrder.scenario
    };

    // Accounting entries (F14 & F24)
    let newLedgerEntries = [...currentLedger];
    if (targetOrder.scenario === 'A') {
      const totalCommission = targetOrder.items.reduce((sum, item) => sum + ((item.fpoCommission || 40) * item.quantity), 0);
      newLedgerEntries.push({
        id: `TXN-${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        type: 'FPO Commission Realized',
        scenario: 'A',
        amount: totalCommission,
        orderId: targetOrder.id,
        status: 'Settled'
      });
    } else {
      const totalMargin = targetOrder.items.reduce((sum, item) => sum + ((item.fpoMargin || 10) * item.quantity), 0);
      newLedgerEntries.push({
        id: `TXN-${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        type: 'FPO Trading Margin Realized',
        scenario: 'B',
        amount: totalMargin,
        orderId: targetOrder.id,
        status: 'Settled'
      });
    }

    const updatedOrders = currentOrders.map(o => {
      if (o.id === orderId) {
        return {
          ...o,
          status: 'Delivered',
          dcGenerated: true,
          deliveryChallanId: challanId,
          invoiceGenerated: true,
          invoiceId
        };
      }
      return o;
    });

    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.PRODUCTS, updatedProducts);
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.ORDERS, updatedOrders);
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.CHALLANS, [newChallan, ...currentChallans]);
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.INVOICES, [newInvoice, ...currentInvoices]);
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.LEDGER, newLedgerEntries);

    addToast(`Delivery Challan ${challanId} & Tax Invoice ${invoiceId} generated!`, 'success');
    return { success: true, challanId, invoiceId };
  };

  // 5. Update Product Pricing / Listing (F06, F20)
  const updateProduct = (updatedProduct) => {
    const currentProducts = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.PRODUCTS, []);
    const updated = currentProducts.map(p => p.id === updatedProduct.id ? updatedProduct : p);
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.PRODUCTS, updated);
    addToast(`Product ${updatedProduct.name} updated! Reflects instantly in Buyer Portal.`, 'success');
  };

  // 6. Create New Product in Catalogue
  const addProduct = (newProduct) => {
    const currentProducts = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.PRODUCTS, []);
    const prodWithId = {
      ...newProduct,
      id: newProduct.id || `PROD-${Date.now().toString().slice(-5)}`,
      status: 'Published'
    };
    const updated = [prodWithId, ...currentProducts];
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.PRODUCTS, updated);
    addToast(`New product "${newProduct.name}" published to Buyer Marketplace!`, 'success');
    return prodWithId;
  };

  // 7. File Buyer Quality Complaint (F15, F25)
  // If Scenario A: Automatically revokes FPO tag on that product (Flow F15)
  const fileComplaint = (complaintData) => {
    const complaintId = `CMP-${Date.now().toString().slice(-4)}`;
    const currentComplaints = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.COMPLAINTS, []);
    const currentProducts = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.PRODUCTS, []);

    const newComplaint = {
      ...complaintData,
      id: complaintId,
      createdAt: new Date().toISOString(),
      status: 'Under Investigation'
    };

    let updatedProducts = currentProducts;
    if (complaintData.scenario === 'A' && complaintData.productId) {
      // Auto revoke FPO tag per Flow F15
      updatedProducts = currentProducts.map(p => {
        if (p.id === complaintData.productId) {
          return { ...p, fpoTag: false, tagRevokedDueToComplaint: true };
        }
        return p;
      });
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.PRODUCTS, updatedProducts);
      addToast(`Complaint filed. FPO endorsement tag revoked for ${complaintData.productName} per Flow F15.`, 'warning');
    } else {
      addToast(`Complaint ${complaintId} logged for FPO inspection.`, 'info');
    }

    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.COMPLAINTS, [newComplaint, ...currentComplaints]);
    return newComplaint;
  };

  // 8. Update Decisions (C01–C15)
  const updateDecision = (key, value) => {
    const currentDecisions = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.DECISIONS, {});
    const updated = {
      ...currentDecisions,
      [key]: { ...currentDecisions[key], value }
    };
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.DECISIONS, updated);
    addToast(`Decision ${key} updated successfully`, 'success');
  };

  // 9. Cart Operations
  const addToCart = (product, quantity = 1) => {
    const qty = Math.max(1, Number(quantity));
    if (qty > product.availableQuantity) {
      addToast(`Cannot add ${qty} ${product.unit}. Only ${product.availableQuantity} available!`, 'error');
      return false;
    }

    const currentCart = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.CART, []);
    const existingIndex = currentCart.findIndex(item => item.product.id === product.id);

    let updatedCart;
    if (existingIndex > -1) {
      const newQty = currentCart[existingIndex].quantity + qty;
      if (newQty > product.availableQuantity) {
        addToast(`Exceeds available stock (${product.availableQuantity} ${product.unit})`, 'warning');
        return false;
      }
      updatedCart = currentCart.map((item, idx) =>
        idx === existingIndex ? { ...item, quantity: newQty } : item
      );
      addToast(`Updated ${product.name} quantity to ${newQty}`);
    } else {
      updatedCart = [...currentCart, { product, quantity: qty }];
      addToast(`Added ${product.name} to cart`);
    }

    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.CART, updatedCart);
    setCart(updatedCart);
    return true;
  };

  const updateCartQty = (productId, quantity) => {
    const currentCart = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.CART, []);
    const qty = Number(quantity);
    if (qty <= 0) {
      removeFromCart(productId);
      return;
    }
    const updatedCart = currentCart.map(item =>
      item.product.id === productId ? { ...item, quantity: qty } : item
    );
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.CART, updatedCart);
    setCart(updatedCart);
  };

  const removeFromCart = (productId) => {
    const currentCart = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.CART, []);
    const updatedCart = currentCart.filter(item => item.product.id !== productId);
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.CART, updatedCart);
    setCart(updatedCart);
    addToast('Item removed from cart', 'info');
  };

  const clearCart = () => {
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.CART, []);
    setCart([]);
  };

  // 10. Wishlist Operations
  const toggleWishlist = (product) => {
    const currentWishlist = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.WISHLIST, []);
    const exists = currentWishlist.some(p => p.id === product.id);
    let updated;
    if (exists) {
      updated = currentWishlist.filter(p => p.id !== product.id);
      addToast(`Removed from wishlist`, 'info');
    } else {
      updated = [...currentWishlist, product];
      addToast(`Added to wishlist!`, 'success');
    }
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.WISHLIST, updated);
    setWishlist(updated);
  };

  // 11. Auth actions
  const loginAgent = (email, role) => {
    const staff = demoStaffUsers.find(u => u.email === email) || {
      id: `USR-${Date.now()}`,
      name: email.split('@')[0],
      role: role || 'Super Admin',
      email
    };
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.AGENT_AUTH, staff);
    setAgentUser(staff);
    addToast(`Signed in as ${staff.role} (${staff.name})`, 'success');
    return staff;
  };

  const logoutAgent = () => {
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.AGENT_AUTH, null);
    setAgentUser(null);
    addToast('Agent signed out', 'info');
  };

  const loginBuyer = (email) => {
    const buyer = {
      id: 'BUYER-001',
      name: email === 'buyer@example.com' ? 'K. Saravanan (Aarogya Natural Stores)' : email.split('@')[0],
      email,
      phone: '+91 98432 55410',
      type: 'Wholesale / Retail Buyer'
    };
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.BUYER_AUTH, buyer);
    setBuyerUser(buyer);
    addToast(`Welcome back, ${buyer.name}!`, 'success');
    return buyer;
  };

  const logoutBuyer = () => {
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.BUYER_AUTH, null);
    setBuyerUser(null);
    addToast('Buyer signed out', 'info');
  };

  const resetAllData = () => {
    unifiedStorageService.resetAll();
    reloadFromStorage();
    addToast('Platform reset to default initial demo seeds', 'info');
  };

  return (
    <UnifiedDataContext.Provider
      value={{
        // Data models
        products,
        orders,
        suppliers,
        offers,
        qcRecords,
        challans,
        invoices,
        complaints,
        ledger,
        fpoProfile,
        decisions,
        categories,
        cart,
        wishlist,
        agentUser,
        buyerUser,
        toasts,

        // Actions
        placeBuyerOrder,
        addManualOrder,
        verifyOrderPayment,
        generateDeliveryChallan,
        updateProduct,
        addProduct,
        fileComplaint,
        updateDecision,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        toggleWishlist,
        loginAgent,
        logoutAgent,
        loginBuyer,
        logoutBuyer,
        addToast,
        removeToast,
        resetAllData,
        reloadFromStorage
      }}
    >
      {children}
    </UnifiedDataContext.Provider>
  );
};

export const useUnifiedData = () => {
  const context = useContext(UnifiedDataContext);
  if (!context) {
    throw new Error('useUnifiedData must be used within a UnifiedDataProvider');
  }
  return context;
};

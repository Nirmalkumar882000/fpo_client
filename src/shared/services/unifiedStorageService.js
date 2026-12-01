// Unified Storage Service: The Single Source of Truth for both Agent & Buyer portals
// Operates on the same origin (localhost:5173), providing instant reactive data sync.

import {
  initialFpoProfile,
  demoStaffUsers,
  demoBuyerUser,
  initialSuppliers,
  initialProducts,
  initialOrders,
  initialDecisions,
  initialOffers,
  initialInventory,
  initialQcRecords,
  initialClients
} from '../data/initialData';

export const UNIFIED_STORAGE_KEYS = {
  PRODUCTS: 'vb_platform_products',
  ORDERS: 'vb_platform_orders',
  SUPPLIERS: 'vb_platform_suppliers',
  CLIENTS: 'vb_platform_clients',
  OFFERS: 'vb_platform_offers',
  QC_RECORDS: 'vb_platform_qc_records',
  INVENTORY: 'vb_platform_inventory',
  CHALLANS: 'vb_platform_challans',
  INVOICES: 'vb_platform_invoices',
  COMPLAINTS: 'vb_platform_complaints',
  LEDGER: 'vb_platform_ledger',
  PROFILE: 'vb_platform_profile',
  DECISIONS: 'vb_platform_decisions',
  CART: 'vb_platform_cart',
  WISHLIST: 'vb_platform_wishlist',
  AGENT_AUTH: 'vb_platform_auth_agent',
  BUYER_AUTH: 'vb_platform_auth_buyer'
};

const SYNC_EVENT_NAME = 'velaan_platform_sync';

export const unifiedStorageService = {
  // Generic getters and setters
  get: (key, defaultValue = null) => {
    try {
      const item = localStorage.getItem(key);
      if (item === null) return defaultValue;
      return JSON.parse(item);
    } catch (e) {
      console.error(`Error reading ${key} from localStorage:`, e);
      return defaultValue;
    }
  },

  set: (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      // Dispatch both custom event and storage event trigger
      window.dispatchEvent(new CustomEvent(SYNC_EVENT_NAME, { detail: { key, value } }));
      window.dispatchEvent(new CustomEvent('velaan_storage_update', { detail: { key } }));
      window.dispatchEvent(new CustomEvent('velaan_buyer_storage_update', { detail: { key } }));
    } catch (e) {
      console.error(`Error writing ${key} to localStorage:`, e);
    }
  },

  // Initialize all databases with demo seeds if not present
  initialize: () => {
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.PRODUCTS)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.PRODUCTS, initialProducts);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.ORDERS)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.ORDERS, initialOrders);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.SUPPLIERS)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.SUPPLIERS, initialSuppliers);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.CLIENTS)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.CLIENTS, initialClients);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.PROFILE)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.PROFILE, initialFpoProfile);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.DECISIONS)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.DECISIONS, initialDecisions);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.OFFERS)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.OFFERS, initialOffers);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.QC_RECORDS)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.QC_RECORDS, initialQcRecords);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.INVENTORY)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.INVENTORY, initialInventory);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.CHALLANS)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.CHALLANS, [
        {
          id: "DC-VB-2026-0042",
          orderId: "VB-ORD-9022",
          date: "2026-11-24",
          vehicleNo: "TN 38 BS 9104",
          driverName: "K. Rangarajan",
          driverPhone: "+91 97890 44102",
          items: [{ name: "Pollachi GI Sweet Tender Coconut (Chowghat Orange)", quantity: 50, unit: "Piece" }],
          status: "Delivered"
        }
      ]);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.INVOICES)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.INVOICES, [
        {
          id: "INV-VB-2026-0038",
          orderId: "VB-ORD-9022",
          date: "2026-11-24",
          buyerName: "Coimbatore Organic Co-operative",
          subtotal: 2500,
          gstAmount: 125,
          deliveryFee: 250,
          totalAmount: 2875,
          status: "Paid"
        }
      ]);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.COMPLAINTS)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.COMPLAINTS, []);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.LEDGER)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.LEDGER, [
        {
          id: "TXN-8810",
          date: "2026-11-24",
          type: "FPO Commission Realized",
          scenario: "A",
          amount: 2000,
          orderId: "VB-ORD-9021",
          status: "Settled"
        }
      ]);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.CART)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.CART, []);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.WISHLIST)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.WISHLIST, []);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.BUYER_AUTH)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.BUYER_AUTH, {
        user: demoBuyerUser,
        isAuthenticated: true,
        loginTime: new Date().toISOString()
      });
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.AGENT_AUTH)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.AGENT_AUTH, {
        user: demoStaffUsers[0],
        isAuthenticated: true,
        loginTime: new Date().toISOString()
      });
    }
  },

  // Reset entire platform back to default demo state
  resetAll: () => {
    Object.values(UNIFIED_STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
    localStorage.removeItem('vb_platform_qc');
    localStorage.removeItem('vb_platform_deliveries');
    localStorage.removeItem('vb_platform_ledgers');
    localStorage.removeItem('vb_platform_users');
    localStorage.removeItem('vb_platform_agent_users');
    localStorage.removeItem('vb_platform_buyer_users');
    unifiedStorageService.initialize();
    window.dispatchEvent(new CustomEvent(SYNC_EVENT_NAME, { detail: { key: 'ALL' } }));
    window.dispatchEvent(new CustomEvent('velaan_storage_update', { detail: { key: 'ALL' } }));
    window.dispatchEvent(new CustomEvent('velaan_buyer_storage_update', { detail: { key: 'ALL' } }));
    window.dispatchEvent(new Event('storage'));
  }
};

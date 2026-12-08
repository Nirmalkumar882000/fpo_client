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
const CATALOGUE_MASTER_FLAG = 'vb_catalogue_master_v2';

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
      const serialized = JSON.stringify(value);
      // Skip no-op writes so sync listeners don't re-trigger each other endlessly.
      if (localStorage.getItem(key) === serialized) return;
      localStorage.setItem(key, serialized);
      // Dispatch both custom event and storage event trigger
      window.dispatchEvent(new CustomEvent(SYNC_EVENT_NAME, { detail: { key, value } }));
      window.dispatchEvent(new CustomEvent('velaan_storage_update', { detail: { key } }));
      window.dispatchEvent(new CustomEvent('velaan_buyer_storage_update', { detail: { key } }));
    } catch (e) {
      console.error(`Error writing ${key} to localStorage:`, e);
    }
  },

  // Initialize clean empty transactional stores (keeping FPO profile, settings & auth accounts)
  initialize: () => {
    if (!localStorage.getItem('vb_clean_data_v1')) {
      localStorage.setItem('vb_clean_data_v1', '1');
      Object.values(UNIFIED_STORAGE_KEYS).forEach(k => {
        if (k !== UNIFIED_STORAGE_KEYS.PROFILE && k !== UNIFIED_STORAGE_KEYS.DECISIONS && k !== UNIFIED_STORAGE_KEYS.BUYER_AUTH && k !== UNIFIED_STORAGE_KEYS.AGENT_AUTH) {
          localStorage.removeItem(k);
        }
      });
      localStorage.removeItem('vb_platform_qc');
      localStorage.removeItem('vb_platform_deliveries');
      localStorage.removeItem('vb_platform_ledgers');
      localStorage.removeItem('vb_platform_discounts');
      localStorage.removeItem('vb_platform_stock_requests');
      localStorage.removeItem('vb_platform_wholesale_rfqs');
      localStorage.removeItem('vb_platform_notifications');
    }

    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.PRODUCTS)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.PRODUCTS, initialProducts);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.ORDERS)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.ORDERS, []);
    }
    if (!localStorage.getItem('vb_default_suppliers_v1')) {
      localStorage.setItem('vb_default_suppliers_v1', '1');
      const currSups = unifiedStorageService.get(UNIFIED_STORAGE_KEYS.SUPPLIERS, []);
      if (!Array.isArray(currSups) || currSups.length === 0) {
        unifiedStorageService.set(UNIFIED_STORAGE_KEYS.SUPPLIERS, initialSuppliers);
      }
    }

    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.SUPPLIERS)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.SUPPLIERS, initialSuppliers);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.CLIENTS)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.CLIENTS, []);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.PROFILE)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.PROFILE, initialFpoProfile);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.DECISIONS)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.DECISIONS, initialDecisions);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.OFFERS)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.OFFERS, []);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.QC_RECORDS)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.QC_RECORDS, []);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.INVENTORY)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.INVENTORY, []);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.CHALLANS)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.CHALLANS, []);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.INVOICES)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.INVOICES, []);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.COMPLAINTS)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.COMPLAINTS, []);
    }
    if (!localStorage.getItem(UNIFIED_STORAGE_KEYS.LEDGER)) {
      unifiedStorageService.set(UNIFIED_STORAGE_KEYS.LEDGER, []);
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

  // One-time migration to the Product Catalogue master.
  // Old builds stored one product per supplier offer (duplicate names, hard-coded
  // palm list, mismatched prices). Replace that legacy dummy data with the new
  // linked demo set where catalogue, offers, inventory and orders share product ids.
  ensureCatalogueMaster: () => {
    if (typeof window === 'undefined') return;
    if (localStorage.getItem(CATALOGUE_MASTER_FLAG)) return;
    unifiedStorageService.seedDemoData();
    localStorage.setItem(CATALOGUE_MASTER_FLAG, '1');
  },

  // Seed full demo dataset across Agent & Buyer portals on demand
  seedDemoData: () => {
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.PRODUCTS, initialProducts);
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.ORDERS, initialOrders);
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.SUPPLIERS, initialSuppliers);
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.CLIENTS, initialClients);
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.PROFILE, initialFpoProfile);
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.DECISIONS, initialDecisions);
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.OFFERS, initialOffers);
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.QC_RECORDS, initialQcRecords);
    localStorage.setItem('vb_platform_qc', JSON.stringify(initialQcRecords));
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.INVENTORY, initialInventory);
    const sampleChallans = [
      {
        id: 'DC-VB-2026-0042',
        orderId: 'VB-ORD-9022',
        date: '2026-12-04',
        vehicleNo: 'TN 38 BS 9104',
        driverName: 'K. Rangarajan',
        driverPhone: '+91 97890 44102',
        items: [{ productId: 'CAT-005', name: 'Pollachi Tender Coconut', quantity: 50, unit: 'Piece' }],
        status: 'Delivered'
      }
    ];
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.CHALLANS, sampleChallans);
    localStorage.setItem('vb_platform_deliveries', JSON.stringify(sampleChallans));
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.INVOICES, [
      {
        id: 'INV-VB-2026-0038',
        orderId: 'VB-ORD-9022',
        date: '2026-12-04',
        buyerName: 'Coimbatore Organic Co-operative',
        subtotal: 2500,
        gstAmount: 125,
        deliveryFee: 250,
        totalAmount: 2875,
        status: 'Paid'
      }
    ]);
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.COMPLAINTS, []);
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.CART, []);
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.WISHLIST, []);
    localStorage.setItem('vb_platform_ledgers', JSON.stringify({ supplierLedger: [], fpoCommissionLedger: [] }));
    localStorage.setItem('vb_platform_stock_requests', JSON.stringify([]));
    localStorage.setItem('vb_platform_wholesale_rfqs', JSON.stringify([]));
    unifiedStorageService.set(UNIFIED_STORAGE_KEYS.LEDGER, [
      {
        id: 'TXN-8810',
        date: '2026-11-24',
        type: 'FPO Commission Realized',
        scenario: 'A',
        amount: 2000,
        orderId: 'VB-ORD-9021',
        status: 'Settled'
      }
    ]);
    localStorage.setItem('vb_platform_discounts', JSON.stringify([
      { id: 'DISC-01', code: 'FARMDIRECT10', description: '10% Instant Discount on Farm Fresh Produce', type: 'PERCENT', value: 10, maxDiscount: 500, minOrder: 0, scope: 'All Buyers', isActive: true, expiryDate: '2026-12-31' },
      { id: 'DISC-02', code: 'VELAAN100', description: 'Flat ₹100 OFF on Orders Above ₹1,000', type: 'FLAT', value: 100, maxDiscount: 100, minOrder: 1000, scope: 'All Buyers', isActive: true, expiryDate: '2026-12-31' },
      { id: 'DISC-03', code: 'PALMYRA20', description: '20% Special Discount on Palmyra Heritage', type: 'PERCENT', value: 20, maxDiscount: 1000, minOrder: 500, scope: 'Category: Palmyra Products', isActive: true, expiryDate: '2026-12-31' },
      { id: 'DISC-04', code: 'WHOLESALE5', description: '5% Extra B2B Wholesale Bulk Discount', type: 'PERCENT', value: 5, maxDiscount: 2500, minOrder: 2500, scope: 'Wholesale B2B Only', isActive: true, expiryDate: '2026-12-31' }
    ]));
    window.dispatchEvent(new CustomEvent(SYNC_EVENT_NAME, { detail: { key: 'ALL' } }));
    window.dispatchEvent(new CustomEvent('velaan_storage_update', { detail: { key: 'ALL' } }));
    window.dispatchEvent(new CustomEvent('velaan_buyer_storage_update', { detail: { key: 'ALL' } }));
    window.dispatchEvent(new Event('storage'));
  },

  // Clear all transactional dummy/demo data back to clean empty state
  clearAllData: () => {
    [
      UNIFIED_STORAGE_KEYS.PRODUCTS,
      UNIFIED_STORAGE_KEYS.ORDERS,
      UNIFIED_STORAGE_KEYS.SUPPLIERS,
      UNIFIED_STORAGE_KEYS.CLIENTS,
      UNIFIED_STORAGE_KEYS.OFFERS,
      UNIFIED_STORAGE_KEYS.QC_RECORDS,
      UNIFIED_STORAGE_KEYS.INVENTORY,
      UNIFIED_STORAGE_KEYS.CHALLANS,
      UNIFIED_STORAGE_KEYS.INVOICES,
      UNIFIED_STORAGE_KEYS.COMPLAINTS,
      UNIFIED_STORAGE_KEYS.LEDGER,
      UNIFIED_STORAGE_KEYS.CART,
      UNIFIED_STORAGE_KEYS.WISHLIST
    ].forEach(k => unifiedStorageService.set(k, []));
    localStorage.setItem('vb_platform_qc', JSON.stringify([]));
    localStorage.setItem('vb_platform_deliveries', JSON.stringify([]));
    localStorage.setItem('vb_platform_ledgers', JSON.stringify({ supplierLedger: [], fpoCommissionLedger: [] }));
    localStorage.setItem('vb_platform_discounts', JSON.stringify([]));
    localStorage.setItem('vb_platform_stock_requests', JSON.stringify([]));
    localStorage.setItem('vb_platform_wholesale_rfqs', JSON.stringify([]));
    localStorage.setItem('vb_platform_notifications', JSON.stringify([]));
    window.dispatchEvent(new CustomEvent(SYNC_EVENT_NAME, { detail: { key: 'ALL' } }));
    window.dispatchEvent(new CustomEvent('velaan_storage_update', { detail: { key: 'ALL' } }));
    window.dispatchEvent(new CustomEvent('velaan_buyer_storage_update', { detail: { key: 'ALL' } }));
    window.dispatchEvent(new Event('storage'));
  },

  // Reset entire platform back to default state (clean)
  resetAll: () => {
    unifiedStorageService.clearAllData();
  }
};

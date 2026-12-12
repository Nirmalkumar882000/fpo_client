import {
  initialFpoProfile,
  initialUsers,
  initialOpenDecisionsSettings
} from '../data/initialData';
import { buildDemoCommLog } from '../data/demoCommLog';

export const STORAGE_KEYS = {
  AUTH: 'vb_platform_auth_agent',
  USERS: 'vb_platform_agent_users',
  FPO: 'vb_platform_fpo',
  SUPPLIERS: 'vb_platform_suppliers',
  CLIENTS: 'vb_platform_clients',
  PRODUCTS: 'vb_platform_products',
  OFFERS: 'vb_platform_offers',
  QC: 'vb_platform_qc',
  INVENTORY: 'vb_platform_inventory',
  ORDERS: 'vb_platform_orders',
  PAYMENTS: 'vb_platform_payments',
  DELIVERIES: 'vb_platform_deliveries',
  INVOICES: 'vb_platform_invoices',
  COMPLAINTS: 'vb_platform_complaints',
  LEDGERS: 'vb_platform_ledgers',
  SETTINGS: 'vb_platform_settings',
  NOTIFICATIONS: 'vb_platform_notifications',
  COMM_LOG: 'vb_platform_comm_log',
  STOCK_REQUESTS: 'vb_platform_stock_requests',
  WHOLESALE_RFQS: 'vb_platform_wholesale_rfqs',
  DISCOUNTS: 'vb_platform_discounts',
  LAST_SYNC: 'vb_platform_last_sync'
};

class StorageService {
  constructor() {
    this.init();
  }

  init() {
    if (typeof window === 'undefined') return;

    if (!localStorage.getItem(STORAGE_KEYS.FPO)) {
      this.resetDemoData();
    } else if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(initialUsers));
    }
  }

  getData(key) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error(`Error reading ${key} from LocalStorage:`, e);
      return null;
    }
  }

  setData(key, value) {
    try {
      const serialized = JSON.stringify(value);
      // No-op writes must not broadcast sync events, otherwise listeners that
      // re-read and re-save data can trigger each other in an endless loop.
      if (localStorage.getItem(key) === serialized) return true;
      localStorage.setItem(key, serialized);
      window.dispatchEvent(new CustomEvent('velaan_storage_update', { detail: { key } }));
      window.dispatchEvent(new CustomEvent('velaan_buyer_storage_update', { detail: { key } }));
      return true;
    } catch (e) {
      console.error(`Error writing ${key} to LocalStorage:`, e);
      return false;
    }
  }

  addRecord(key, record) {
    const records = this.getData(key) || [];
    const newRecord = {
      ...record,
      id: record.id || `REC-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: new Date().toISOString()
    };
    records.unshift(newRecord);
    this.setData(key, records);
    return newRecord;
  }

  updateRecord(key, id, updates) {
    const records = this.getData(key) || [];
    const index = records.findIndex(r => r.id === id);
    if (index !== -1) {
      records[index] = {
        ...records[index],
        ...updates,
        updatedAt: new Date().toISOString()
      };
      this.setData(key, records);
      return records[index];
    }
    return null;
  }

  deleteRecord(key, id) {
    const records = this.getData(key) || [];
    const filtered = records.filter(r => r.id !== id);
    this.setData(key, filtered);
    return true;
  }

  resetDemoData() {
    try {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(initialUsers));
      localStorage.setItem(STORAGE_KEYS.FPO, JSON.stringify(initialFpoProfile));
      localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.OFFERS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.QC, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.DELIVERIES, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.COMPLAINTS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.LEDGERS, JSON.stringify({ supplierLedger: [], fpoCommissionLedger: [] }));
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(initialOpenDecisionsSettings));
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.COMM_LOG, JSON.stringify(buildDemoCommLog()));
      localStorage.setItem('vb_platform_comm_log_demo_seeded', '1');
      localStorage.setItem(STORAGE_KEYS.STOCK_REQUESTS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.WHOLESALE_RFQS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.DISCOUNTS, JSON.stringify([]));
      
      // Default logged in user: Admin
      localStorage.setItem(STORAGE_KEYS.AUTH, JSON.stringify({
        user: initialUsers[0],
        isAuthenticated: true,
        loginTime: new Date().toISOString()
      }));

      window.dispatchEvent(new CustomEvent('velaan_storage_update', { detail: { key: 'ALL' } }));
      return true;
    } catch (e) {
      console.error('Error resetting demo data:', e);
      return false;
    }
  }

  // Cross-portal export: Export published catalogue with scenarios and prices for Buyer Portal
  exportCatalogueForBuyer() {
    const products = this.getData(STORAGE_KEYS.PRODUCTS) || [];
    const fpo = this.getData(STORAGE_KEYS.FPO) || initialFpoProfile;
    
    // Only published products
    const published = products.filter(p => p.status === 'Published');

    const exportPayload = {
      exportType: 'VELAAN_BAY_PRODUCT_CATALOGUE',
      version: '1.0',
      exportedAt: new Date().toISOString(),
      fpoInfo: {
        id: fpo.id,
        name: fpo.name,
        contact: fpo.contactNumber,
        email: fpo.email,
        upiId: fpo.upiId,
        agentQrCode: fpo.agentQrCode
      },
      productCount: published.length,
      products: published.map(p => ({
        id: p.id,
        name: p.name,
        category: p.category,
        variety: p.variety,
        scenario: p.scenario, // Scenario A or B
        sellerName: p.scenario === 'Scenario A' ? p.sellerName : fpo.name,
        price: p.salesPrice,
        salesPrice: p.salesPrice,
        mrp: p.mrp ?? null,
        availableQuantity: p.availableQuantity,
        totalStock: p.totalStock,
        lockedQuantity: p.lockedQuantity,
        unit: p.unit,
        description: p.description,
        fpoTag: p.fpoTag,
        giTag: p.giTag,
        giDetails: p.giDetails || '',
        images: p.images || [],
        pickupAddress: p.pickupAddress || fpo.address,
        rating: p.rating || 4.8,
        reviewsCount: p.reviewsCount || 10
      }))
    };

    return exportPayload;
  }

  // Cross-portal import: Import orders placed by buyers from Buyer Portal
  importBuyerOrders(importedData) {
    if (!importedData || !Array.isArray(importedData.orders)) {
      throw new Error('Invalid orders export file format.');
    }

    const currentOrders = this.getData(STORAGE_KEYS.ORDERS) || [];
    const currentProducts = this.getData(STORAGE_KEYS.PRODUCTS) || [];
    const currentInventory = this.getData(STORAGE_KEYS.INVENTORY) || [];

    let importedCount = 0;
    const newOrders = [...currentOrders];

    importedData.orders.forEach(incomingOrder => {
      // Check if already exists
      const exists = newOrders.some(o => o.id === incomingOrder.id);
      if (!exists) {
        // Validate stock and lock
        incomingOrder.items?.forEach(item => {
          const product = currentProducts.find(p => p.id === item.productId);
          if (product) {
            // Lock stock
            product.lockedQuantity = (product.lockedQuantity || 0) + (item.quantity || 0);
            product.availableQuantity = Math.max(0, product.totalStock - product.lockedQuantity - (product.soldQuantity || 0));
          }

          // Update inventory ledger
          const invItem = currentInventory.find(inv => inv.productId === item.productId);
          if (invItem) {
            invItem.lockedQuantity = (invItem.lockedQuantity || 0) + (item.quantity || 0);
            invItem.availableQuantity = Math.max(0, invItem.totalStock - invItem.lockedQuantity - (invItem.soldQuantity || 0));
          }
        });

        // Set order initial status if not present
        if (!incomingOrder.orderStatus) {
          incomingOrder.orderStatus = incomingOrder.paymentStatus === 'Paid' ? 'Confirmed' : 'Pending';
        }

        newOrders.unshift(incomingOrder);
        importedCount++;
      }
    });

    this.setData(STORAGE_KEYS.ORDERS, newOrders);
    this.setData(STORAGE_KEYS.PRODUCTS, currentProducts);
    this.setData(STORAGE_KEYS.INVENTORY, currentInventory);

    return { success: true, count: importedCount, totalOrders: newOrders.length };
  }

  // Full Agent Portal Backup Export
  exportAllAgentData() {
    const backup = {};
    Object.values(STORAGE_KEYS).forEach(k => {
      backup[k] = this.getData(k);
    });
    return JSON.stringify(backup, null, 2);
  }

  // Full Agent Portal Backup Restore
  importAllAgentData(jsonString) {
    try {
      const data = JSON.parse(jsonString);
      Object.entries(data).forEach(([key, val]) => {
        if (val) {
          localStorage.setItem(key, JSON.stringify(val));
        }
      });
      window.dispatchEvent(new CustomEvent('velaan_storage_update', { detail: { key: 'ALL' } }));
      return { success: true };
    } catch (e) {
      console.error('Import failed:', e);
      return { success: false, error: e.message };
    }
  }
}

export const storageService = new StorageService();

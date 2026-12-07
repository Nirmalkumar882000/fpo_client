import {
  initialCategories,
  initialBuyerUser,
  initialBuyerOrders
} from '../data/dummyData';
import { initialProducts } from '../../shared/data/initialData';

export const BUYER_STORAGE_KEYS = {
  AUTH: 'vb_platform_auth_buyer',
  USERS: 'vb_platform_buyer_users',
  PRODUCTS: 'vb_platform_products',
  CART: 'vb_platform_cart',
  ORDERS: 'vb_platform_orders',
  PAYMENTS: 'vb_platform_payments',
  ADDRESSES: 'vb_platform_addresses',
  INVOICES: 'vb_platform_invoices',
  COMPLAINTS: 'vb_platform_complaints',
  WISHLIST: 'vb_platform_wishlist',
  STOCK_REQUESTS: 'vb_platform_stock_requests',
  WHOLESALE_RFQS: 'vb_platform_wholesale_rfqs',
  DISCOUNTS: 'vb_platform_discounts',
  NOTIFICATIONS: 'vb_platform_notifications',
  SETTINGS: 'vb_platform_settings',
  LAST_CATALOGUE_IMPORT: 'vb_platform_last_catalogue_import'
};

class BuyerStorageService {
  constructor() {
    this.init();
  }

  init() {
    if (typeof window === 'undefined') return;

    if (!localStorage.getItem(BUYER_STORAGE_KEYS.PRODUCTS)) {
      this.resetBuyerDemoData();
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
      // Skip no-op writes so sync listeners don't re-trigger each other endlessly.
      if (localStorage.getItem(key) === serialized) return true;
      localStorage.setItem(key, serialized);
      window.dispatchEvent(new CustomEvent('velaan_buyer_storage_update', { detail: { key } }));
      window.dispatchEvent(new CustomEvent('velaan_storage_update', { detail: { key } }));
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

  resetBuyerDemoData() {
    try {
      localStorage.setItem(BUYER_STORAGE_KEYS.USERS, JSON.stringify([initialBuyerUser]));
      localStorage.setItem(BUYER_STORAGE_KEYS.PRODUCTS, JSON.stringify([]));
      localStorage.setItem(BUYER_STORAGE_KEYS.CART, JSON.stringify([]));
      localStorage.setItem(BUYER_STORAGE_KEYS.ORDERS, JSON.stringify([]));
      localStorage.setItem(BUYER_STORAGE_KEYS.ADDRESSES, JSON.stringify(initialBuyerUser.addresses));
      localStorage.setItem(BUYER_STORAGE_KEYS.WISHLIST, JSON.stringify([]));
      localStorage.setItem(BUYER_STORAGE_KEYS.COMPLAINTS, JSON.stringify([]));
      localStorage.setItem(BUYER_STORAGE_KEYS.INVOICES, JSON.stringify([]));
      localStorage.setItem(BUYER_STORAGE_KEYS.STOCK_REQUESTS, JSON.stringify([]));
      localStorage.setItem(BUYER_STORAGE_KEYS.WHOLESALE_RFQS, JSON.stringify([]));
      localStorage.setItem(BUYER_STORAGE_KEYS.DISCOUNTS, JSON.stringify([]));

      // Default auth
      localStorage.setItem(BUYER_STORAGE_KEYS.AUTH, JSON.stringify({
        user: initialBuyerUser,
        isAuthenticated: true,
        loginTime: new Date().toISOString()
      }));

      window.dispatchEvent(new CustomEvent('velaan_buyer_storage_update', { detail: { key: 'ALL' } }));
      return true;
    } catch (e) {
      console.error('Error resetting buyer demo data:', e);
      return false;
    }
  }

  // Cross-portal import: Import Catalogue JSON exported from Agent Portal
  importCatalogueFromAgent(importedPayload) {
    if (!importedPayload || !Array.isArray(importedPayload.products)) {
      throw new Error('Invalid product catalogue format. Missing products array.');
    }

    // Merge or replace products
    const currentProducts = this.getData(BUYER_STORAGE_KEYS.PRODUCTS) || [];
    let updatedCount = 0;
    let addedCount = 0;

    const merged = [...currentProducts];

    importedPayload.products.forEach(incoming => {
      const existingIdx = merged.findIndex(p => p.id === incoming.id);
      if (existingIdx !== -1) {
        merged[existingIdx] = {
          ...merged[existingIdx],
          ...incoming
        };
        updatedCount++;
      } else {
        merged.unshift({
          ...incoming,
          minOrderQty: 1,
          maxOrderQty: incoming.availableQuantity || 50,
          status: 'Published',
          isFeatured: false
        });
        addedCount++;
      }
    });

    this.setData(BUYER_STORAGE_KEYS.PRODUCTS, merged);
    this.setData(BUYER_STORAGE_KEYS.LAST_CATALOGUE_IMPORT, {
      date: new Date().toISOString(),
      source: importedPayload.fpoInfo?.name || 'Velaan Bay Agent Portal',
      count: importedPayload.products.length,
      added: addedCount,
      updated: updatedCount
    });

    return { success: true, added: addedCount, updated: updatedCount, total: merged.length };
  }

  // Cross-portal export: Export Buyer Orders JSON for Agent Portal to import
  exportOrdersForAgent() {
    const orders = this.getData(BUYER_STORAGE_KEYS.ORDERS) || [];
    const user = this.getData(BUYER_STORAGE_KEYS.AUTH)?.user || initialBuyerUser;

    const payload = {
      exportType: 'VELAAN_BAY_BUYER_ORDERS',
      version: '1.0',
      exportedAt: new Date().toISOString(),
      buyerSummary: {
        buyerId: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone
      },
      orderCount: orders.length,
      orders: orders.map(o => ({
        id: o.id,
        date: o.date,
        buyer: {
          name: o.buyer?.name || user.name,
          phone: o.buyer?.phone || user.phone,
          email: o.buyer?.email || user.email,
          address: o.deliveryAddress || user.addresses?.[0]?.address || 'Madurai, Tamil Nadu',
          district: o.buyer?.district || 'Madurai',
          pincode: o.buyer?.pincode || '625001'
        },
        scenario: o.scenario,
        items: o.items,
        itemsSubtotal: o.itemsSubtotal,
        deliveryMode: o.deliveryMode,
        deliveryCharges: o.deliveryCharges,
        grandTotal: o.grandTotal,
        paymentMode: o.paymentMode,
        paymentStatus: o.paymentStatus,
        transactionId: o.transactionId || '',
        paymentProofUrl: o.paymentProofUrl || '',
        orderStatus: o.orderStatus || 'Pending',
        stockLocked: true,
        stockReduced: false
      }))
    };

    return payload;
  }
}

export const buyerStorageService = new BuyerStorageService();

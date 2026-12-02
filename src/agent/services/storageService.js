import {
  initialFpoProfile,
  initialUsers,
  initialSuppliers,
  initialOffers,
  initialQcRecords,
  initialInventory,
  initialOrders,
  initialDeliveries,
  initialInvoices,
  initialComplaints,
  initialLedgers,
  initialOpenDecisionsSettings
} from '../data/initialData';
import { initialProducts } from '../../shared/data/initialData';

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
      localStorage.setItem(key, JSON.stringify(value));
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
      localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(initialSuppliers));
      localStorage.setItem(STORAGE_KEYS.OFFERS, JSON.stringify(initialOffers));
      localStorage.setItem(STORAGE_KEYS.QC, JSON.stringify(initialQcRecords));
      localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(initialInventory));
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(initialProducts));
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(initialOrders));
      localStorage.setItem(STORAGE_KEYS.DELIVERIES, JSON.stringify(initialDeliveries));
      localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(initialInvoices));
      localStorage.setItem(STORAGE_KEYS.COMPLAINTS, JSON.stringify(initialComplaints));
      localStorage.setItem(STORAGE_KEYS.LEDGERS, JSON.stringify(initialLedgers));
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(initialOpenDecisionsSettings));
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify([
        {
          id: 'MSG-DEMO-01',
          timestamp: new Date().toISOString(),
          channel: 'Notify Me Request (C12)',
          recipientRole: 'FPO Agent',
          recipientName: 'Aarogya Natural Stores',
          recipientPhone: '+91 98432 55410',
          message: 'Buyer Restock Ask (REQ-4102): Aarogya Natural Stores asked "Notify Me" for 30 Box of "Handwoven Palmyra Leaf Storage Baskets (Set of 3)" via WhatsApp Web.',
          flowTag: 'C12 Buyer Notify Me',
          entityId: 'REQ-4102',
          productId: 'PROD-B03',
          route: '/agent/inventory?tab=requests',
          buyerRoute: '/buyer/product/PROD-B03',
          isReadByAgent: false,
          isReadByBuyer: true,
          status: 'Received'
        },
        {
          id: 'MSG-DEMO-02',
          timestamp: new Date().toISOString(),
          channel: 'Wholesale RFQ',
          recipientRole: 'FPO Agent',
          recipientName: 'Annapoorna Heritage Foods',
          recipientPhone: '+91 98421 99120',
          message: 'New Wholesale Bulk RFQ (RFQ-8012): Annapoorna Heritage Foods submitted 2 bulk line items (Est. ₹45,200).',
          flowTag: 'Wholesale B2B RFQ',
          entityId: 'RFQ-8012',
          route: '/agent/wholesale',
          buyerRoute: '/buyer/wholesale',
          isReadByAgent: false,
          isReadByBuyer: true,
          status: 'Received'
        }
      ]));
      localStorage.setItem(STORAGE_KEYS.STOCK_REQUESTS, JSON.stringify([
        {
          id: 'REQ-4102',
          productId: 'PROD-B03',
          productName: 'Handwoven Palmyra Leaf Storage Baskets (Set of 3)',
          category: 'Palmyra Products',
          scenario: 'Scenario B',
          unit: 'Box',
          unitPrice: 350,
          supplierId: 'SUP-001',
          supplierName: 'Velaan Bay Central Warehouse',
          clientId: 'CLI-001',
          buyerName: 'K. Saravanan',
          buyerBusinessName: 'Aarogya Natural Stores',
          buyerPhone: '+91 98432 55410',
          buyerEmail: 'saravanan@aarogyanaturals.in',
          requestedQuantity: 30,
          preferredChannel: 'WhatsApp Web',
          notes: 'Need 30 gift boxes for Pongal organic hamper.',
          status: 'Pending',
          requestedAt: new Date().toISOString()
        }
      ]));
      localStorage.setItem(STORAGE_KEYS.WHOLESALE_RFQS, JSON.stringify([
        {
          id: 'RFQ-8012',
          clientId: 'CLI-003',
          buyerName: 'M. Rajendran',
          buyerBusinessName: 'Annapoorna Heritage Foods',
          buyerPhone: '+91 98421 99120',
          buyerEmail: 'procurement@annapoornaheritage.com',
          buyerGstNumber: '33AABCA9918K1ZX',
          poNumber: 'PO-2026-8012',
          deliveryMode: 'Courier Delivery',
          deliveryCharges: 350,
          estimatedSubtotal: 44850,
          gstRate: 0,
          gstAmount: 0,
          estimatedGrandTotal: 45200,
          notes: 'Bulk order for Udangudi Karupatti & Erode Finger Turmeric.',
          status: 'Pending Agent Review',
          createdAt: new Date().toISOString(),
          items: [
            { productId: 'PROD-A01', productName: 'Traditional Udangudi Karupatti (Palm Jaggery)', scenario: 'Scenario A', sellerName: 'C. Shanmugasundaram', unit: 'KG', quantity: 100, baseUnitPrice: 380, unitPrice: 334, targetUnitPrice: 330, slabBadge: '12% Bulk Off' },
            { productId: 'PROD-B02', productName: 'Curcumin Rich Erode Finger Turmeric', scenario: 'Scenario B', sellerName: 'Velaan Bay Central Warehouse', unit: 'KG', quantity: 60, baseUnitPrice: 195, unitPrice: 179, targetUnitPrice: 175, slabBadge: '8% Wholesale' }
          ]
        }
      ]));
      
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

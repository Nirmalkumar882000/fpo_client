import React, { createContext, useContext, useState, useEffect } from 'react';
import { storageService, STORAGE_KEYS } from '../services/storageService';
import { buildDemoCommLog } from '../data/demoCommLog';
import { initialClients, initialSuppliers } from '../../shared/data/initialData';
import { findDuplicateProduct, cleanProductName } from '../../shared/data/productCatalogue';
import { sanitizeProduceCatalog } from '../../shared/utils/produceImageResolver';
import { calculateOrderGstSummary } from '../../shared/utils/gstCalculator';
import {
  getScenarioACommissionPercent,
  scenarioASupplierRate,
  DEFAULT_SCENARIO_A_COMMISSION_PERCENT
} from '../../shared/utils/commission';
import {
  applyLotsToProducts,
  deriveProductFromLots,
  lockLotStock,
  releaseLotStock,
  consumeLotStock,
  restockWarehouseLot,
  lotStockStatus,
  catalogueIdOf,
  isScenarioB
} from '../../shared/utils/inventoryStock';
import {
  buildScenarioAPayables,
  withPayoutStatus,
  canPaySupplier,
  isBuyerPaymentComplete,
  getSupplierDispatch,
  SUPPLIER_DISPATCH_STEPS
} from '../../shared/utils/supplierPayables';
import {
  buildOfferAgreedMessage,
  buildOfferRejectedMessage,
  buildQcNotificationMessage,
  buildComplaintNoticeMessage
} from '../../shared/utils/communicationService';

const loadAndHealAgentProducts = () => {
  // The Product Catalogue is the only source of products. An empty catalogue stays
  // empty (no silent re-seeding), so removed products never come back.
  const raw = storageService.getData(STORAGE_KEYS.PRODUCTS) || [];
  const res = sanitizeProduceCatalog(raw);
  const healed = Array.isArray(res) ? res : (res?.products || []);
  if (res?.wasModified) {
    storageService.setData(STORAGE_KEYS.PRODUCTS, healed);
  }
  // Stock & listing scenario always follow the inventory lots (Scenario A / B).
  const inventory = storageService.getData(STORAGE_KEYS.INVENTORY) || [];
  const fpo = storageService.getData(STORAGE_KEYS.FPO);
  return applyLotsToProducts(healed, inventory, fpo?.shortTitle || fpo?.name);
};

const AppContext = createContext(null);

// Automatically heals and repairs any order items with missing prices or generic names
export const ORDER_FULFILLED_STATUS = 'Order Fulfilled';
const LEGACY_FULFILLED_STATUS = 'DC Generated';

// One invoice per order: a Proforma Invoice is raised at checkout and is
// converted in place into the Tax Invoice when the order is fulfilled.
// Older data may hold two records for the same order (checkout + dispatch);
// collapse them, keeping the Tax Invoice and remembering the proforma number.
const sanitizeInvoicesList = (rawInvoices) => {
  if (!Array.isArray(rawInvoices)) return [];
  const byOrder = new Map();
  const result = [];
  let changed = false;

  rawInvoices.forEach(inv => {
    if (!inv || !inv.orderId) {
      result.push(inv);
      return;
    }
    const existingIdx = byOrder.get(inv.orderId);
    if (existingIdx === undefined) {
      byOrder.set(inv.orderId, result.length);
      result.push(inv);
      return;
    }
    changed = true;
    const kept = result[existingIdx];
    const isTax = (i) => i.invoiceType === 'Tax Invoice' || (!i.invoiceType && !!i.fpoDetails);
    const [primary, secondary] = isTax(inv) && !isTax(kept) ? [inv, kept] : [kept, inv];
    result[existingIdx] = {
      ...secondary,
      ...primary,
      invoiceType: primary.invoiceType || (isTax(primary) ? 'Tax Invoice' : 'Proforma Invoice'),
      proformaNumber: primary.proformaNumber || secondary.proformaNumber || secondary.invoiceNumber
    };
  });

  if (changed) {
    try {
      storageService.setData(STORAGE_KEYS.INVOICES, result);
    } catch (e) {
      console.warn('Could not auto-persist de-duplicated invoices', e);
    }
  }
  return result;
};

const sanitizeOrdersList = (rawOrders, allProducts = []) => {
  if (!Array.isArray(rawOrders)) return [];
  let needsUpdate = false;

  const sanitized = rawOrders.map(order => {
    if (!order || !Array.isArray(order.items)) return order;
    let itemsChanged = false;
    let runningSubtotal = 0;

    const sanitizedItems = order.items.map(item => {
      const matchedProd = (allProducts || []).find(p => p.id === (item.productId || item.id)) || {};
      const rawName = item.productName || item.name;
      const cleanName = (rawName && rawName !== 'Produce Item')
        ? rawName
        : (matchedProd.name || 'Pure Agricultural Produce');
      const cleanSeller = (item.supplierName && item.supplierName !== 'Velaan Bay FPO')
        ? item.supplierName
        : (item.sellerName || matchedProd.sellerName || matchedProd.supplierName || 'Velaan Bay Farmers Collective');
      const qty = Number(item.quantity) || 1;
      const unit = item.unit || matchedProd.unit || 'KG';

      let price = Number(
        item.unitPrice ?? item.price ?? (item.total && qty ? item.total / qty : 0) ?? (item.subtotal && qty ? item.subtotal / qty : 0)
      );
      if (!price || isNaN(price)) {
        price = Number(matchedProd.salesPrice || matchedProd.price || 100);
      }
      const itemSubtotal = Number(item.subtotal ?? item.total ?? (price * qty));
      runningSubtotal += itemSubtotal;

      if (!item.unitPrice || item.unitPrice !== price || item.productName === 'Produce Item' || !item.productName) {
        itemsChanged = true;
      }

      return {
        ...item,
        productId: item.productId || matchedProd.id || 'prod_gen',
        productName: cleanName,
        name: cleanName,
        supplierName: cleanSeller,
        sellerName: cleanSeller,
        quantity: qty,
        unit: unit,
        unitPrice: price,
        price: price,
        subtotal: itemSubtotal,
        total: itemSubtotal
      };
    });

    if (itemsChanged) {
      needsUpdate = true;
    }

    // Legacy status rename: 'DC Generated' -> 'Order Fulfilled'
    let orderStatus = order.orderStatus;
    let timeline = order.timeline;
    if (orderStatus === LEGACY_FULFILLED_STATUS) {
      orderStatus = ORDER_FULFILLED_STATUS;
      needsUpdate = true;
    }
    if (Array.isArray(timeline) && timeline.some(t => t?.status === LEGACY_FULFILLED_STATUS)) {
      timeline = timeline.map(t => (t?.status === LEGACY_FULFILLED_STATUS ? { ...t, status: ORDER_FULFILLED_STATUS } : t));
      needsUpdate = true;
    }

    return {
      ...order,
      orderStatus,
      timeline,
      items: sanitizedItems,
      itemsSubtotal: order.itemsSubtotal || runningSubtotal,
      grandTotal: order.grandTotal || (runningSubtotal + (order.deliveryCharges || 0))
    };
  });

  if (needsUpdate) {
    try {
      storageService.setData(STORAGE_KEYS.ORDERS, sanitized);
    } catch (e) {
      console.warn('Could not auto-persist sanitized orders', e);
    }
  }

  return sanitized;
};

// ---------- SMS / WhatsApp communication register ----------
const COMM_LOG_LIMIT = 2000;
const DUPLICATE_WINDOW_MS = 5000;

const isMessagingChannel = (channel = '') => /sms|whatsapp/i.test(String(channel));

const isSameDispatch = (a, b) =>
  a.channel === b.channel &&
  String(a.recipientPhone || '') === String(b.recipientPhone || '') &&
  a.message === b.message &&
  Math.abs(new Date(a.timestamp) - new Date(b.timestamp)) < DUPLICATE_WINDOW_MS;

const getCurrentAgentName = () => {
  const auth = storageService.getData(STORAGE_KEYS.AUTH);
  return auth?.user?.name || 'FPO Agent';
};

const toCommLogRecord = (entry, extra = {}) => ({
  id: entry.id,
  timestamp: entry.timestamp,
  channel: entry.channel,
  recipientRole: entry.recipientRole || 'Supplier',
  recipientName: entry.recipientName || '',
  recipientPhone: entry.recipientPhone || '',
  message: entry.message || '',
  flowTag: entry.flowTag || 'General',
  entityId: entry.entityId || '',
  route: entry.route || '',
  status: 'Sent',
  source: 'System',
  sentBy: 'FPO Agent',
  ...extra,
  statusHistory: [{ status: 'Sent', time: entry.timestamp, by: extra.sentBy || 'FPO Agent' }]
});

// First run: seed the register from SMS / WhatsApp entries already in the notification feed,
// then (once) add the demo records so the log is populated for demos.
const COMM_LOG_DEMO_FLAG = 'vb_platform_comm_log_demo_seeded';

const loadCommLog = () => {
  let records = storageService.getData(STORAGE_KEYS.COMM_LOG);
  if (!Array.isArray(records)) {
    records = (storageService.getData(STORAGE_KEYS.NOTIFICATIONS) || [])
      .filter(n => isMessagingChannel(n.channel))
      .map(n => toCommLogRecord(n, { source: 'Migrated' }));
  }
  if (!localStorage.getItem(COMM_LOG_DEMO_FLAG)) {
    const ids = new Set(records.map(r => r.id));
    records = [...records, ...buildDemoCommLog().filter(d => !ids.has(d.id))].sort(
      (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
    );
    localStorage.setItem(COMM_LOG_DEMO_FLAG, '1');
  }
  storageService.setData(STORAGE_KEYS.COMM_LOG, records);
  return records;
};

export const AppProvider = ({ children }) => {
  // State variables for all entities
  const [fpo, setFpo] = useState(() => storageService.getData(STORAGE_KEYS.FPO));
  const [suppliers, setSuppliers] = useState(() => {
    const existing = storageService.getData(STORAGE_KEYS.SUPPLIERS);
    if (Array.isArray(existing) && existing.length > 0) return existing;
    storageService.setData(STORAGE_KEYS.SUPPLIERS, initialSuppliers);
    return initialSuppliers;
  });
  const [clients, setClients] = useState(() => storageService.getData(STORAGE_KEYS.CLIENTS) || []);
  const [offers, setOffers] = useState(() => storageService.getData(STORAGE_KEYS.OFFERS) || []);
  const [qcRecords, setQcRecords] = useState(() => storageService.getData(STORAGE_KEYS.QC) || []);
  const [inventory, setInventory] = useState(() => storageService.getData(STORAGE_KEYS.INVENTORY) || []);
  const [products, setProducts] = useState(() => loadAndHealAgentProducts());
  const [orders, setOrders] = useState(() => {
    const rawOrders = storageService.getData(STORAGE_KEYS.ORDERS) || [];
    const prods = storageService.getData(STORAGE_KEYS.PRODUCTS) || [];
    return sanitizeOrdersList(rawOrders, prods);
  });
  const [deliveries, setDeliveries] = useState(() => storageService.getData(STORAGE_KEYS.DELIVERIES) || []);
  const [invoices, setInvoices] = useState(() => sanitizeInvoicesList(storageService.getData(STORAGE_KEYS.INVOICES) || []));
  const [complaints, setComplaints] = useState(() => storageService.getData(STORAGE_KEYS.COMPLAINTS) || []);
  const [ledgers, setLedgers] = useState(() => storageService.getData(STORAGE_KEYS.LEDGERS) || { supplierLedger: [], fpoCommissionLedger: [] });
  const [settings, setSettings] = useState(() => storageService.getData(STORAGE_KEYS.SETTINGS) || {});
  const [notifications, setNotifications] = useState(() => storageService.getData(STORAGE_KEYS.NOTIFICATIONS) || []);
  const [commLog, setCommLog] = useState(() => loadCommLog());
  const [stockRequests, setStockRequests] = useState(() => storageService.getData(STORAGE_KEYS.STOCK_REQUESTS) || []);
  const [wholesaleRfqs, setWholesaleRfqs] = useState(() => storageService.getData(STORAGE_KEYS.WHOLESALE_RFQS) || []);
  const [discounts, setDiscounts] = useState(() => {
    const existing = storageService.getData(STORAGE_KEYS.DISCOUNTS);
    return Array.isArray(existing) ? existing : [];
  });

  // Toast notification state
  const [toasts, setToasts] = useState([]);

  const showToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Synchronize state when storage changes
  const reloadAll = () => {
    const currentProducts = loadAndHealAgentProducts();
    const rawOrders = storageService.getData(STORAGE_KEYS.ORDERS) || [];
    setFpo(storageService.getData(STORAGE_KEYS.FPO));
    setSuppliers(storageService.getData(STORAGE_KEYS.SUPPLIERS) || []);
    setClients(storageService.getData(STORAGE_KEYS.CLIENTS) || []);
    setOffers(storageService.getData(STORAGE_KEYS.OFFERS) || []);
    setQcRecords(storageService.getData(STORAGE_KEYS.QC) || []);
    setInventory(storageService.getData(STORAGE_KEYS.INVENTORY) || []);
    setProducts(currentProducts);
    setOrders(sanitizeOrdersList(rawOrders, currentProducts));
    setDeliveries(storageService.getData(STORAGE_KEYS.DELIVERIES) || []);
    setInvoices(sanitizeInvoicesList(storageService.getData(STORAGE_KEYS.INVOICES) || []));
    setComplaints(storageService.getData(STORAGE_KEYS.COMPLAINTS) || []);
    setLedgers(storageService.getData(STORAGE_KEYS.LEDGERS) || { supplierLedger: [], fpoCommissionLedger: [] });
    setSettings(storageService.getData(STORAGE_KEYS.SETTINGS) || {});
    setNotifications(storageService.getData(STORAGE_KEYS.NOTIFICATIONS) || []);
    setCommLog(storageService.getData(STORAGE_KEYS.COMM_LOG) || []);
    setStockRequests(storageService.getData(STORAGE_KEYS.STOCK_REQUESTS) || []);
    setWholesaleRfqs(storageService.getData(STORAGE_KEYS.WHOLESALE_RFQS) || []);
    const storedDiscounts = storageService.getData(STORAGE_KEYS.DISCOUNTS);
    if (Array.isArray(storedDiscounts)) setDiscounts(storedDiscounts);
  };

  // Log outgoing or simulated SMS / WhatsApp Web / In-App communications
  const logCommunication = ({
    channel = 'SMS',
    recipientRole = 'Supplier',
    recipientName = '',
    recipientPhone = '',
    message = '',
    flowTag = 'General',
    entityId = '',
    route = '',
    buyerRoute = '',
    source = 'System'
  }) => {
    const entry = {
      id: `MSG-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      timestamp: new Date().toISOString(),
      channel,
      recipientRole,
      recipientName,
      recipientPhone,
      message,
      flowTag,
      entityId,
      route,
      buyerRoute,
      isReadByAgent: true,
      isReadByBuyer: recipientRole !== 'Buyer',
      status: 'Dispatched'
    };
    const current = storageService.getData(STORAGE_KEYS.NOTIFICATIONS) || [];
    // The dispatch modal and some workflows (e.g. DC sharing) both log the same send — keep one.
    const duplicate = current.find(n => isSameDispatch(n, entry));
    if (duplicate) {
      appendCommLog({ ...entry, id: duplicate.id }, source);
      return duplicate;
    }
    const updated = [entry, ...current].slice(0, 100);
    storageService.setData(STORAGE_KEYS.NOTIFICATIONS, updated);
    setNotifications(updated);
    appendCommLog(entry, source);
    return entry;
  };

  // Permanent SMS / WhatsApp send register (separate from the 100-item notification bell feed)
  const appendCommLog = (entry, source = 'System') => {
    if (!isMessagingChannel(entry.channel)) return null;
    const current = storageService.getData(STORAGE_KEYS.COMM_LOG) || [];
    const existing = current.find(r => r.id === entry.id || isSameDispatch(r, entry));
    if (existing) return existing;
    const record = toCommLogRecord(entry, {
      source,
      sentBy: getCurrentAgentName()
    });
    const updated = [record, ...current].slice(0, COMM_LOG_LIMIT);
    storageService.setData(STORAGE_KEYS.COMM_LOG, updated);
    setCommLog(updated);
    return record;
  };

  const updateCommLogStatus = (id, status, note = '') => {
    const current = storageService.getData(STORAGE_KEYS.COMM_LOG) || [];
    const updated = current.map(r =>
      r.id === id
        ? {
            ...r,
            status,
            statusHistory: [
              ...(r.statusHistory || []),
              { status, note, time: new Date().toISOString(), by: getCurrentAgentName() }
            ]
          }
        : r
    );
    storageService.setData(STORAGE_KEYS.COMM_LOG, updated);
    setCommLog(updated);
  };

  const deleteCommLogRecord = (id) => {
    const updated = (storageService.getData(STORAGE_KEYS.COMM_LOG) || []).filter(r => r.id !== id);
    storageService.setData(STORAGE_KEYS.COMM_LOG, updated);
    setCommLog(updated);
  };

  const markAgentNotificationsRead = (id = null) => {
    const current = storageService.getData(STORAGE_KEYS.NOTIFICATIONS) || [];
    const updated = current.map(n =>
      !id || n.id === id ? { ...n, isReadByAgent: true } : n
    );
    storageService.setData(STORAGE_KEYS.NOTIFICATIONS, updated);
    setNotifications(updated);
  };

  useEffect(() => {
    // Storage events are dispatched synchronously, and reloadAll() itself may write
    // healed data back to storage. Ignore events fired while a reload is in progress
    // to prevent recursive reloads (Maximum call stack size exceeded).
    let isReloading = false;
    const handleStorageUpdate = () => {
      if (isReloading) return;
      isReloading = true;
      try {
        reloadAll();
      } finally {
        isReloading = false;
      }
    };

    window.addEventListener('velaan_storage_update', handleStorageUpdate);
    window.addEventListener('velaan_buyer_storage_update', handleStorageUpdate);
    window.addEventListener('storage', handleStorageUpdate);

    return () => {
      window.removeEventListener('velaan_storage_update', handleStorageUpdate);
      window.removeEventListener('velaan_buyer_storage_update', handleStorageUpdate);
      window.removeEventListener('storage', handleStorageUpdate);
    };
  }, []);

  // FPO Profile Update (Dynamic across Agent and Buyer Portals)
  // Scenario A: re-price every live Scenario A product, its unsold supplier-site lots and
  // their offers at the given commission %. Placed orders keep the rate they were sold at.
  const applyScenarioACommission = (percent) => {
    const pct = getScenarioACommissionPercent({ scenarioACommissionPercent: percent });
    const products = storageService.getData(STORAGE_KEYS.PRODUCTS) || [];
    const priceOf = new Map(products.map(pr => [pr.id, Number(pr.salesPrice ?? pr.price ?? 0)]));

    const nextProducts = products.map(pr => {
      if (pr.scenario !== 'Scenario A') return pr;
      const sell = priceOf.get(pr.id) || 0;
      const rate = scenarioASupplierRate(sell, pct);
      return { ...pr, supplierPrice: rate, agreedSupplierPrice: rate, commissionOrMargin: Number((sell - rate).toFixed(2)), commissionPercent: pct };
    });
    storageService.setData(STORAGE_KEYS.PRODUCTS, nextProducts);

    const touchedOffers = new Map();
    const lots = storageService.getData(STORAGE_KEYS.INVENTORY) || [];
    const nextLots = lots.map(l => {
      if (isScenarioB(l.scenario)) return l;
      const open = (Number(l.availableQuantity) || 0) + (Number(l.lockedQuantity) || 0);
      if (open <= 0) return l;
      const sell = priceOf.get(l.productId) || 0;
      if (!sell) return l;
      const rate = scenarioASupplierRate(sell, pct);
      if (l.offerId) touchedOffers.set(l.offerId, { rate, sell });
      return { ...l, agreedSupplierPrice: rate, supplierPrice: rate, commissionPercent: pct };
    });
    storageService.setData(STORAGE_KEYS.INVENTORY, nextLots);

    const offersList = storageService.getData(STORAGE_KEYS.OFFERS) || [];
    storageService.setData(STORAGE_KEYS.OFFERS, offersList.map(o => {
      const t = touchedOffers.get(o.id);
      if (!t) return o;
      return { ...o, agreedPrice: t.rate, negotiatedPrice: t.rate, salesPrice: t.sell, commissionOrMargin: Number((t.sell - t.rate).toFixed(2)), commissionPercent: pct };
    }));
  };

  // One-time default: FPOs without a configured % get the 10% Scenario A commission.
  useEffect(() => {
    const current = storageService.getData(STORAGE_KEYS.FPO);
    if (!current || current.scenarioACommissionPercent !== undefined) return;
    const updated = { ...current, scenarioACommissionPercent: DEFAULT_SCENARIO_A_COMMISSION_PERCENT };
    storageService.setData(STORAGE_KEYS.FPO, updated);
    try { localStorage.setItem('vb_platform_profile', JSON.stringify(updated)); } catch (e) {}
    applyScenarioACommission(DEFAULT_SCENARIO_A_COMMISSION_PERCENT);
    reloadAll();
  }, []);

  const updateFpoProfile = (updates) => {
    const updated = { ...fpo, ...updates };
    const commissionChanged = updates.scenarioACommissionPercent !== undefined &&
      Number(updates.scenarioACommissionPercent) !== Number(fpo?.scenarioACommissionPercent);
    storageService.setData(STORAGE_KEYS.FPO, updated);
    try {
      localStorage.setItem('vb_platform_profile', JSON.stringify(updated));
    } catch (e) {}
    setFpo(updated);
    window.dispatchEvent(new CustomEvent('velaan_storage_update', { detail: { key: 'vb_platform_fpo' } }));
    window.dispatchEvent(new CustomEvent('velaan_buyer_storage_update', { detail: { key: 'vb_platform_fpo' } }));
    window.dispatchEvent(new CustomEvent('velaan_platform_sync', { detail: { key: 'vb_platform_fpo', value: updated } }));
    if (commissionChanged) {
      applyScenarioACommission(updated.scenarioACommissionPercent);
      reloadAll();
      showToast(`Scenario A commission set to ${getScenarioACommissionPercent(updated)}% — supplier prices updated for all Scenario A products & open stock.`);
      return;
    }
    showToast('FPO Profile & Organization details updated dynamically.');
  };

  // Client Management (B2B Buyers & Wholesale Clients)
  const addClient = (clientData) => {
    const newClient = {
      ...clientData,
      id: clientData.id || `CLI-${Date.now().toString().slice(-4)}`,
      ordersCount: 0,
      lifetimeSpend: 0,
      outstandingBalance: 0,
      status: 'Active',
      createdAt: new Date().toISOString()
    };
    const updated = [newClient, ...clients];
    storageService.setData(STORAGE_KEYS.CLIENTS, updated);
    setClients(updated);
    showToast(`Registered new B2B client: ${newClient.businessName || newClient.name}`);
    return newClient;
  };

  const updateClient = (clientId, updates) => {
    const updated = clients.map(c => c.id === clientId ? { ...c, ...updates } : c);
    storageService.setData(STORAGE_KEYS.CLIENTS, updated);
    setClients(updated);
    showToast('Client account details updated.');
    return updated.find(c => c.id === clientId);
  };

  // Supplier Management (F01)
  const addSupplier = (supplierData) => {
    const newSup = {
      ...supplierData,
      id: `sup_${Date.now()}`,
      status: supplierData.status || 'Active',
      totalSuppliedQty: 0,
      rating: 5.0
    };
    storageService.addRecord(STORAGE_KEYS.SUPPLIERS, newSup);
    reloadAll();
    showToast(`Supplier ${newSup.name} added successfully.`);
    return newSup;
  };

  const updateSupplier = (id, updates) => {
    storageService.updateRecord(STORAGE_KEYS.SUPPLIERS, id, updates);
    reloadAll();
    showToast('Supplier details updated.');
  };

  const deleteSupplier = (id) => {
    storageService.deleteRecord(STORAGE_KEYS.SUPPLIERS, id);
    reloadAll();
    showToast('Supplier removed.');
  };

  // Persist a product's stock + listing scenario derived from its inventory lots,
  // so the Buyer Portal (Scenario B always listed, Scenario A only with stock) and
  // the Inventory Matrix never disagree.
  const syncProductStockFromLots = (productId) => {
    const lots = (storageService.getData(STORAGE_KEYS.INVENTORY) || []).filter(l => l.productId === productId);
    const prod = (storageService.getData(STORAGE_KEYS.PRODUCTS) || []).find(p => p.id === productId);
    if (!prod || lots.length === 0) return prod || null;
    const fpoProfile = storageService.getData(STORAGE_KEYS.FPO) || fpo;
    const derived = deriveProductFromLots(prod, lots, fpoProfile?.shortTitle || fpoProfile?.name);
    return storageService.updateRecord(STORAGE_KEYS.PRODUCTS, productId, derived);
  };

  // Scenario B batch selling price: stored only when it differs from the catalogue
  // Selling Price, so batches at the catalogue price share one Buyer Portal card.
  const batchSellingPriceOrUndefined = (batchPrice, catalogueSalesPrice) => {
    const price = Number(batchPrice);
    return price > 0 && price !== Number(catalogueSalesPrice) ? price : undefined;
  };

  // F19: Set the selling price of one FPO warehouse (Scenario B) batch. The Buyer
  // Portal shows one Scenario B card per selling price.
  const updateLotSellingPrice = (invId, price) => {
    const lot = (storageService.getData(STORAGE_KEYS.INVENTORY) || []).find(i => i.id === invId);
    if (!lot) return false;
    const newPrice = Number(price);
    if (!(newPrice > 0)) {
      showToast('Enter a valid selling price.', 'error');
      return false;
    }
    const prod = (storageService.getData(STORAGE_KEYS.PRODUCTS) || []).find(p => p.id === lot.productId);
    const catalogueSalesPrice = Number(prod?.salesPrice ?? prod?.price ?? 0);
    const cost = Number(lot.purchasePrice) || 0;
    storageService.updateRecord(STORAGE_KEYS.INVENTORY, invId, {
      salesPrice: batchSellingPriceOrUndefined(newPrice, catalogueSalesPrice),
      priceHistory: [
        { from: Number(lot.salesPrice) || catalogueSalesPrice, to: newPrice, time: new Date().toISOString() },
        ...(lot.priceHistory || [])
      ]
    });
    reloadAll();
    showToast(
      cost > 0 && newPrice <= cost
        ? `Selling price set to ₹${newPrice}/${lot.unit} — below purchase cost ₹${cost}. Check the margin.`
        : `${lot.productName} batch now sells at ₹${newPrice}/${lot.unit} in the Buyer Portal.`,
      cost > 0 && newPrice <= cost ? 'warning' : 'success'
    );
    return true;
  };

  // Resolve a product against the Product Catalogue (by id first, then by name).
  const findCatalogueProduct = (productId, productName) => {
    const list = storageService.getData(STORAGE_KEYS.PRODUCTS) || [];
    return list.find(p => p.id === productId) || findDuplicateProduct(list, productName) || null;
  };

  // Supply (offers / QC) only adds stock to an existing catalogue product — it never
  // creates a new product or changes the catalogue Selling Price / MRP.
  // Sourcing details (scenario, supplier, cost) follow the latest supply lot when the
  // product had no stock left; otherwise the current live lot keeps them.
  const addStockToCatalogueProduct = (productId, { quantity, scenario, supplierId, supplierName, unitCost, pickupAddress, variety }) => {
    const existing = findCatalogueProduct(productId);
    if (!existing) return null;
    const qty = Math.max(0, Number(quantity) || 0);
    const isA = scenario === 'Scenario A';
    const salesPrice = Number(existing.salesPrice ?? existing.price ?? 0);
    const available = Number(existing.availableQuantity) || 0;
    const total = Number(existing.totalStock ?? existing.availableQuantity ?? 0) + qty;

    const sourcing = available > 0 ? {} : {
      scenario,
      supplierId,
      supplierName,
      sellerName: isA ? supplierName : (fpo?.shortTitle || fpo?.name || 'Velaan Bay FPO'),
      pickupAddress: isA ? (pickupAddress || existing.pickupAddress) : (fpo?.address || existing.pickupAddress),
      supplierPrice: isA ? unitCost : undefined,
      agreedSupplierPrice: isA ? unitCost : undefined,
      purchasePrice: isA ? undefined : unitCost,
      commissionOrMargin: salesPrice - unitCost,
      variety: variety || existing.variety
    };

    return storageService.updateRecord(STORAGE_KEYS.PRODUCTS, existing.id, {
      ...sourcing,
      availableQuantity: available + qty,
      totalStock: total,
      totalQuantity: total
    });
  };

  // Offers Management (F02) - Direct to Inventory (QC & Negotiate bypassed)
  // The product must already exist in the Product Catalogue.
  const createOffer = (offerData) => {
    const catalogueProduct = findCatalogueProduct(offerData.productId, offerData.productName);
    if (!catalogueProduct) {
      showToast('Please select a product from the Product Catalogue.', 'error');
      return null;
    }

    const qty = Number(offerData.quantity || 0);
    const salesPrice = Number(catalogueProduct.salesPrice ?? catalogueProduct.price ?? 0);
    const isScenarioA = offerData.scenario === 'Scenario A';
    const commissionPct = getScenarioACommissionPercent(fpo);
    // Scenario A: supplier gets (100 − commission %) of the catalogue Selling Price per unit
    const unitPrice = isScenarioA
      ? scenarioASupplierRate(salesPrice, commissionPct)
      : Number(offerData.agreedPrice || offerData.negotiatedPrice || offerData.supplierExpectedPrice || 0);

    if (isScenarioA && salesPrice <= unitPrice) {
      showToast(`Scenario A: agreed price (₹${unitPrice}) must be below the catalogue Selling Price (₹${salesPrice}).`, 'error');
      return null;
    }

    const ts = Date.now();
    const newOffer = {
      ...offerData,
      id: `OFF-${new Date().getFullYear()}-${String(ts).slice(-6)}`,
      productId: catalogueProduct.id,
      productName: catalogueProduct.name,
      category: catalogueProduct.category,
      unit: catalogueProduct.unit,
      salesPrice,
      commissionOrMargin: Number((salesPrice - unitPrice).toFixed(2)),
      commissionPercent: isScenarioA ? commissionPct : undefined,
      createdAt: new Date().toISOString(),
      status: 'Added to Inventory',
      qcStatus: 'Bypassed (Direct to Inventory)',
      supplierExpectedPrice: isScenarioA ? unitPrice : offerData.supplierExpectedPrice,
      negotiatedPrice: isScenarioA ? unitPrice : offerData.negotiatedPrice,
      agreedPrice: unitPrice
    };
    storageService.addRecord(STORAGE_KEYS.OFFERS, newOffer);

    // Direct to Inventory flow when supplier & produce are added
    if (qty > 0) {
      const today = new Date().toISOString().split('T')[0];
      const baseInv = {
        productId: catalogueProduct.id,
        productName: catalogueProduct.name,
        offerId: newOffer.id,
        scenario: offerData.scenario,
        supplierId: offerData.supplierId,
        supplierName: offerData.supplierName,
        totalStock: qty,
        availableQuantity: qty,
        lockedQuantity: 0,
        soldQuantity: 0,
        unit: catalogueProduct.unit,
        stockStatus: 'In Stock',
        lastUpdated: today
      };
      const invRecord = isScenarioA
        ? {
            ...baseInv,
            id: `INV-SUP-${ts}`,
            location: offerData.farmLocation || `${offerData.supplierName} Site`,
            agreedSupplierPrice: unitPrice,
            commissionPercent: commissionPct,
            qcAcceptedQuantity: qty,
            ownership: 'Supplier',
            supplierLockStatus: 'Pending Supplier Confirm (D07)',
            confirmationChannel: 'Direct Inventory Entry',
            stockLockHistory: [
              {
                action: 'Direct to Inventory (Supplier & Produce Added)',
                quantity: qty,
                time: new Date().toISOString(),
                by: 'FPO Admin'
              }
            ]
          }
        : {
            ...baseInv,
            id: `INV-FPO-${ts}`,
            fpoWarehouse: fpo?.address || 'Velaan Bay Central Hub, Udumalpet',
            purchasePrice: unitPrice,
            salesPrice: batchSellingPriceOrUndefined(offerData.batchSalesPrice, salesPrice),
            acceptedQuantity: qty,
            rejectedQuantity: 0,
            ownership: 'FPO'
          };
      storageService.addRecord(STORAGE_KEYS.INVENTORY, invRecord);

      addStockToCatalogueProduct(catalogueProduct.id, {
        quantity: qty,
        scenario: offerData.scenario,
        supplierId: offerData.supplierId,
        supplierName: offerData.supplierName,
        unitCost: unitPrice,
        pickupAddress: offerData.farmLocation,
        variety: offerData.variety
      });
      syncProductStockFromLots(catalogueProduct.id);
    }

    reloadAll();
    showToast(`${qty} ${catalogueProduct.unit} of "${catalogueProduct.name}" added to Inventory.`);
    return newOffer;
  };

  const negotiateOfferPrice = (offerId, agreedPrice, salesPrice, notes, isAgreed, rejectionReason = '') => {
    const offer = offers.find(o => o.id === offerId);
    if (!offer) return;

    const supplier = suppliers.find(s => s.id === offer.supplierId || s.name === offer.supplierName);

    if (!isAgreed) {
      const finalReason = rejectionReason || notes || 'Price expectation exceeded current FPO/APMC ceiling.';
      storageService.updateRecord(STORAGE_KEYS.OFFERS, offerId, {
        status: 'Closed - Not Agreed',
        rejectionReason: finalReason,
        negotiationNotes: notes || finalReason,
        closedAt: new Date().toISOString()
      });

      logCommunication({
        channel: 'SMS',
        recipientRole: 'Supplier',
        recipientName: offer.supplierName,
        recipientPhone: supplier?.mobile || '+91 94431 82740',
        message: buildOfferRejectedMessage(offer, supplier, finalReason, fpo?.shortTitle || fpo?.name),
        flowTag: 'F03 (D03 No)',
        entityId: offerId
      });

      reloadAll();
      showToast('Offer closed as Not Agreed. Reason recorded & supplier notified.', 'warning');
      return;
    }

    const isScenarioA = offer.scenario === 'Scenario A' || offer.scenario === 'A';
    if (isScenarioA && Number(salesPrice) > 0) {
      agreedPrice = scenarioASupplierRate(salesPrice, getScenarioACommissionPercent(fpo));
    }
    const marginOrComm = Number(((salesPrice || (agreedPrice * 1.25)) - agreedPrice).toFixed(2));
    const nextFlow = isScenarioA ? 'F04 (Supplier-Site QC)' : 'F16 (Choose Sourcing Route)';

    const updatedOffer = {
      ...offer,
      agreedPrice: Number(agreedPrice),
      salesPrice: Number(salesPrice || agreedPrice + marginOrComm),
      commissionOrMargin: Number(marginOrComm),
      status: 'Price Agreed',
      agreementDate: new Date().toISOString().split('T')[0],
      negotiationNotes: notes,
      smsConfirmationSent: true,
      smsConfirmedAt: new Date().toISOString(),
      nextFlow
    };

    storageService.updateRecord(STORAGE_KEYS.OFFERS, offerId, {
      agreedPrice: updatedOffer.agreedPrice,
      salesPrice: updatedOffer.salesPrice,
      commissionOrMargin: updatedOffer.commissionOrMargin,
      status: updatedOffer.status,
      agreementDate: updatedOffer.agreementDate,
      negotiationNotes: notes,
      smsConfirmationSent: true,
      smsConfirmedAt: updatedOffer.smsConfirmedAt,
      nextFlow
    });

    // F03 Step 5: System saves agreed supplier price & dispatches SMS confirmation to supplier
    logCommunication({
      channel: 'SMS',
      recipientRole: 'Supplier',
      recipientName: offer.supplierName,
      recipientPhone: supplier?.mobile || '+91 94431 82740',
      message: buildOfferAgreedMessage(updatedOffer, supplier, fpo?.shortTitle || fpo?.name),
      flowTag: 'F03 Step 5 (SMS Confirm)',
      entityId: offerId
    });

    reloadAll();
    showToast(
      `Price agreed at ₹${agreedPrice}/${offer.unit}. Supplier SMS confirmation logged (${nextFlow}).`
    );
  };

  // F04 Pre-QC Assignment: Assign QC Staff before QC Stage
  const assignQcStaff = (offerId, { qcStaff, scheduledDate, qcMode = 'Mobile App (On-Farm)' }) => {
    const offer = offers.find(o => o.id === offerId);
    if (!offer) return;

    const supplier = suppliers.find(s => s.id === offer.supplierId || s.name === offer.supplierName);

    storageService.updateRecord(STORAGE_KEYS.OFFERS, offerId, {
      assignedQcStaff: qcStaff,
      qcScheduledDate: scheduledDate || new Date().toISOString().split('T')[0],
      qcMode,
      qcStatus: 'QC Staff Assigned'
    });

    logCommunication({
      channel: 'SMS',
      recipientRole: 'Supplier',
      recipientName: offer.supplierName,
      recipientPhone: supplier?.mobile || '+91 94431 82740',
      message: `[Velaan Bay FPO - F04 QC Visit Scheduled]\nDear ${offer.supplierName}, QC Officer ${qcStaff} is assigned for ${offer.productName} (${offer.quantity} ${offer.unit}) on ${scheduledDate || 'Today'} via ${qcMode}.`,
      flowTag: 'F04 Pre-QC Assign',
      entityId: offerId
    });

    reloadAll();
    showToast(`Assigned ${qcStaff} to ${offerId} (${qcMode}). Supplier notified.`);
  };

  // F03 Step 4 (No) -> F16 Choose Sourcing Route (Scenario B)
  const assignScenarioBSourcingRoute = (offerId, { routeType, pickupStaff, vehicleNumber, pickupDate, transportCharges = 0, notes = '' }) => {
    const offer = offers.find(o => o.id === offerId);
    if (!offer) return;

    const supplier = suppliers.find(s => s.id === offer.supplierId || s.name === offer.supplierName);
    const isPickup = routeType === 'FPO Pickup';

    storageService.updateRecord(STORAGE_KEYS.OFFERS, offerId, {
      sourcingRoute: routeType, // 'FPO Pickup' | 'Supplier Delivery'
      assignedQcStaff: pickupStaff || offer.assignedQcStaff || 'R. Karthikeyan (Field & QC Officer)',
      pickupVehicle: vehicleNumber || 'TN-38-AG-1904',
      pickupDate: pickupDate || new Date().toISOString().split('T')[0],
      estimatedTransportCharges: Number(transportCharges || 0),
      sourcingNotes: notes,
      qcMode: isPickup ? 'Mobile Pickup QC (F17)' : 'Warehouse Receiving QC (F18)',
      qcStatus: isPickup ? 'Pickup Task Created (F17)' : 'Awaiting Supplier Delivery (F18)'
    });

    logCommunication({
      channel: 'SMS',
      recipientRole: 'Supplier',
      recipientName: offer.supplierName,
      recipientPhone: supplier?.mobile || '+91 94431 82740',
      message: isPickup
        ? `[Velaan Bay FPO - F16 Pickup Scheduled]\nDear ${offer.supplierName}, FPO vehicle ${vehicleNumber || 'TN-38-AG-1904'} with Field QC ${pickupStaff || 'Staff'} will pick up ${offer.quantity} ${offer.unit} ${offer.productName} on ${pickupDate || 'Today'} (Mobile QC F17).`
        : `[Velaan Bay FPO - F16/F18 Delivery Slot]\nDear ${offer.supplierName}, Please deliver ${offer.quantity} ${offer.unit} ${offer.productName} to ${fpo?.address || 'Velaan Bay Central Hub'} on ${pickupDate || 'Today'} for Receiving QC (F18).`,
      flowTag: isPickup ? 'F16 -> F17 Pickup' : 'F16 -> F18 Delivery',
      entityId: offerId
    });

    reloadAll();
    showToast(`Scenario B Route set to ${routeType} (${isPickup ? 'F17 Mobile QC' : 'F18 Warehouse QC'}).`);
  };

  // QC Inspection (F04, F17, F18)
  const submitQcInspection = (qcData) => {
    const {
      offerId,
      scenario,
      goodQuantity,
      rejectedQuantity,
      decision,
      parameters,
      grade,
      qcNotes,
      rejectionReason,
      photos,
      qcStaff,
      mobileQcMode = true,
      transportCharges = 0
    } = qcData;
    const offer = offers.find(o => o.id === offerId);
    const supplier = suppliers.find(s => s.id === offer?.supplierId || s.name === offer?.supplierName);

    const newQc = {
      id: `QC-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      offerId,
      scenario: offer ? offer.scenario : scenario,
      supplierId: offer ? offer.supplierId : '',
      supplierName: offer ? offer.supplierName : '',
      productName: offer ? offer.productName : '',
      inspectionDate: new Date().toISOString().split('T')[0],
      inspectedAt: new Date().toISOString(),
      qcStaff: qcStaff || offer?.assignedQcStaff || 'M. Thangavel (QC Officer)',
      qcMode: mobileQcMode ? 'Mobile App QC' : 'Portal Desk QC',
      transportCharges: Number(transportCharges || offer?.estimatedTransportCharges || 0),
      inspectedQuantity: Number(goodQuantity) + Number(rejectedQuantity),
      goodQuantity: Number(goodQuantity),
      rejectedQuantity: Number(rejectedQuantity),
      unit: offer ? offer.unit : 'KG',
      parameters,
      grade,
      qcNotes,
      rejectionReason: rejectionReason || (decision !== 'Full Pass' ? qcNotes : ''),
      photos: photos || (offer ? offer.images : []),
      decision, // "Full Pass", "Partial Acceptance", "Rejected"
      qcStatus: decision === 'Rejected' ? 'Failed' : 'Passed',
      supplierNotified: true,
      resultingInventoryStatus: (offer?.scenario || scenario) === 'Scenario A' ? 'At Supplier Site' : 'At FPO Central Warehouse'
    };

    storageService.addRecord(STORAGE_KEYS.QC, newQc);

    // Inform supplier automatically (F04 Boxes 3 & 4)
    logCommunication({
      channel: 'SMS',
      recipientRole: 'Supplier',
      recipientName: offer?.supplierName || '',
      recipientPhone: supplier?.mobile || '+91 94431 82740',
      message: buildQcNotificationMessage({
        offer,
        qcRecord: newQc,
        supplier,
        decision,
        goodQuantity,
        rejectedQuantity,
        reason: newQc.rejectionReason,
        fpoName: fpo?.shortTitle || fpo?.name
      }),
      flowTag: decision === 'Rejected' ? 'F04 Box 3 (QC Reject)' : decision === 'Partial Acceptance' ? 'F04 Box 4 (Partial)' : 'F04 Pass',
      entityId: newQc.id
    });

    // Update Offer Status
    storageService.updateRecord(STORAGE_KEYS.OFFERS, offerId, {
      status: decision === 'Rejected' ? 'QC Failed' : 'Accepted',
      qcStatus: decision === 'Rejected' ? 'Failed' : 'Passed',
      qcRejectionReason: newQc.rejectionReason,
      acceptedQuantity: Number(goodQuantity)
    });

    // If accepted or partial, feed into inventory! (F05 for Scenario A, F19 for Scenario B)
    // Stock is added to the matching Product Catalogue product — never a new product.
    const qcCatalogueProduct = offer ? findCatalogueProduct(offer.productId, offer.productName) : null;
    if (decision !== 'Rejected' && Number(goodQuantity) > 0 && !qcCatalogueProduct) {
      showToast(`"${offer?.productName}" is not in the Product Catalogue — add it there first, then record stock.`, 'error');
    }
    if (decision !== 'Rejected' && Number(goodQuantity) > 0 && qcCatalogueProduct) {
      addStockToCatalogueProduct(qcCatalogueProduct.id, {
        quantity: Number(goodQuantity),
        scenario: offer.scenario,
        supplierId: offer.supplierId,
        supplierName: offer.supplierName,
        unitCost: Number(offer.agreedPrice || 0),
        pickupAddress: offer.farmLocation,
        variety: offer.variety
      });
      if (offer.scenario === 'Scenario A') {
        // Supplier-Site Inventory
        const invRecord = {
          id: `INV-SUP-${Date.now()}`,
          productId: qcCatalogueProduct.id,
          productName: qcCatalogueProduct.name,
          scenario: 'Scenario A',
          supplierId: offer.supplierId,
          supplierName: offer.supplierName,
          location: offer.farmLocation || `${offer.supplierName} Site`,
          agreedSupplierPrice: offer.agreedPrice,
          qcAcceptedQuantity: Number(goodQuantity),
          totalStock: Number(goodQuantity),
          availableQuantity: Number(goodQuantity),
          lockedQuantity: 0,
          soldQuantity: 0,
          unit: offer.unit,
          stockStatus: 'In Stock',
          ownership: 'Supplier',
          supplierLockStatus: 'Pending Supplier Confirm (D07)',
          confirmationChannel: 'Awaiting Supplier SMS/Portal Confirm',
          stockLockHistory: [
            {
              action: 'QC Passed -> Initialized at Supplier Site',
              quantity: Number(goodQuantity),
              time: new Date().toISOString(),
              by: newQc.qcStaff
            }
          ],
          lastUpdated: new Date().toISOString().split('T')[0]
        };
        storageService.addRecord(STORAGE_KEYS.INVENTORY, invRecord);

      } else {
        // Scenario B: FPO Central Warehouse Inventory (F19)
        const invRecord = {
          id: `INV-FPO-${Date.now()}`,
          productId: qcCatalogueProduct.id,
          productName: qcCatalogueProduct.name,
          scenario: 'Scenario B',
          supplierId: offer.supplierId,
          supplierName: offer.supplierName,
          fpoWarehouse: fpo?.address || 'Velaan Bay Central Hub, Udumalpet',
          purchasePrice: offer.agreedPrice,
          salesPrice: batchSellingPriceOrUndefined(
            offer.batchSalesPrice,
            Number(qcCatalogueProduct.salesPrice ?? qcCatalogueProduct.price ?? 0)
          ),
          acceptedQuantity: Number(goodQuantity),
          rejectedQuantity: Number(rejectedQuantity),
          totalStock: Number(goodQuantity),
          availableQuantity: Number(goodQuantity),
          lockedQuantity: 0,
          soldQuantity: 0,
          unit: offer.unit,
          stockStatus: 'In Stock',
          ownership: 'FPO',
          lastUpdated: new Date().toISOString().split('T')[0]
        };
        storageService.addRecord(STORAGE_KEYS.INVENTORY, invRecord);

        // Record supplier payable in accounts (F19 / F24) with Scenario B Cost vs Selling Price & Payment Cycle Due Date
        const currentLedgers = storageService.getData(STORAGE_KEYS.LEDGERS) || { supplierLedger: [], fpoCommissionLedger: [] };
        const matchedSup = suppliers.find(s => s.id === offer.supplierId || s.name === offer.supplierName);
        const cycleLabel = matchedSup?.agreedPaymentCycle || 'Net 15 Days';
        const cycleDays = Number(matchedSup?.paymentCycleDays ?? 15);
        const receivedDate = new Date();
        const dueDate = new Date(receivedDate.getTime() + cycleDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const sellingUnitRate = Number(qcCatalogueProduct.salesPrice ?? qcCatalogueProduct.price ?? 0);
        const payableAmount = Number(goodQuantity) * Number(offer.agreedPrice || 0);

        currentLedgers.supplierLedger.unshift({
          id: `SL-${Date.now()}`,
          date: receivedDate.toISOString().split('T')[0],
          supplierId: offer.supplierId,
          supplierName: offer.supplierName,
          scenario: 'Scenario B',
          inventoryId: invRecord.id,
          productId: invRecord.productId,
          productName: invRecord.productName,
          quantity: Number(goodQuantity),
          unit: offer.unit,
          baseCostPrice: Number(offer.agreedPrice || 0),
          sellingPrice: Number(sellingUnitRate),
          fpoMarginPerUnit: Number(sellingUnitRate) - Number(offer.agreedPrice || 0),
          agreedPaymentCycle: cycleLabel,
          paymentCycleDays: cycleDays,
          paymentDueDate: dueDate,
          description: `Procured ${goodQuantity} ${offer.unit} ${offer.productName} at Base Cost ₹${offer.agreedPrice}/${offer.unit} (Selling ₹${sellingUnitRate}/${offer.unit})`,
          creditAmount: payableAmount,
          debitAmount: 0,
          balance: payableAmount,
          status: cycleDays === 0 ? 'Accounts Payable - Due Immediately' : 'Accounts Payable - Cycle Scheduled'
        });
        storageService.setData(STORAGE_KEYS.LEDGERS, currentLedgers);

      }
      syncProductStockFromLots(qcCatalogueProduct.id);
    }

    reloadAll();
    showToast(`QC completed: ${goodQuantity} ${offer ? offer.unit : ''} accepted.`);
    return newQc;
  };

  // Pricing & Catalogue (F06, F20)
  const updateProductPricing = (productId, salesPrice, status, description) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    const isScenarioA = product.scenario === 'Scenario A' || product.scenario === 'A';
    const commissionPct = getScenarioACommissionPercent(fpo);
    const basePrice = Number(
      isScenarioA
        ? scenarioASupplierRate(salesPrice, commissionPct)
        : (product.purchasePrice ?? product.agreedSupplierPrice ?? 0)
    );

    // D08 validation for Scenario A — only blocks going live; hiding is always allowed.
    if (isScenarioA && status === 'Published' && Number(salesPrice) <= basePrice) {
      showToast(`Error: Scenario A sales price (₹${salesPrice}) must be greater than agreed supplier price (₹${basePrice})!`, 'error');
      return false;
    }

    const marginOrComm = salesPrice - basePrice;

    storageService.updateRecord(STORAGE_KEYS.PRODUCTS, productId, {
      salesPrice: Number(salesPrice),
      price: Number(salesPrice),
      ...(isScenarioA ? { supplierPrice: basePrice, agreedSupplierPrice: basePrice, commissionPercent: commissionPct } : {}),
      commissionOrMargin: Number(marginOrComm.toFixed(2)),
      status: status || product.status,
      description: description || product.description
    });

    if (isScenarioA) applyScenarioACommission(commissionPct);
    reloadAll();
    const finalStatus = status || product.status;
    showToast(
      finalStatus === 'Published'
        ? `${product.name} is live on the Buyer Portal.`
        : finalStatus === 'Draft'
          ? `${product.name} saved as Draft — not shown to buyers.`
          : `${product.name} is hidden from the Buyer Portal.`
    );
    return true;
  };

  // Full Product Catalogue CRUD — only the Product Catalogue page creates products.
  // Stock arrives later through Supply Proposals (createOffer), so a new product starts at 0.
  const addProduct = (productData) => {
    const scenario = productData.scenario === 'Scenario B' ? 'Scenario B' : 'Scenario A';
    const salesPrice = Number(productData.salesPrice ?? productData.price ?? 0);
    const baseCost = scenario === 'Scenario A'
      ? scenarioASupplierRate(salesPrice, getScenarioACommissionPercent(fpo))
      : Number(productData.baseCost ?? productData.supplierPrice ?? productData.purchasePrice ?? 0);
    const trimmedName = cleanProductName(productData.name);

    if (!trimmedName) {
      showToast('Product name is required.', 'error');
      return null;
    }
    if (!(salesPrice > 0)) {
      showToast('Please enter a valid Selling Price.', 'error');
      return null;
    }

    // One product name = one catalogue entry
    const existingProducts = storageService.getData(STORAGE_KEYS.PRODUCTS) || [];
    const duplicate = findDuplicateProduct(existingProducts, trimmedName);
    if (duplicate) {
      showToast(`"${duplicate.name}" already exists in the Product Catalogue. Edit it instead of adding again.`, 'error');
      return null;
    }

    const sup = suppliers.find(s => s.id === productData.supplierId);
    const prodId = `CAT-${Date.now().toString().slice(-6)}`;
    const availQty = 0;

    const uploadedImg = productData.imageUrl || productData.images?.[0] || '';
    const sellerDisplay =
      scenario === 'Scenario A'
        ? (productData.sellerName || sup?.name || fpo?.shortTitle || fpo?.name || 'Velaan Bay FPO')
        : (fpo?.shortTitle || fpo?.name || 'Velaan Bay Central Warehouse');

    const newProduct = {
      id: prodId,
      name: trimmedName,
      category: productData.category || 'Palmyra Products',
      variety: productData.variety?.trim() || '',
      scenario,
      supplierId: productData.supplierId || sup?.id || '',
      supplierName: sup?.name || productData.sellerName || '',
      sellerName: sellerDisplay,
      supplierLocation: scenario === 'Scenario A'
        ? (productData.pickupAddress || sup?.farmLocation || `${sup?.village || ''}, ${sup?.district || 'Tamil Nadu'}`)
        : (fpo?.address || 'Central Warehouse, Udumalpet'),
      pickupAddress: productData.pickupAddress || (scenario === 'Scenario A' ? sup?.farmLocation : fpo?.address) || 'Udumalpet Central Hub',
      unit: productData.unit || 'KG',
      // Courier weight per selling unit (kg) for the India Post tariff; blank = unit default
      shippingWeightKg: Number(productData.shippingWeightKg) > 0 ? Number(productData.shippingWeightKg) : null,
      supplierPrice: scenario === 'Scenario A' && baseCost > 0 ? baseCost : undefined,
      agreedSupplierPrice: scenario === 'Scenario A' && baseCost > 0 ? baseCost : undefined,
      purchasePrice: scenario === 'Scenario B' && baseCost > 0 ? baseCost : undefined,
      salesPrice,
      price: salesPrice,
      mrp: Number(productData.mrp) > salesPrice ? Number(productData.mrp) : null,
      commissionOrMargin: baseCost > 0 ? salesPrice - baseCost : 0,
      availableQuantity: availQty,
      totalStock: availQty,
      totalQuantity: availQty,
      lockedQuantity: 0,
      soldQuantity: 0,
      minOrderQty: Number(productData.minOrderQty) || 1,
      fpoTag: productData.fpoTag !== false,
      giTag: Boolean(productData.giTag),
      giCertificate: productData.giTag ? (productData.giCertificate || 'GI-AUTH-TN-2026') : '',
      giDetails: productData.giTag ? (productData.giCertificate || 'Registered Tamil Nadu GI Produce') : '',
      status: productData.status || 'Published',
      isCustomImage: Boolean(uploadedImg),
      image: uploadedImg,
      images: uploadedImg ? [uploadedImg] : [],
      description: productData.description?.trim() || `${trimmedName} sourced directly from Velaan Bay member farmers.`,
      qcGrade: productData.qcGrade || 'Grade A',
      shelfLife: productData.shelfLife || '6 Months',
      harvestDate: new Date().toISOString().split('T')[0],
      rating: 4.9,
      reviewsCount: 1,
      createdAt: new Date().toISOString()
    };

    storageService.addRecord(STORAGE_KEYS.PRODUCTS, newProduct);

    logCommunication({
      channel: 'Catalogue Added',
      recipientRole: 'Buyer',
      recipientName: 'Buyer Marketplace',
      message: `New product added to catalogue: "${newProduct.name}" @ ₹${salesPrice}/${newProduct.unit}.`,
      flowTag: 'New Product Published',
      entityId: prodId,
      route: '/agent/product-details',
      buyerRoute: `/buyer/product/${prodId}`
    });

    reloadAll();
    showToast(`Added "${newProduct.name}" to the Product Catalogue.`);
    return newProduct;
  };

  const updateProduct = (productId, updates) => {
    const existing = products.find(p => p.id === productId);
    if (!existing) return false;

    const nextName = cleanProductName(updates.name ?? existing.name);
    if (!nextName) {
      showToast('Product name is required.', 'error');
      return false;
    }
    const duplicate = findDuplicateProduct(storageService.getData(STORAGE_KEYS.PRODUCTS) || [], nextName, productId);
    if (duplicate) {
      showToast(`Another product named "${duplicate.name}" already exists in the Product Catalogue.`, 'error');
      return false;
    }

    const scenario = updates.scenario || existing.scenario;
    const salesPrice = Number(updates.salesPrice ?? updates.price ?? existing.salesPrice ?? existing.price ?? 0);
    const baseCost = scenario === 'Scenario A'
      ? scenarioASupplierRate(salesPrice, getScenarioACommissionPercent(fpo))
      : Number(updates.baseCost ?? existing.supplierPrice ?? existing.agreedSupplierPrice ?? existing.purchasePrice ?? 0);

    if (scenario === 'Scenario A' && baseCost > 0 && salesPrice <= baseCost) {
      showToast(`Scenario A validation: Selling Price (₹${salesPrice}) must exceed Agreed Supplier Price (₹${baseCost}).`, 'error');
      return false;
    }

    const sup = suppliers.find(s => s.id === (updates.supplierId || existing.supplierId));
    const newAvail = Math.max(0, Number(updates.availableQuantity ?? existing.availableQuantity ?? 0));
    const locked = Number(existing.lockedQuantity) || 0;
    const sold = Number(existing.soldQuantity) || 0;
    const newTotal = Math.max(newAvail + locked + sold, newAvail);

    const nextImg = updates.imageUrl !== undefined ? updates.imageUrl : (updates.image ?? existing.images?.[0] ?? existing.image ?? '');
    const sellerDisplay =
      scenario === 'Scenario A'
        ? (updates.sellerName || sup?.name || existing.sellerName)
        : (fpo?.shortTitle || fpo?.name || 'Velaan Bay Central Warehouse');

    const payload = {
      ...existing,
      name: nextName,
      category: updates.category ?? existing.category,
      variety: updates.variety ?? existing.variety,
      scenario,
      supplierId: updates.supplierId ?? existing.supplierId,
      supplierName: sup?.name ?? existing.supplierName,
      sellerName: sellerDisplay,
      pickupAddress: updates.pickupAddress ?? existing.pickupAddress,
      unit: updates.unit ?? existing.unit,
      shippingWeightKg: updates.shippingWeightKg !== undefined
        ? (Number(updates.shippingWeightKg) > 0 ? Number(updates.shippingWeightKg) : null)
        : (existing.shippingWeightKg ?? null),
      supplierPrice: scenario === 'Scenario A' ? baseCost : undefined,
      agreedSupplierPrice: scenario === 'Scenario A' ? baseCost : undefined,
      purchasePrice: scenario === 'Scenario B' ? baseCost : undefined,
      salesPrice,
      price: salesPrice,
      mrp: updates.mrp !== undefined
        ? (Number(updates.mrp) > salesPrice ? Number(updates.mrp) : null)
        : (Number(existing.mrp) > salesPrice ? Number(existing.mrp) : null),
      commissionOrMargin: baseCost > 0 ? salesPrice - baseCost : 0,
      availableQuantity: newAvail,
      totalStock: newTotal,
      totalQuantity: newTotal,
      fpoTag: updates.fpoTag !== undefined ? updates.fpoTag : existing.fpoTag,
      giTag: updates.giTag !== undefined ? updates.giTag : existing.giTag,
      giCertificate: (updates.giTag ?? existing.giTag) ? (updates.giCertificate ?? existing.giCertificate ?? 'GI-AUTH-TN') : '',
      status: updates.status ?? existing.status,
      isCustomImage: nextImg ? (updates.isCustomImage !== undefined ? updates.isCustomImage : existing.isCustomImage || nextImg.startsWith('data:image/')) : false,
      image: nextImg,
      images: nextImg ? [nextImg] : [],
      description: updates.description ?? existing.description,
      updatedAt: new Date().toISOString()
    };

    storageService.updateRecord(STORAGE_KEYS.PRODUCTS, productId, payload);

    // Sync product name / unit onto its inventory lots. Each lot keeps its own supplier,
    // cost and quantity; stock is only copied when a single lot exists and the stock
    // itself was edited (one product can have several supply lots).
    const currentInv = storageService.getData(STORAGE_KEYS.INVENTORY) || [];
    const lotCount = currentInv.filter(inv => inv.productId === productId).length;
    const syncStock = updates.availableQuantity !== undefined && lotCount === 1;
    const updatedInv = currentInv.map(inv => {
      if (inv.productId !== productId) return inv;
      return {
        ...inv,
        productName: payload.name,
        unit: payload.unit,
        ...(syncStock
          ? {
              availableQuantity: newAvail,
              totalStock: newTotal,
              stockStatus: newAvail > 0 ? 'In Stock' : 'Out of Stock'
            }
          : {}),
        lastUpdated: new Date().toISOString().split('T')[0]
      };
    });
    storageService.setData(STORAGE_KEYS.INVENTORY, updatedInv);
    // Scenario A supplier price follows the Selling Price at the FPO commission %
    if (salesPrice !== Number(existing.salesPrice ?? existing.price ?? 0) || scenario === 'Scenario A') {
      applyScenarioACommission(getScenarioACommissionPercent(fpo));
    }
    syncProductStockFromLots(productId);

    if (payload.name !== existing.name) {
      const currentOffers = storageService.getData(STORAGE_KEYS.OFFERS) || [];
      storageService.setData(STORAGE_KEYS.OFFERS, currentOffers.map(o =>
        o.productId === productId ? { ...o, productName: payload.name, category: payload.category, unit: payload.unit } : o
      ));
    }

    reloadAll();
    showToast(`Updated product "${payload.name}".`);
    return true;
  };

  const deleteProduct = (productId) => {
    const existing = products.find(p => p.id === productId);
    if (!existing) return false;
    if (Number(existing.lockedQuantity) > 0) {
      showToast(`"${existing.name}" has ${existing.lockedQuantity} ${existing.unit} locked in open orders and cannot be removed.`, 'error');
      return false;
    }

    const currentProducts = storageService.getData(STORAGE_KEYS.PRODUCTS) || [];
    const filteredProducts = currentProducts.filter(p => p.id !== productId);
    storageService.setData(STORAGE_KEYS.PRODUCTS, filteredProducts);

    const currentInv = storageService.getData(STORAGE_KEYS.INVENTORY) || [];
    const filteredInv = currentInv.filter(inv => inv.productId !== productId);
    storageService.setData(STORAGE_KEYS.INVENTORY, filteredInv);

    reloadAll();
    showToast(`Removed "${existing.name}" from the Product Catalogue & Inventory.`, 'warning');
    return true;
  };

  // Order Management (F08, F09, F11, F21, F23)
  const createManualOrder = (orderData) => {
    // Validate stock for all items
    for (const item of orderData.items) {
      const prod = products.find(p => p.id === item.productId);
      if (!prod || prod.availableQuantity < item.quantity) {
        showToast(`Insufficient available stock for ${item.productName}. Available: ${prod?.availableQuantity || 0}`, 'error');
        return false;
      }
    }

    const orderId = `VB-ORD-${Math.floor(1000 + Math.random() * 9000)}`;
    const isCreditOrder = orderData.paymentMode === 'Wholesale Credit (Net 30)';
    const dueDate = isCreditOrder
      ? (orderData.creditDueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0])
      : null;

    const newOrder = {
      ...orderData,
      id: orderId,
      date: new Date().toISOString(),
      orderType: orderData.orderType || (orderData.orderCategory === 'Wholesale B2B' ? 'Wholesale B2B (Agent Booking)' : 'Manual (Agent Portal)'),
      orderCategory: orderData.orderCategory || 'Retail / Direct',
      poNumber: orderData.poNumber || '',
      buyerGstNumber: orderData.buyerGstNumber || orderData.buyer?.gstNumber || '',
      wholesaleDiscountAmount: Number(orderData.wholesaleDiscountAmount) || 0,
      creditDueDate: dueDate,
      paymentStatus: isCreditOrder ? 'Credit Approved - Due Net 30' : orderData.paymentStatus,
      orderStatus: (orderData.paymentStatus === 'Paid' || isCreditOrder) ? 'Confirmed' : 'Pending',
      stockLocked: true,
      stockReduced: false,
      timeline: [
        { status: 'Order Created', time: new Date().toISOString(), note: `Manual ${orderData.orderCategory || 'standard'} order entered by FPO staff` },
        { status: 'Stock Locked', time: new Date().toISOString(), note: 'Stock locked to prevent overselling' },
        ...(isCreditOrder ? [{ status: 'Credit Approved (Net 30)', time: new Date().toISOString(), note: `Due Date: ${dueDate} | PO: ${orderData.poNumber || 'N/A'}` }] : [])
      ]
    };

    // Lock stock immediately (D11 / D25)
    orderData.items.forEach(item => {
      lockStockForItem(item.productId, item.quantity, { scenario: item.scenario, listingId: item.listingId });
    });

    storageService.addRecord(STORAGE_KEYS.ORDERS, newOrder);

    // Sync client stats & wholesale credit utilization if matched to registered client
    if (orderData.buyer?.clientId) {
      const currentClients = storageService.getData(STORAGE_KEYS.CLIENTS) || [];
      const updatedClients = currentClients.map(c => {
        if (c.id !== orderData.buyer.clientId) return c;
        return {
          ...c,
          ordersCount: (Number(c.ordersCount) || 0) + 1,
          lifetimeSpend: (Number(c.lifetimeSpend) || 0) + Number(orderData.grandTotal || 0),
          outstandingBalance: isCreditOrder
            ? (Number(c.outstandingBalance) || 0) + Number(orderData.grandTotal || 0)
            : (Number(c.outstandingBalance) || 0)
        };
      });
      storageService.setData(STORAGE_KEYS.CLIENTS, updatedClients);
    }

    reloadAll();
    showToast(`${orderData.orderCategory === 'Wholesale B2B' ? 'Wholesale ' : ''}Order ${orderId} created successfully.`);
    return newOrder;
  };

  // Order stock movements run on the inventory lots; product totals are re-derived.
  // `lotPref` ({ scenario, listingId } from the order line) points the movement at the
  // lots of the card the buyer ordered from: one Scenario A supplier, or the B warehouse.
  // Products without any lot (catalogue-only stock) fall back to product-level math.
  const applyOrderStockMovement = (rawProductId, qty, lotPref, lotFn, productFn) => {
    const productId = catalogueIdOf(rawProductId);
    const amount = Number(qty) || 0;
    if (amount <= 0) return;
    const currentInv = storageService.getData(STORAGE_KEYS.INVENTORY) || [];
    const hasLots = currentInv.some(i => i.productId === productId);
    if (hasLots) {
      const prod = (storageService.getData(STORAGE_KEYS.PRODUCTS) || []).find(p => p.id === productId);
      const pref = { ...(lotPref || {}), catalogueSalesPrice: Number(prod?.salesPrice ?? prod?.price ?? 0) };
      storageService.setData(STORAGE_KEYS.INVENTORY, lotFn(currentInv, productId, amount, pref));
      syncProductStockFromLots(productId);
      return;
    }
    const currentProducts = storageService.getData(STORAGE_KEYS.PRODUCTS) || [];
    const prod = currentProducts.find(p => p.id === productId);
    if (prod) {
      productFn(prod, amount);
      storageService.setData(STORAGE_KEYS.PRODUCTS, currentProducts);
    }
  };

  // totalStock = stock on hand (sold units already removed); available = total - locked.
  const lockStockForItem = (productId, qty, lotPref) =>
    applyOrderStockMovement(productId, qty, lotPref, lockLotStock, (prod, amount) => {
      const take = Math.min(Number(prod.availableQuantity) || 0, amount);
      prod.lockedQuantity = (Number(prod.lockedQuantity) || 0) + take;
      prod.availableQuantity = Math.max(0, (Number(prod.availableQuantity) || 0) - take);
    });

  const releaseStockForItem = (productId, qty, lotPref) =>
    applyOrderStockMovement(productId, qty, lotPref, releaseLotStock, (prod, amount) => {
      const give = Math.min(Number(prod.lockedQuantity) || 0, amount);
      prod.lockedQuantity = (Number(prod.lockedQuantity) || 0) - give;
      prod.availableQuantity = (Number(prod.availableQuantity) || 0) + give;
    });

  const permanentlyReduceStock = (productId, qty, lotPref) =>
    applyOrderStockMovement(productId, qty, lotPref, consumeLotStock, (prod, amount) => {
      const used = Math.min(Number(prod.lockedQuantity) || 0, amount);
      prod.lockedQuantity = (Number(prod.lockedQuantity) || 0) - used;
      prod.soldQuantity = (Number(prod.soldQuantity) || 0) + used;
      prod.totalStock = Math.max(0, (Number(prod.totalStock) || 0) - used);
      prod.totalQuantity = prod.totalStock;
    });

  // F05 Decision 03 (D07 / C05): How supplier confirms to lock stock for FPO or corrects quantity
  const confirmSupplierStockLock = (invId, { isFullQuantityHeld, confirmedQuantity, confirmationChannel = 'SMS Reply Confirm', notes = '' }) => {
    const currentInv = storageService.getData(STORAGE_KEYS.INVENTORY) || [];
    const inv = currentInv.find(i => i.id === invId);
    if (!inv) return;

    const currentProducts = storageService.getData(STORAGE_KEYS.PRODUCTS) || [];
    const prod = currentProducts.find(p => p.id === inv.productId);
    const supplier = suppliers.find(s => s.id === inv.supplierId || s.name === inv.supplierName);

    const newTotal = isFullQuantityHeld
      ? Number(inv.totalStock)
      : Math.max(Number(inv.lockedQuantity || 0), Number(confirmedQuantity || 0));
    const newAvail = Math.max(0, newTotal - Number(inv.lockedQuantity || 0));

    const historyEntry = {
      action: isFullQuantityHeld
        ? `Supplier Confirmed Full Stock Lock (${newTotal} ${inv.unit}) via ${confirmationChannel}`
        : `F05 Decision 03 No: Quantity corrected from ${inv.totalStock} to ${newTotal} ${inv.unit} via ${confirmationChannel}`,
      quantity: newAvail,
      channel: confirmationChannel,
      notes,
      time: new Date().toISOString()
    };

    const updatedInv = {
      ...inv,
      totalStock: newTotal,
      availableQuantity: newAvail,
      stockStatus: newAvail === 0 ? 'Out of Stock' : 'In Stock',
      supplierLockStatus: isFullQuantityHeld
        ? 'Confirmed & Locked by Supplier'
        : 'Quantity Corrected & Locked (D07)',
      confirmationChannel,
      lastSupplierConfirmedAt: new Date().toISOString(),
      stockLockHistory: [historyEntry, ...(inv.stockLockHistory || [])],
      lastUpdated: new Date().toISOString().split('T')[0]
    };

    storageService.updateRecord(STORAGE_KEYS.INVENTORY, invId, updatedInv);

    if (prod) {
      storageService.updateRecord(STORAGE_KEYS.PRODUCTS, prod.id, {
        supplierLockStatus: updatedInv.supplierLockStatus,
        lastSupplierConfirmedAt: updatedInv.lastSupplierConfirmedAt
      });
      syncProductStockFromLots(prod.id);
    }

    logCommunication({
      channel: confirmationChannel.includes('WhatsApp') ? 'WhatsApp Web' : 'SMS',
      recipientRole: 'Supplier',
      recipientName: inv.supplierName,
      recipientPhone: supplier?.mobile || '+91 94431 82740',
      message: `[Velaan Bay FPO - F05 Stock Lock Recorded]\nDear ${inv.supplierName}, Stock lock confirmed for ${inv.productName}: ${newAvail} ${inv.unit} locked exclusively for FPO Buyer Portal orders via ${confirmationChannel}.`,
      flowTag: 'F05 Decision 03 (C05)',
      entityId: inv.id
    });

    reloadAll();
    showToast(
      isFullQuantityHeld
        ? `Supplier confirmed & locked ${newAvail} ${inv.unit} (${confirmationChannel}).`
        : `Stock adjusted to ${newAvail} ${inv.unit} & synced with Buyer Portal (F05 D07).`
    );
  };

  const toggleInventoryLock = (invId) => {
    const currentInv = storageService.getData(STORAGE_KEYS.INVENTORY) || [];
    const inv = currentInv.find(i => i.id === invId);
    if (!inv) return;

    const currentProducts = storageService.getData(STORAGE_KEYS.PRODUCTS) || [];
    const prod = currentProducts.find(p => p.id === inv.productId);
    const currAvail = Number(inv.availableQuantity) || 0;
    const currLocked = Number(inv.lockedQuantity) || 0;
    // Manual hold (this toggle) is tracked separately from stock locked by open orders,
    // so unlocking never releases quantities reserved for buyers.
    const isCurrentlyLocked = Boolean(inv.isLocked);
    const manualHeld = isCurrentlyLocked
      ? Math.min(currLocked, Number(inv.manualLockedQuantity ?? currLocked) || 0)
      : 0;

    if (!isCurrentlyLocked && currAvail <= 0) {
      showToast(`No available ${inv.productName} stock to lock in this lot.`, 'warning');
      return;
    }

    let newAvail = currAvail;
    let newLocked = currLocked;
    let newManual = 0;
    let newStatusText = '';

    if (isCurrentlyLocked) {
      newAvail = currAvail + manualHeld;
      newLocked = currLocked - manualHeld;
      newStatusText = 'Unlocked / Available';
    } else {
      newManual = currAvail;
      newLocked = currLocked + currAvail;
      newAvail = 0;
      newStatusText = inv.scenario === 'Scenario A' ? 'Confirmed & Locked' : 'Warehouse Locked';
    }

    const updatedInv = {
      ...inv,
      availableQuantity: newAvail,
      lockedQuantity: newLocked,
      manualLockedQuantity: newManual,
      isLocked: !isCurrentlyLocked,
      supplierLockStatus: newStatusText,
      lastUpdated: new Date().toISOString().split('T')[0]
    };
    updatedInv.stockStatus = lotStockStatus(updatedInv);

    storageService.updateRecord(STORAGE_KEYS.INVENTORY, invId, updatedInv);

    if (prod) {
      storageService.updateRecord(STORAGE_KEYS.PRODUCTS, prod.id, { supplierLockStatus: newStatusText });
      syncProductStockFromLots(prod.id);
    }

    reloadAll();
    showToast(
      isCurrentlyLocked
        ? `Unlocked ${manualHeld} ${inv.unit} of ${inv.productName} for sale.`
        : `Locked ${newManual} ${inv.unit} of ${inv.productName}. Buyer Portal shows it as Out of Stock.`
    );
  };

  const toggleOrderStockLock = (orderId) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    if (order.stockReduced) {
      showToast(`Order ${orderId} physical stock was already reduced at Delivery Challan (${order.deliveryChallanId}).`, 'warning');
      return;
    }

    const nextLocked = !order.stockLocked;
    (order.items || []).forEach(item => {
      if (nextLocked) {
        lockStockForItem(item.productId, item.quantity, { scenario: item.scenario, listingId: item.listingId });
      } else {
        releaseStockForItem(item.productId, item.quantity, { scenario: item.scenario, listingId: item.listingId });
      }
    });

    const timeline = [
      ...(order.timeline || []),
      {
        status: nextLocked ? 'Order Stock Locked' : 'Order Lock Released',
        time: new Date().toISOString(),
        note: nextLocked
          ? 'FPO Staff locked inventory quantities exclusively for this order.'
          : 'FPO Staff unlocked reserved stock back to available pool.'
      }
    ];

    storageService.updateRecord(STORAGE_KEYS.ORDERS, orderId, {
      stockLocked: nextLocked,
      timeline
    });

    reloadAll();
    showToast(
      nextLocked
        ? `Order ${orderId} stock LOCKED successfully.`
        : `Order ${orderId} stock lock RELEASED.`,
      nextLocked ? 'success' : 'warning'
    );
  };

  const confirmOrder = (orderId) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    // Ensure stock is locked upon order confirmation
    if (!order.stockLocked && !order.stockReduced) {
      (order.items || []).forEach(item => {
        lockStockForItem(item.productId, item.quantity, { scenario: item.scenario, listingId: item.listingId });
      });
    }

    const timeline = order.timeline || [];
    timeline.push({
      status: 'Order Confirmed',
      time: new Date().toISOString(),
      note: 'FPO Staff confirmed order and ensured stock is locked'
    });

    storageService.updateRecord(STORAGE_KEYS.ORDERS, orderId, {
      orderStatus: 'Confirmed',
      stockLocked: true,
      timeline
    });

    reloadAll();
    showToast(`Order ${orderId} confirmed & stock locked.`);
  };

  // Build (or convert in place) the single GST Tax Invoice for an order.
  // Used when the agent verifies a UPI payment and when the order is fulfilled (DC).
  const upsertTaxInvoiceForOrder = (order, overrides = {}) => {
    const orderId = order.id;
    const buyerName = overrides.buyerName || order.buyer?.name || order.buyerName || order.customerName || 'Customer';
    const buyerPhone = overrides.buyerPhone || order.buyer?.phone || order.buyerPhone || order.customerMobile || '';
    const deliveryAddress = overrides.deliveryAddress || order.buyer?.address || (typeof order.deliveryAddress === 'string'
      ? order.deliveryAddress
      : (order.deliveryAddress?.addressLine1 ? `${order.deliveryAddress.addressLine1}, ${order.deliveryAddress.city}` : 'Direct Customer Delivery'));

    const existingInvoices = storageService.getData(STORAGE_KEYS.INVOICES) || [];
    const existingInvoice = existingInvoices.find(inv => inv.orderId === orderId);
    const alreadyTax = existingInvoice?.invoiceType === 'Tax Invoice';
    const invId = existingInvoice?.id || `INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const gstSummary = calculateOrderGstSummary({
      items: order.items || [],
      deliveryCharges: order.deliveryCharges || order.deliveryFee || 0,
      discountAmount: order.discountAmount || 0,
      gstOverride: order.gstRate !== undefined ? order.gstRate : 'auto'
    });
    const subtotal = order.itemsSubtotal || order.subtotal || gstSummary.rawItemsSubtotal || 0;
    const deliveryFee = order.deliveryCharges || order.deliveryFee || 0;
    const gstRate = order.gstRate !== undefined ? order.gstRate : gstSummary.gstRate;
    const gstAmount = order.gstAmount !== undefined ? order.gstAmount : gstSummary.gstAmount;
    const grandTotal = order.grandTotal || order.totalAmount || order.total || (subtotal - (order.discountAmount || 0) + deliveryFee + gstAmount);
    const firstItem = order.items?.[0] || {};

    const invoice = {
      ...(existingInvoice || {}),
      id: invId,
      invoiceType: 'Tax Invoice',
      proformaNumber: alreadyTax
        ? existingInvoice.proformaNumber
        : (existingInvoice?.proformaNumber || existingInvoice?.invoiceNumber),
      invoiceNumber: alreadyTax
        ? existingInvoice.invoiceNumber
        : `INV/VB/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`,
      orderId,
      clientId: order.buyer?.clientId || existingInvoice?.clientId || '',
      date: alreadyTax ? existingInvoice.date : new Date().toISOString().split('T')[0],
      dueDate: new Date().toISOString().split('T')[0],
      scenario: order.scenario,
      fpoDetails: fpo,
      buyerDetails: {
        name: buyerName,
        phone: buyerPhone,
        address: deliveryAddress,
        gstNumber: order.buyerGstNumber || order.buyer?.gstNumber || ''
      },
      items: (order.items || []).map(item => ({
        productName: item.productName || item.name,
        unitPrice: item.unitPrice || item.price || 0,
        quantity: item.quantity,
        unit: item.unit,
        subtotal: (item.unitPrice || item.price || 0) * item.quantity
      })),
      subtotal,
      discountAmount: order.discountAmount || 0,
      deliveryCharge: deliveryFee,
      deliveryMode: order.deliveryMode || order.deliveryType || '',
      gstRate,
      gstAmount,
      cgst: Number((gstAmount / 2).toFixed(2)),
      sgst: Number((gstAmount / 2).toFixed(2)),
      grandTotal,
      paymentStatus: order.paymentStatus || 'Paid',
      paymentMode: order.paymentMode || 'Direct',
      paymentReference: order.utrNumber || order.paymentReference || order.transactionId || '',
      settlementDetails: order.scenario === 'Scenario A' ? {
        supplierId: firstItem.supplierId,
        supplierName: firstItem.supplierName,
        agreedSupplierPrice: firstItem.supplierPrice,
        deliveredQuantity: firstItem.quantity,
        supplierPayable: (firstItem.supplierPrice || 0) * (firstItem.quantity || 0),
        fpoCommission: ((firstItem.unitPrice || firstItem.price || 0) - (firstItem.supplierPrice || 0)) * (firstItem.quantity || 0),
        settlementStatus: 'Pending Disbursement'
      } : null
    };

    if (existingInvoice) {
      storageService.updateRecord(STORAGE_KEYS.INVOICES, existingInvoice.id, invoice);
    } else {
      storageService.addRecord(STORAGE_KEYS.INVOICES, invoice);
    }
    return { invoice, existingInvoice, alreadyTax };
  };

  // Push a notification that appears in the Buyer Portal bell
  const notifyBuyer = (order, { channel, message, flowTag }) => {
    const current = storageService.getData(STORAGE_KEYS.NOTIFICATIONS) || [];
    const entry = {
      id: `MSG-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      timestamp: new Date().toISOString(),
      channel,
      recipientRole: 'Buyer',
      recipientName: order.buyer?.name || order.buyerName || order.customerName || 'Buyer',
      recipientPhone: order.buyer?.phone || order.buyerPhone || order.customerMobile || '',
      message,
      flowTag,
      entityId: order.id,
      route: `/agent/orders/${order.id}`,
      buyerRoute: `/buyer/orders/${order.id}`,
      isReadByAgent: true,
      isReadByBuyer: false,
      status: 'Sent'
    };
    storageService.setData(STORAGE_KEYS.NOTIFICATIONS, [entry, ...current].slice(0, 100));
  };

  // Agent verifies (or rejects) the buyer's UPI screenshot + UTR.
  // On verification the GST Tax Invoice is generated and shared with the buyer.
  const verifyPayment = (orderId, verified = true, reason = '') => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    const timeline = [...(order.timeline || [])];
    const utr = order.utrNumber || order.transactionId || order.paymentReference || '';
    const amount = Number(order.grandTotal || order.totalAmount || order.total || 0).toLocaleString('en-IN');

    if (verified) {
      const verifiedAt = new Date().toISOString();
      const { invoice } = upsertTaxInvoiceForOrder({ ...order, paymentStatus: 'Paid' });

      timeline.push({
        status: 'Payment Verified',
        time: verifiedAt,
        note: `Agent verified UPI receipt (UTR ${utr || 'N/A'}) against the uploaded screenshot. Tax Invoice ${invoice.invoiceNumber} generated.`
      });

      storageService.updateRecord(STORAGE_KEYS.ORDERS, orderId, {
        paymentStatus: 'Paid',
        orderStatus: 'Payment Verified',
        status: 'Confirmed',
        paymentVerifiedAt: verifiedAt,
        paymentRejectionReason: '',
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        invoiceGenerated: true,
        timeline
      });

      notifyBuyer(order, {
        channel: 'Payment Verified',
        flowTag: 'UPI Payment Verified',
        message: `Payment of ₹${amount} for order ${orderId} (UTR ${utr || 'N/A'}) is verified. Tax Invoice ${invoice.invoiceNumber} is ready to download.`
      });
      showToast(`Payment for ${orderId} verified. Tax Invoice ${invoice.invoiceNumber} generated.`);
    } else {
      const why = (reason || '').trim() || 'Uploaded payment evidence could not be matched in the bank statement.';
      timeline.push({
        status: 'Payment Rejected',
        time: new Date().toISOString(),
        note: `UPI payment (UTR ${utr || 'N/A'}) rejected. Reason: ${why}`
      });

      storageService.updateRecord(STORAGE_KEYS.ORDERS, orderId, {
        paymentStatus: 'Payment Rejected',
        paymentRejectionReason: why,
        timeline
      });

      notifyBuyer(order, {
        channel: 'Payment Rejected',
        flowTag: 'UPI Payment Rejected',
        message: `Payment proof for order ${orderId} (₹${amount}) was rejected: ${why} Please re-upload the correct screenshot and UTR number.`
      });
      showToast(`Payment for ${orderId} rejected. Buyer notified to re-upload proof.`, 'warning');
    }

    reloadAll();
  };

  const cancelOrder = (orderId, reason = 'Buyer requested cancellation') => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    // Release locked stock (D12)
    if (order.stockLocked && !order.stockReduced) {
      order.items?.forEach(item => {
        releaseStockForItem(item.productId, item.quantity, { scenario: item.scenario, listingId: item.listingId });
      });
    }

    const timeline = order.timeline || [];
    timeline.push({
      status: 'Cancelled',
      time: new Date().toISOString(),
      note: `Order cancelled. Reason: ${reason}. Locked stock released back to available inventory.`
    });

    storageService.updateRecord(STORAGE_KEYS.ORDERS, orderId, {
      orderStatus: 'Cancelled',
      stockLocked: false,
      timeline
    });

    reloadAll();
    showToast(`Order ${orderId} cancelled. Stock released.`, 'warning');
  };

  // Delivery Challan Generation (F12)
  const generateDeliveryChallan = (orderId, deliveryDetails) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    const dcId = `DC-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const challanNumber = `DC/VB/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`;

    const buyerName = order.buyer?.name || order.buyerName || order.customerName || 'Customer';
    const buyerPhone = order.buyer?.phone || order.buyerPhone || order.customerMobile || '+91 94421 88990';
    const deliveryAddress = order.buyer?.address || (typeof order.deliveryAddress === 'string' ? order.deliveryAddress : (order.deliveryAddress?.addressLine1 ? `${order.deliveryAddress.addressLine1}, ${order.deliveryAddress.city}` : 'Direct Customer Delivery'));

    const newDC = {
      id: dcId,
      orderId,
      challanNumber,
      date: new Date().toISOString().split('T')[0],
      buyerName: buyerName,
      buyerPhone: buyerPhone,
      deliveryAddress: deliveryAddress,
      pickupAddress: deliveryDetails.pickupAddress || order.items[0]?.pickupAddress || fpo?.address || 'Velaan Bay Central Hub',
      deliveryMethod: deliveryDetails.deliveryMethod || order.deliveryMode || 'FPO Fleet Dispatch',
      vehicleNumber: deliveryDetails.vehicleNumber || 'TN-38-BZ-4102',
      driverName: deliveryDetails.driverName || 'S. Murugan (FPO Logistics)',
      driverPhone: deliveryDetails.driverPhone || '+91 96299 55667',
      scenario: order.scenario,
      supplierId: order.items?.[0]?.supplierId || '',
      supplierName: order.items?.[0]?.supplierName || order.items?.[0]?.sellerName || 'Velaan Bay FPO',
      items: (order.items || []).map(i => ({
        productName: i.productName || i.name,
        quantity: i.quantity,
        unit: i.unit,
        supplier: i.supplierName || i.sellerName || 'Velaan Bay FPO'
      })),
      status: 'Generated',
      shareHistory: [],
      notes: deliveryDetails.notes || 'Handle agricultural perishables with care.'
    };

    storageService.addRecord(STORAGE_KEYS.DELIVERIES, newDC);

    // Stock reduction at DC creation (Slide 20, C14 rule)
    if (!order.stockReduced) {
      order.items?.forEach(item => {
        permanentlyReduceStock(item.productId, item.quantity, { scenario: item.scenario, listingId: item.listingId });
      });
    }

    // Generate Invoice automatically with GST calculation (F13 / F08 Step 5 / F09)
    // If an invoice already exists for this order (Proforma raised at checkout, or the
    // Tax Invoice issued at UPI payment verification) reuse that same record.
    const { invoice: newInvoice, existingInvoice, alreadyTax } = upsertTaxInvoiceForOrder(order, {
      buyerName,
      buyerPhone,
      deliveryAddress
    });
    const invId = newInvoice.id;

    // Update order status and attach live delivery info
    const timeline = order.timeline || [];
    timeline.push({
      status: ORDER_FULFILLED_STATUS,
      time: new Date().toISOString(),
      note: `Delivery Challan ${challanNumber} generated. Vehicle: ${newDC.vehicleNumber}, Driver: ${newDC.driverName}. Physical stock permanently reduced. ${existingInvoice && !alreadyTax ? `Proforma Invoice ${newInvoice.proformaNumber} converted to Tax Invoice ${newInvoice.invoiceNumber}.` : `Tax Invoice ${newInvoice.invoiceNumber} issued.`}`
    });

    storageService.updateRecord(STORAGE_KEYS.ORDERS, orderId, {
      orderStatus: ORDER_FULFILLED_STATUS,
      status: 'Dispatched',
      deliveryMethod: newDC.deliveryMethod,
      deliveryChallanId: dcId,
      invoiceId: invId,
      stockReduced: true,
      deliveryDetails: {
        vehicleNumber: newDC.vehicleNumber,
        driverName: newDC.driverName,
        driverPhone: newDC.driverPhone,
        challanNumber: challanNumber
      },
      timeline
    });

    reloadAll();
    showToast(`Order ${orderId} fulfilled. Tax Invoice ${newInvoice.invoiceNumber} issued.`);
    return { dc: newDC, invoice: newInvoice };
  };

  const markOrderDelivered = (orderId) => {
    // Read the saved order — it may have just been updated (e.g. the last supplier
    // leg confirmed) before React state caught up.
    const order = (storageService.getData(STORAGE_KEYS.ORDERS) || []).find(o => o.id === orderId) ||
      orders.find(o => o.id === orderId);
    if (!order) return;

    const timeline = order.timeline || [];
    timeline.push({
      status: 'Delivered',
      time: new Date().toISOString(),
      note: 'Goods safely handed over to buyer. Proof of delivery logged.'
    });

    // Every Scenario A supplier leg is complete once the order is delivered.
    const deliveredAt = new Date().toISOString();
    const supplierDispatch = { ...(order.supplierDispatch || {}) };
    buildScenarioAPayables(order, suppliers).forEach(p => {
      const leg = getSupplierDispatch(order, p.supplierKey);
      if (leg.status !== 'Delivered to Buyer') {
        supplierDispatch[p.supplierKey] = {
          ...leg,
          status: 'Delivered to Buyer',
          updatedAt: deliveredAt,
          history: [...(leg.history || []), { status: 'Delivered to Buyer', time: deliveredAt, note: 'Order marked delivered' }]
        };
      }
    });

    storageService.updateRecord(STORAGE_KEYS.ORDERS, orderId, {
      orderStatus: 'Delivered',
      timeline,
      supplierDispatch
    });

    // Update DC status
    if (order.deliveryChallanId) {
      storageService.updateRecord(STORAGE_KEYS.DELIVERIES, order.deliveryChallanId, {
        status: 'Delivered'
      });
    }

    // Trigger settlement ledger update (F14 & F24)
    const currentLedgers = storageService.getData(STORAGE_KEYS.LEDGERS) || { supplierLedger: [], fpoCommissionLedger: [] };
    const item = order.items[0];
    if (item) {
      // Scenario A: one payable per supplier, upserted so an early/partial payout made
      // before delivery is kept (never a second payable for the same order).
      const deliveredOrder = { ...order, orderStatus: 'Delivered' };
      const aPayables = buildScenarioAPayables(deliveredOrder, suppliers);
      aPayables.forEach(p => {
        const idx = currentLedgers.supplierLedger.findIndex(e => e.id === p.id);
        const existing = idx >= 0 ? currentLedgers.supplierLedger[idx] : null;
        const merged = withPayoutStatus({
          ...(existing || {}),
          ...p,
          payments: existing?.payments || [],
          debitAmount: existing?.debitAmount || 0,
          deliveredAt
        });
        if (idx >= 0) currentLedgers.supplierLedger[idx] = merged;
        else currentLedgers.supplierLedger.unshift(merged);
      });

      const qty = Number(item.quantity) || 1;
      const sellRate = Number(item.unitPrice || item.price || 0);
      const baseCostRate = Number(item.supplierPrice || item.agreedSupplierPrice || item.purchasePrice || 0);
      const orderTotal = Number(order.grandTotal || sellRate * qty);
      const payable = baseCostRate * qty;
      const comm = Math.max(0, (sellRate - baseCostRate) * qty);
      const buyerPaidDone = isBuyerPaymentComplete(deliveredOrder);
      const supObj = suppliers.find(s => s.id === item.supplierId || s.name === item.supplierName);

      const transportCharges = Number(order.deliveryCharges ?? order.deliveryFee ?? 0);
      const gstAmount = Number(order.gstAmount ?? 0);
      const gstRate = Number(order.gstRate ?? 0);
      const gatewayFee = Number(order.gatewayFee ?? 0);
      const produceSubtotal = Number(order.itemsSubtotal ?? order.subtotal ?? (sellRate * qty));

      if (aPayables.length > 0) {
        currentLedgers.fpoCommissionLedger.unshift({
          id: `FCL-${Date.now()}`,
          date: new Date().toISOString().split('T')[0],
          orderId: order.id,
          scenario: 'Scenario A',
          produceSubtotal,
          transportCharges,
          gstRate,
          gstAmount,
          gatewayFee,
          salesAmount: orderTotal,
          supplierPayable: aPayables.reduce((acc, p) => acc + p.creditAmount, 0),
          commissionEarned: aPayables.reduce((acc, p) => acc + p.commissionObtained, 0),
          buyerPaymentStatus: order.paymentStatus || 'Paid',
          status: buyerPaidDone ? 'Realized' : 'Pending Buyer Payment'
        });
      } else {
        // Scenario B: Record selling price vs base cost + transport & GST charges
        currentLedgers.fpoCommissionLedger.unshift({
          id: `FCL-${Date.now()}`,
          date: new Date().toISOString().split('T')[0],
          orderId: order.id,
          scenario: 'Scenario B',
          produceSubtotal,
          transportCharges,
          gstRate,
          gstAmount,
          gatewayFee,
          salesAmount: orderTotal,
          supplierPayable: payable,
          commissionEarned: comm,
          agreedPaymentCycle: supObj?.agreedPaymentCycle || 'Net 15 Days',
          status: 'Realized (FPO Margin)'
        });
      }

      storageService.setData(STORAGE_KEYS.LEDGERS, currentLedgers);
    }

    reloadAll();
    showToast(`Order ${orderId} marked Delivered. Ledgers updated.`);
  };

  // F12 DC Sharing via SMS or WhatsApp Web based on Delivery Mode
  const shareDeliveryChallan = (dcId, { channel, targetRole, recipientName, recipientPhone, message }) => {
    const dc = (storageService.getData(STORAGE_KEYS.DELIVERIES) || []).find(d => d.id === dcId);
    if (!dc) return;

    const shareEntry = {
      id: `DCS-${Date.now()}`,
      channel,
      targetRole,
      recipientName,
      recipientPhone,
      sentAt: new Date().toISOString()
    };

    const shareHistory = [shareEntry, ...(dc.shareHistory || [])];
    storageService.updateRecord(STORAGE_KEYS.DELIVERIES, dcId, { shareHistory });

    // Record share in Order timeline as well
    const order = (storageService.getData(STORAGE_KEYS.ORDERS) || []).find(o => o.id === dc.orderId);
    if (order) {
      const timeline = order.timeline || [];
      timeline.push({
        status: `DC Shared (${targetRole === 'supplier' ? 'Supplier' : 'Buyer'})`,
        time: new Date().toISOString(),
        note: `DC ${dc.challanNumber} sent to ${targetRole} (${recipientName}) via ${channel} (${recipientPhone}).`
      });
      storageService.updateRecord(STORAGE_KEYS.ORDERS, order.id, { timeline });
    }

    logCommunication({
      channel,
      recipientRole: targetRole === 'supplier' ? 'Supplier' : 'Buyer',
      recipientName,
      recipientPhone,
      message,
      flowTag: 'F12 DC Dispatch',
      entityId: dc.challanNumber
    });

    reloadAll();
  };

  // Complaint Resolution (F15, F25) -> Records action against Listing, Supplier, and Order!
  const resolveComplaint = (complaintId, isValid, outcome, notes) => {
    const complaint = complaints.find(c => c.id === complaintId);
    if (!complaint) return;

    let tagAction = 'No Tag Change';
    const currentSuppliers = storageService.getData(STORAGE_KEYS.SUPPLIERS) || [];
    const matchedSupplier = currentSuppliers.find(
      s => s.id === complaint.supplierId || s.name === complaint.supplierName
    );

    // Scenario A: If valid complaint, remove FPO/GI listing tag (F15 / D18 / C11)
    if (complaint.scenario === 'Scenario A' && isValid) {
      const rule = settings?.c11_complaintsAndTags?.tagToRemove || 'Both FPO & GI Tags';
      tagAction = `${rule} Removed from Supplier Listing`;

      // Step 4: Remove tag from matching product(s) in catalogue
      const currentProducts = storageService.getData(STORAGE_KEYS.PRODUCTS) || [];
      let updatedAnyProd = false;
      const updatedProducts = currentProducts.map(prod => {
        const matchesProd =
          prod.id === complaint.productId ||
          (complaint.supplierId && prod.supplierId === complaint.supplierId) ||
          prod.sellerName === complaint.supplierName;

        if (!matchesProd) return prod;
        updatedAnyProd = true;
        return {
          ...prod,
          fpoTag: rule === 'GI Tag Only' ? prod.fpoTag : false,
          giTag: rule === 'FPO Tag Only' ? prod.giTag : false,
          tagRemovedReason: `F15 Complaint ${complaintId}: ${notes}`
        };
      });

      if (updatedAnyProd) {
        storageService.setData(STORAGE_KEYS.PRODUCTS, updatedProducts);
      }
    }

    const resolvedAt = new Date().toISOString();

    // Update Complaint record
    storageService.updateRecord(STORAGE_KEYS.COMPLAINTS, complaintId, {
      status: isValid ? 'Resolved - Valid' : 'Closed - Rejected',
      isValid,
      outcome: isValid ? outcome : 'Complaint Rejected',
      investigationNotes: notes,
      tagActionTaken: tagAction,
      resolvedAt,
      recordedAgainst: {
        supplierId: matchedSupplier?.id || complaint.supplierId || 'N/A',
        supplierName: complaint.supplierName,
        orderId: complaint.orderId,
        catalogueUpdated: complaint.scenario === 'Scenario A' && isValid
      }
    });

    // F15 Step 6 / F25 Step 5: Record complaint result against SUPPLIER record
    if (matchedSupplier) {
      const historyEntry = {
        complaintId,
        orderId: complaint.orderId,
        productName: complaint.productName,
        category: complaint.category,
        scenario: complaint.scenario,
        verdict: isValid ? 'Valid (Defect Confirmed)' : 'Rejected (No Defect)',
        outcome: isValid ? outcome : 'No Remediation Required',
        tagActionTaken: tagAction,
        notes,
        recordedAt: resolvedAt
      };
      const updatedComplaintHistory = [historyEntry, ...(matchedSupplier.complaintHistory || [])];
      storageService.updateRecord(STORAGE_KEYS.SUPPLIERS, matchedSupplier.id, {
        complaintHistory: updatedComplaintHistory,
        tagStatus:
          complaint.scenario === 'Scenario A' && isValid
            ? 'Tags Suspended (F15)'
            : matchedSupplier.tagStatus || 'Active Tags Verified'
      });
    }

    // F15 Step 6 / F25 Step 5: Record complaint result against ORDER timeline & complaintActions
    const linkedOrder = (storageService.getData(STORAGE_KEYS.ORDERS) || []).find(o => o.id === complaint.orderId);
    if (linkedOrder) {
      const timeline = linkedOrder.timeline || [];
      timeline.push({
        status: isValid ? `Complaint Upheld (${complaintId})` : `Complaint Closed (${complaintId})`,
        time: resolvedAt,
        note: `Verdict: ${isValid ? 'Valid' : 'Rejected'} • Outcome: ${isValid ? outcome : 'Closed'} • Tag Action: ${tagAction} • Notes: ${notes}`
      });
      const complaintActions = [
        {
          complaintId,
          verdict: isValid ? 'Valid' : 'Rejected',
          outcome: isValid ? outcome : 'Rejected',
          tagActionTaken: tagAction,
          notes,
          recordedAt: resolvedAt
        },
        ...(linkedOrder.complaintActions || [])
      ];
      storageService.updateRecord(STORAGE_KEYS.ORDERS, linkedOrder.id, {
        timeline,
        complaintActions
      });
    }

    // Log SMS notice to Supplier on complaint outcome
    logCommunication({
      channel: 'SMS',
      recipientRole: 'Supplier',
      recipientName: complaint.supplierName,
      recipientPhone: matchedSupplier?.mobile || '+91 94431 82740',
      message: buildComplaintNoticeMessage({
        complaint,
        targetRole: 'supplier',
        isValid,
        outcome,
        tagAction,
        notes,
        fpoName: fpo?.shortTitle || fpo?.name
      }),
      flowTag: complaint.scenario === 'Scenario A' ? 'F15 Complaint Governance' : 'F25 Investigation',
      entityId: complaintId
    });

    reloadAll();
    showToast(`Complaint ${complaintId} recorded against Order & Supplier. ${tagAction}.`);
  };

  // C11: Restore suspended FPO / GI tags on supplier & products after audit
  const restoreSupplierTags = (supplierId, restoreNotes = 'Corrective audit passed') => {
    const supplier = suppliers.find(s => s.id === supplierId);
    if (!supplier) return;

    storageService.updateRecord(STORAGE_KEYS.SUPPLIERS, supplierId, {
      tagStatus: 'Active Tags Verified',
      lastTagRestoredAt: new Date().toISOString(),
      lastTagRestoreNotes: restoreNotes
    });

    const currentProducts = storageService.getData(STORAGE_KEYS.PRODUCTS) || [];
    const updatedProducts = currentProducts.map(p => {
      if (p.supplierId === supplierId || p.sellerName === supplier.name) {
        return {
          ...p,
          fpoTag: true,
          giTag: supplier.giEligibility || false,
          tagRemovedReason: ''
        };
      }
      return p;
    });
    storageService.setData(STORAGE_KEYS.PRODUCTS, updatedProducts);

    reloadAll();
    showToast(`FPO & GI tags restored for ${supplier.name}.`);
  };

  // Settings Updates (C01-C15)
  const updateSettings = (key, val) => {
    const updated = { ...settings, [key]: val };
    storageService.setData(STORAGE_KEYS.SETTINGS, updated);
    setSettings(updated);
    showToast('Open Decisions configuration saved.');
  };

  // Agent Discount & Coupon Management (Add, Update, Delete, Toggle) -> Live Synced to Buyer Portal
  const addDiscount = (discData) => {
    const newDisc = {
      ...discData,
      id: `DISC-${Date.now().toString().slice(-5)}`,
      code: (discData.code || '').trim().toUpperCase(),
      value: Number(discData.value) || 0,
      minOrder: Number(discData.minOrder) || 0,
      maxDiscount: Number(discData.maxDiscount) || 0,
      isActive: discData.isActive !== false,
      createdAt: new Date().toISOString()
    };
    const current = storageService.getData(STORAGE_KEYS.DISCOUNTS) || discounts;
    const updated = [newDisc, ...current];
    storageService.setData(STORAGE_KEYS.DISCOUNTS, updated);
    setDiscounts(updated);
    showToast(`Discount "${newDisc.code}" added & synced to Buyer Portal!`);
    return newDisc;
  };

  const updateDiscount = (id, updates) => {
    const current = storageService.getData(STORAGE_KEYS.DISCOUNTS) || discounts;
    const updated = current.map(d =>
      d.id === id
        ? {
            ...d,
            ...updates,
            code: updates.code ? updates.code.trim().toUpperCase() : d.code,
            value: updates.value !== undefined ? Number(updates.value) : d.value,
            minOrder: updates.minOrder !== undefined ? Number(updates.minOrder) : d.minOrder,
            maxDiscount: updates.maxDiscount !== undefined ? Number(updates.maxDiscount) : d.maxDiscount,
            updatedAt: new Date().toISOString()
          }
        : d
    );
    storageService.setData(STORAGE_KEYS.DISCOUNTS, updated);
    setDiscounts(updated);
    showToast('Discount updated & synced to Buyer Portal!');
    return true;
  };

  const deleteDiscount = (id) => {
    const current = storageService.getData(STORAGE_KEYS.DISCOUNTS) || discounts;
    const updated = current.filter(d => d.id !== id);
    storageService.setData(STORAGE_KEYS.DISCOUNTS, updated);
    setDiscounts(updated);
    showToast('Discount removed.', 'warning');
  };

  // C12: Fulfill Buyer "Notify Me" Request & Restock Product / Inventory
  const fulfillStockRequestAndRestock = (requestId, { restockQuantity, notes = '' }) => {
    const reqList = storageService.getData(STORAGE_KEYS.STOCK_REQUESTS) || [];
    const targetReq = reqList.find(r => r.id === requestId);
    if (!targetReq) return null;

    const addQty = Math.max(1, Number(restockQuantity) || Number(targetReq.requestedQuantity) || 50);

    // 1. Restock the FPO warehouse lot (Scenario B) — created if the product had none —
    //    then re-derive the catalogue product so the Buyer Portal shows it In Stock.
    const catalogueProduct = (storageService.getData(STORAGE_KEYS.PRODUCTS) || []).find(p => p.id === targetReq.productId);
    if (!catalogueProduct) {
      showToast(`"${targetReq.productName}" is no longer in the Product Catalogue.`, 'error');
      return null;
    }
    const { inventory: restockedInv } = restockWarehouseLot(
      storageService.getData(STORAGE_KEYS.INVENTORY) || [],
      catalogueProduct,
      addQty,
      { fpoWarehouse: fpo?.address, notes: notes || `Restock for buyer request ${requestId}` }
    );
    storageService.setData(STORAGE_KEYS.INVENTORY, restockedInv);
    storageService.updateRecord(STORAGE_KEYS.PRODUCTS, catalogueProduct.id, { status: 'Published' });
    const updatedProduct = syncProductStockFromLots(catalogueProduct.id);

    // 2. Mark this request — and every other buyer waiting on the product — notified.
    const notified = notifyWaitingBuyers(targetReq.productId, addQty, notes, requestId);

    reloadAll();
    const others = notified.length - 1;
    showToast(`Added +${addQty} ${targetReq.unit} to "${targetReq.productName}" & notified ${others > 0 ? `${others + 1} waiting buyers` : 'the buyer'}.`);
    return { request: notified.find(r => r.id === requestId), product: updatedProduct };
  };

  // C12: When stock returns, every open "Notify Me" ask for the product is marked
  // "Restocked & Notified" and the buyer gets an in-app Back-in-Stock alert.
  // `primaryRequestId` is always included (even if it was already notified before).
  const notifyWaitingBuyers = (productId, addQty, notes = '', primaryRequestId = null) => {
    const reqList = storageService.getData(STORAGE_KEYS.STOCK_REQUESTS) || [];
    const now = new Date().toISOString();
    const notified = [];
    const updatedReqs = reqList.map(r => {
      const isOpen = r.status === 'Pending' || r.status === 'ETA Shared';
      if (r.productId !== productId || (!isOpen && r.id !== primaryRequestId)) return r;
      const next = { ...r, status: 'Restocked & Notified', restockedQuantity: addQty, fulfilledAt: now, agentNotes: notes };
      notified.push(next);
      return next;
    });
    if (notified.length === 0) return notified;
    storageService.setData(STORAGE_KEYS.STOCK_REQUESTS, updatedReqs);
    notified.forEach(r => {
      logCommunication({
        channel: r.preferredChannel || 'WhatsApp Web',
        recipientRole: 'Buyer',
        recipientName: r.buyerBusinessName || r.buyerName,
        recipientPhone: r.buyerPhone,
        message: `Back in Stock! "${r.productName}" restocked with +${addQty} ${r.unit}. Click to order now!`,
        flowTag: 'C12 Restock Alert',
        entityId: r.id,
        route: '/agent/inventory?tab=requests',
        buyerRoute: `/buyer/product/${r.productId}`
      });
    });
    return notified;
  };

  // F19: Restock a specific FPO warehouse (Scenario B) lot directly from the Inventory Matrix.
  const restockInventoryLot = (invId, { quantity, notes = '' }) => {
    const currentInv = storageService.getData(STORAGE_KEYS.INVENTORY) || [];
    const lot = currentInv.find(i => i.id === invId);
    const addQty = Math.max(0, Number(quantity) || 0);
    if (!lot || addQty <= 0) {
      showToast('Enter a restock quantity greater than zero.', 'error');
      return null;
    }
    const now = new Date().toISOString();
    const updatedLot = {
      ...lot,
      availableQuantity: (Number(lot.availableQuantity) || 0) + addQty,
      totalStock: (Number(lot.totalStock) || 0) + addQty,
      acceptedQuantity: (Number(lot.acceptedQuantity) || 0) + addQty,
      restockHistory: [{ quantity: addQty, notes, time: now }, ...(lot.restockHistory || [])],
      lastUpdated: now.split('T')[0]
    };
    updatedLot.stockStatus = lotStockStatus(updatedLot);
    storageService.updateRecord(STORAGE_KEYS.INVENTORY, invId, updatedLot);
    const product = syncProductStockFromLots(lot.productId);
    const notified = notifyWaitingBuyers(lot.productId, addQty, notes);

    reloadAll();
    showToast(
      notified.length > 0
        ? `Restocked +${addQty} ${lot.unit} of ${lot.productName}. ${notified.length} waiting buyer(s) notified.`
        : `Restocked +${addQty} ${lot.unit} of ${lot.productName}. Live in Buyer Portal.`
    );
    return { lot: updatedLot, product, notified };
  };

  // F14 / F24: Record a payout to a supplier against a payable (full or partial).
  // `entry` is a payable row as shown on screen (it may not be saved yet — e.g. a
  // Scenario A order that is paid but not delivered). Returns the updated entry.
  const recordSupplierPayment = (entry, { amount, mode, reference = '', paidOn, notes = '' }) => {
    if (!entry) return null;
    const check = canPaySupplier(entry);
    if (!check.ok) {
      showToast(check.reason, 'error');
      return null;
    }
    const payAmount = Math.round((Number(amount) || 0) * 100) / 100;
    const balance = Number(entry.balance) || 0;
    if (!(payAmount > 0)) {
      showToast('Enter the amount paid to the supplier.', 'error');
      return null;
    }
    if (payAmount > balance) {
      showToast(`Amount ₹${payAmount} is more than the balance due ₹${balance}.`, 'error');
      return null;
    }
    const ref = String(reference || '').trim();
    if (mode !== 'Cash' && !ref) {
      showToast(`Enter the ${mode === 'Cheque' ? 'cheque number' : 'UTR / transaction reference'} for this payment.`, 'error');
      return null;
    }

    const now = new Date().toISOString();
    const payment = {
      id: `SPAY-${Date.now()}`,
      amount: payAmount,
      mode,
      reference: ref,
      paidOn: paidOn || now.split('T')[0],
      notes: String(notes || '').trim(),
      recordedAt: now,
      recordedBy: storageService.getData(STORAGE_KEYS.AUTH)?.user?.name || 'FPO Admin'
    };

    // Strip view-only fields before saving a row that was computed on screen.
    // eslint-disable-next-line no-unused-vars
    const { dueMeta, isVirtualOrderRow, isVirtualInvRow, ...base } = entry;
    const currentLedgers = storageService.getData(STORAGE_KEYS.LEDGERS) || { supplierLedger: [], fpoCommissionLedger: [] };
    const list = currentLedgers.supplierLedger || [];
    const idx = list.findIndex(e => e.id === entry.id);
    const stored = idx >= 0 ? list[idx] : { ...base, payments: [], debitAmount: 0 };
    const updated = withPayoutStatus({
      ...stored,
      buyerPaymentCompleted: entry.buyerPaymentCompleted ?? stored.buyerPaymentCompleted,
      payments: [...(stored.payments || []), payment],
      paymentRef: ref || stored.paymentRef,
      paymentMode: mode,
      paidAt: now
    });
    const nextList = idx >= 0 ? list.map((e, i) => (i === idx ? updated : e)) : [updated, ...list];
    storageService.setData(STORAGE_KEYS.LEDGERS, { ...currentLedgers, supplierLedger: nextList });

    // Scenario A: note the supplier payout on the order timeline.
    if (entry.orderId) {
      const order = (storageService.getData(STORAGE_KEYS.ORDERS) || []).find(o => o.id === entry.orderId);
      if (order) {
        storageService.updateRecord(STORAGE_KEYS.ORDERS, order.id, {
          timeline: [
            ...(order.timeline || []),
            {
              status: updated.balance > 0 ? 'Supplier Partially Paid' : 'Supplier Paid',
              time: now,
              note: `₹${payAmount.toLocaleString('en-IN')} paid to ${entry.supplierName} via ${mode}${ref ? ` (Ref ${ref})` : ''}. Balance ₹${updated.balance.toLocaleString('en-IN')}.`
            }
          ]
        });
      }
    }

    const sup = suppliers.find(s => s.id === entry.supplierId || s.name === entry.supplierName);
    logCommunication({
      channel: 'Supplier Payout',
      recipientRole: 'Supplier',
      recipientName: entry.supplierName,
      recipientPhone: sup?.mobile || '',
      message: `Paid ₹${payAmount.toLocaleString('en-IN')} to ${entry.supplierName} via ${mode}${ref ? ` (Ref ${ref})` : ''} for ${entry.orderId || entry.productName}. Balance due ₹${updated.balance.toLocaleString('en-IN')}.`,
      flowTag: entry.scenario === 'Scenario A' ? 'F14 Supplier Settlement' : 'F24 Supplier Payment Cycle',
      entityId: entry.id,
      route: '/agent/accounts'
    });

    reloadAll();
    showToast(
      updated.balance > 0
        ? `Paid ₹${payAmount.toLocaleString('en-IN')} to ${entry.supplierName}. Balance ₹${updated.balance.toLocaleString('en-IN')} still due.`
        : `${entry.supplierName} fully paid (₹${Number(updated.creditAmount).toLocaleString('en-IN')}).`
    );
    return { ...updated, lastPayment: payment };
  };

  // Scenario A: track one supplier's leg of an order — who ships (supplier direct or
  // FPO pickup) and how far it has got. Buyers are alerted when it is dispatched / delivered.
  const updateSupplierDispatch = (orderId, supplierKey, { status, mode, trackingNo = '', notes = '' }) => {
    const order = (storageService.getData(STORAGE_KEYS.ORDERS) || []).find(o => o.id === orderId);
    if (!order) return null;
    if (status && !SUPPLIER_DISPATCH_STEPS.includes(status)) return null;
    const leg = getSupplierDispatch(order, supplierKey);
    const payable = buildScenarioAPayables(order, suppliers).find(p => p.supplierKey === supplierKey);
    const supplierName = payable?.supplierName || 'Supplier';
    const now = new Date().toISOString();
    const nextStatus = status || leg.status;
    const nextLeg = {
      ...leg,
      status: nextStatus,
      mode: mode || leg.mode,
      trackingNo: trackingNo || leg.trackingNo || '',
      updatedAt: now,
      history: [
        ...(leg.history || []),
        { status: nextStatus, mode: mode || leg.mode, trackingNo, notes, time: now }
      ]
    };
    storageService.updateRecord(STORAGE_KEYS.ORDERS, orderId, {
      supplierDispatch: { ...(order.supplierDispatch || {}), [supplierKey]: nextLeg },
      timeline: [
        ...(order.timeline || []),
        {
          status: `Supplier: ${nextStatus}`,
          time: now,
          note: `${supplierName} (${nextLeg.mode})${nextLeg.trackingNo ? ` • Tracking ${nextLeg.trackingNo}` : ''}${notes ? ` • ${notes}` : ''}`
        }
      ]
    });

    if (nextStatus === 'Dispatched' || nextStatus === 'Delivered to Buyer') {
      logCommunication({
        channel: 'Order Update',
        recipientRole: 'Buyer',
        recipientName: order.buyer?.name || order.buyerName || order.customerName || 'Buyer',
        recipientPhone: order.buyer?.phone || order.buyerPhone || '',
        message: nextStatus === 'Dispatched'
          ? `Your order ${orderId}: ${payable?.productName || 'items'} dispatched by ${supplierName}${nextLeg.trackingNo ? ` (Tracking ${nextLeg.trackingNo})` : ''}.`
          : `Your order ${orderId}: ${payable?.productName || 'items'} from ${supplierName} delivered.`,
        flowTag: 'Supplier Direct Delivery',
        entityId: orderId,
        route: '/agent/invoices',
        buyerRoute: `/buyer/orders/${orderId}`
      });
    }

    // Scenario A: once every supplier has delivered, close the order — provided the
    // Delivery Challan / Tax Invoice exists and every item is supplier-site stock.
    const savedOrder = (storageService.getData(STORAGE_KEYS.ORDERS) || []).find(o => o.id === orderId);
    const allPayables = buildScenarioAPayables(savedOrder, suppliers);
    const allItemsScenarioA = allPayables.length > 0 &&
      (savedOrder?.items || []).every(i => !isScenarioB(i.scenario || savedOrder.scenario));
    const allDelivered = allPayables.length > 0 &&
      allPayables.every(p => getSupplierDispatch(savedOrder, p.supplierKey).status === 'Delivered to Buyer');
    if (
      allDelivered && allItemsScenarioA && savedOrder.deliveryChallanId &&
      !['Delivered', 'Cancelled'].includes(savedOrder.orderStatus)
    ) {
      markOrderDelivered(orderId); // reloads state and announces the delivered order
      return nextLeg;
    }

    reloadAll();
    showToast(
      nextStatus === 'Delivered to Buyer'
        ? `${supplierName}: Delivered to Buyer. Supplier balance is now payable.`
        : `${supplierName}: ${nextStatus}.`
    );
    return nextLeg;
  };

  const updateStockRequestStatus = (requestId, { status, etaDate = '', notes = '' }) => {
    const reqList = storageService.getData(STORAGE_KEYS.STOCK_REQUESTS) || [];
    const updatedReqs = reqList.map(r => {
      if (r.id !== requestId) return r;
      return {
        ...r,
        status,
        etaDate: etaDate || r.etaDate || '',
        agentNotes: notes || r.agentNotes || '',
        updatedAt: new Date().toISOString()
      };
    });
    storageService.setData(STORAGE_KEYS.STOCK_REQUESTS, updatedReqs);
    reloadAll();
    showToast(`Stock request ${requestId} updated to "${status}".`);
  };

  // Wholesale Credit Settlement (Net 30 payment cleared by B2B Client)
  const settleWholesaleCreditOrder = (orderId, { settledAmount, paymentRef, paymentMethod = 'NEFT / RTGS Bank Transfer' }) => {
    const currentOrders = storageService.getData(STORAGE_KEYS.ORDERS) || [];
    const targetOrder = currentOrders.find(o => o.id === orderId);
    if (!targetOrder) return null;

    const amountCleared = Number(settledAmount) || Number(targetOrder.grandTotal) || 0;
    const now = new Date().toISOString();

    const updatedOrders = currentOrders.map(o => {
      if (o.id !== orderId) return o;
      return {
        ...o,
        paymentStatus: 'Paid',
        paymentMode: `${paymentMethod} (Cleared Net-30)`,
        paymentReference: paymentRef || `SETTLE-${Date.now().toString().slice(-6)}`,
        settledAt: now,
        timeline: [
          ...(o.timeline || []),
          {
            status: 'Wholesale Credit Settled',
            time: now,
            note: `Received ₹${amountCleared.toLocaleString('en-IN')} via ${paymentMethod} (${paymentRef || 'Verified'})`
          }
        ]
      };
    });
    storageService.setData(STORAGE_KEYS.ORDERS, updatedOrders);

    // Update invoices if present
    const currentInvoices = storageService.getData(STORAGE_KEYS.INVOICES) || [];
    const updatedInvoices = currentInvoices.map(inv =>
      inv.orderId === orderId ? { ...inv, paymentStatus: 'Paid', paymentMode: paymentMethod } : inv
    );
    storageService.setData(STORAGE_KEYS.INVOICES, updatedInvoices);

    // Reduce Client outstanding credit balance
    const clientId = targetOrder.buyer?.clientId;
    const clientPhone = targetOrder.buyer?.phone;
    const currentClients = storageService.getData(STORAGE_KEYS.CLIENTS) || [];
    const updatedClients = currentClients.map(c => {
      if ((clientId && c.id === clientId) || (clientPhone && c.phone === clientPhone)) {
        return {
          ...c,
          outstandingBalance: Math.max(0, (Number(c.outstandingBalance) || 0) - amountCleared)
        };
      }
      return c;
    });
    storageService.setData(STORAGE_KEYS.CLIENTS, updatedClients);

    logCommunication({
      channel: 'Ledger Settlement',
      recipientRole: 'Buyer',
      recipientName: targetOrder.buyer?.name || 'Wholesale Buyer',
      recipientPhone: targetOrder.buyer?.phone || '',
      message: `Wholesale Net-30 Credit settled for Order ${orderId} (₹${amountCleared.toLocaleString('en-IN')}).`,
      flowTag: 'Wholesale Credit Settlement',
      entityId: orderId
    });

    reloadAll();
    showToast(`Settled ₹${amountCleared.toLocaleString('en-IN')} for Order ${orderId} & restored client credit limit!`);
    return updatedOrders.find(o => o.id === orderId);
  };

  // Agent Reviews & Approves a Buyer Wholesale RFQ with Custom Quoted Rates
  const approveWholesaleRfq = (rfqId, { quotedItems, agentRemarks = '', validUntil = '', deliveryCharges = 0 }) => {
    const reqs = storageService.getData(STORAGE_KEYS.WHOLESALE_RFQS) || [];
    const target = reqs.find(r => r.id === rfqId);
    if (!target) return null;

    const updatedItems = (quotedItems || target.items || []).map(item => {
      const rate = Number(item.quotedUnitPrice ?? item.unitPrice ?? item.price ?? 0);
      const qty = Number(item.quantity) || 1;
      return {
        ...item,
        quotedUnitPrice: rate,
        quotedSubtotal: rate * qty
      };
    });

    const quotedSubtotal = updatedItems.reduce((sum, i) => sum + i.quotedSubtotal, 0);
    const gstCalc = calculateOrderGstSummary({
      items: updatedItems.map(i => ({ ...i, name: i.productName, unitPrice: i.quotedUnitPrice })),
      deliveryCharges: Number(deliveryCharges ?? target.deliveryCharges ?? 0),
      discountAmount: 0
    });

    let updatedTarget = null;
    const nextList = reqs.map(r => {
      if (r.id !== rfqId) return r;
      updatedTarget = {
        ...r,
        items: updatedItems,
        deliveryCharges: Number(deliveryCharges ?? r.deliveryCharges ?? 0),
        quotedSubtotal,
        gstRate: gstCalc.gstRate,
        gstAmount: gstCalc.gstAmount,
        cgst: gstCalc.cgst,
        sgst: gstCalc.sgst,
        quotedGrandTotal: gstCalc.grandTotal,
        agentRemarks,
        validUntil,
        status: 'Quote Approved',
        approvedAt: new Date().toISOString()
      };
      return updatedTarget;
    });

    storageService.setData(STORAGE_KEYS.WHOLESALE_RFQS, nextList);
    logCommunication({
      channel: 'Wholesale Quote Alert',
      recipientRole: 'Buyer',
      recipientName: target.buyerBusinessName || target.buyerName,
      recipientPhone: target.buyerPhone,
      message: `Approved Wholesale Quote for ${rfqId}: Grand Total ₹${gstCalc.grandTotal.toLocaleString('en-IN')}. Click to accept & place order!`,
      flowTag: 'Wholesale RFQ Approved',
      entityId: rfqId,
      route: '/agent/wholesale',
      buyerRoute: '/buyer/wholesale'
    });
    reloadAll();
    showToast(`Wholesale RFQ ${rfqId} quoted at ₹${gstCalc.grandTotal.toLocaleString('en-IN')} & approved!`);
    return updatedTarget;
  };

  // Agent Directly Converts an Approved RFQ into Confirmed Wholesale Order (locks stock & updates credit)
  const convertRfqToOrder = (rfqId, paymentMode = 'Wholesale Credit (Net 30)') => {
    const reqs = storageService.getData(STORAGE_KEYS.WHOLESALE_RFQS) || [];
    const rfq = reqs.find(r => r.id === rfqId);
    if (!rfq) return null;

    const orderItems = (rfq.items || []).map(item => {
      const rate = Number(item.quotedUnitPrice ?? item.unitPrice ?? item.price ?? 0);
      const qty = Number(item.quantity) || 1;
      return {
        productId: item.productId,
        productName: item.productName,
        supplierId: item.supplierId || '',
        supplierName: item.sellerName || 'Velaan Bay FPO Central',
        unitPrice: rate,
        quantity: qty,
        unit: item.unit || 'KG',
        wholesaleSlabBadge: item.quotedUnitPrice ? 'Agent Quoted Rate' : item.slabBadge,
        subtotal: rate * qty
      };
    });

    const isCredit = paymentMode === 'Wholesale Credit (Net 30)';
    const created = createManualOrder({
      buyer: {
        clientId: rfq.clientId,
        name: `${rfq.buyerName}${rfq.buyerBusinessName ? ` (${rfq.buyerBusinessName})` : ''}`,
        phone: rfq.buyerPhone,
        email: rfq.buyerEmail,
        address: rfq.deliveryAddress || '',
        gstNumber: rfq.buyerGstNumber || '',
        district: rfq.district || 'Coimbatore',
        pincode: rfq.pincode || '641012'
      },
      orderCategory: 'Wholesale B2B',
      poNumber: rfq.poNumber || `PO-${rfq.id}`,
      buyerGstNumber: rfq.buyerGstNumber || '',
      wholesaleDiscountAmount: Number(rfq.wholesaleDiscountAmount) || 0,
      scenario: orderItems[0]?.scenario || 'Scenario A',
      items: orderItems,
      itemsSubtotal: Number(rfq.quotedSubtotal || rfq.estimatedSubtotal || 0),
      deliveryMode: rfq.deliveryMode || 'FPO Delivery',
      deliveryCharges: Number(rfq.deliveryCharges || 0),
      gstRate: Number(rfq.gstRate || 0),
      gstAmount: Number(rfq.gstAmount || 0),
      cgst: Number(rfq.cgst || 0),
      sgst: Number(rfq.sgst || 0),
      grandTotal: Number(rfq.quotedGrandTotal || rfq.estimatedGrandTotal || 0),
      paymentMode,
      paymentStatus: isCredit ? 'Credit Approved - Due Net 30' : 'Paid'
    });

    if (!created) return null;

    const updatedRfqs = reqs.map(r =>
      r.id === rfqId ? { ...r, status: 'Converted to Order', convertedOrderId: created.id, convertedAt: new Date().toISOString() } : r
    );
    storageService.setData(STORAGE_KEYS.WHOLESALE_RFQS, updatedRfqs);
    reloadAll();
    return created;
  };

  // Update Invoice (Manual Edit for Amount, GST, Delivery, Buyer Details, Payment Status)
  const updateInvoice = (invoiceId, updates) => {
    const currentInvoices = storageService.getData(STORAGE_KEYS.INVOICES) || [];
    const updatedInvoices = currentInvoices.map(inv =>
      inv.id === invoiceId || inv.invoiceNumber === invoiceId
        ? { ...inv, ...updates, updatedAt: new Date().toISOString() }
        : inv
    );
    storageService.setData(STORAGE_KEYS.INVOICES, updatedInvoices);
    reloadAll();
    showToast(`Invoice ${updates.invoiceNumber || invoiceId} updated successfully.`);
  };

  return (
    <AppContext.Provider
      value={{
        fpo,
        updateFpoProfile,
        suppliers,
        addSupplier,
        updateSupplier,
        deleteSupplier,
        clients,
        addClient,
        updateClient,
        offers,
        createOffer,
        negotiateOfferPrice,
        assignQcStaff,
        assignScenarioBSourcingRoute,
        qcRecords,
        submitQcInspection,
        inventory,
        confirmSupplierStockLock,
        toggleInventoryLock,
        products,
        addProduct,
        updateProduct,
        deleteProduct,
        updateProductPricing,
        orders,
        createManualOrder,
        toggleOrderStockLock,
        confirmOrder,
        verifyPayment,
        cancelOrder,
        generateDeliveryChallan,
        shareDeliveryChallan,
        markOrderDelivered,
        deliveries,
        invoices,
        updateInvoice,
        complaints,
        resolveComplaint,
        restoreSupplierTags,
        ledgers,
        settings,
        updateSettings,
        notifications,
        logCommunication,
        commLog,
        updateCommLogStatus,
        deleteCommLogRecord,
        markAgentNotificationsRead,
        stockRequests,
        fulfillStockRequestAndRestock,
        restockInventoryLot,
        updateLotSellingPrice,
        recordSupplierPayment,
        updateSupplierDispatch,
        updateStockRequestStatus,
        wholesaleRfqs,
        approveWholesaleRfq,
        convertRfqToOrder,
        settleWholesaleCreditOrder,
        discounts,
        addDiscount,
        updateDiscount,
        deleteDiscount,
        toasts,
        showToast,
        removeToast,
        reloadAll
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);

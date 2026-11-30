import React, { createContext, useContext, useState, useEffect } from 'react';
import { storageService, STORAGE_KEYS } from '../services/storageService';
import { initialClients } from '../../shared/data/initialData';
import { sanitizeProduceCatalog } from '../../shared/utils/produceImageResolver';

const loadAndHealAgentProducts = () => {
  const raw = storageService.getData(STORAGE_KEYS.PRODUCTS) || [];
  const { products: healed, wasModified } = sanitizeProduceCatalog(raw);
  if (wasModified) {
    storageService.setData(STORAGE_KEYS.PRODUCTS, healed);
  }
  return healed;
};

const AppContext = createContext(null);

// Automatically heals and repairs any order items with missing prices or generic names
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

    return {
      ...order,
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

export const AppProvider = ({ children }) => {
  // State variables for all entities
  const [fpo, setFpo] = useState(() => storageService.getData(STORAGE_KEYS.FPO));
  const [suppliers, setSuppliers] = useState(() => storageService.getData(STORAGE_KEYS.SUPPLIERS) || []);
  const [clients, setClients] = useState(() => storageService.getData(STORAGE_KEYS.CLIENTS) || initialClients);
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
  const [invoices, setInvoices] = useState(() => storageService.getData(STORAGE_KEYS.INVOICES) || []);
  const [complaints, setComplaints] = useState(() => storageService.getData(STORAGE_KEYS.COMPLAINTS) || []);
  const [ledgers, setLedgers] = useState(() => storageService.getData(STORAGE_KEYS.LEDGERS) || { supplierLedger: [], fpoCommissionLedger: [] });
  const [settings, setSettings] = useState(() => storageService.getData(STORAGE_KEYS.SETTINGS) || {});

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
    setClients(storageService.getData(STORAGE_KEYS.CLIENTS) || initialClients);
    setOffers(storageService.getData(STORAGE_KEYS.OFFERS) || []);
    setQcRecords(storageService.getData(STORAGE_KEYS.QC) || []);
    setInventory(storageService.getData(STORAGE_KEYS.INVENTORY) || []);
    setProducts(currentProducts);
    setOrders(sanitizeOrdersList(rawOrders, currentProducts));
    setDeliveries(storageService.getData(STORAGE_KEYS.DELIVERIES) || []);
    setInvoices(storageService.getData(STORAGE_KEYS.INVOICES) || []);
    setComplaints(storageService.getData(STORAGE_KEYS.COMPLAINTS) || []);
    setLedgers(storageService.getData(STORAGE_KEYS.LEDGERS) || { supplierLedger: [], fpoCommissionLedger: [] });
    setSettings(storageService.getData(STORAGE_KEYS.SETTINGS) || {});
  };

  useEffect(() => {
    const handleStorageUpdate = () => {
      reloadAll();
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
  const updateFpoProfile = (updates) => {
    const updated = { ...fpo, ...updates };
    storageService.setData(STORAGE_KEYS.FPO, updated);
    try {
      localStorage.setItem('vb_platform_profile', JSON.stringify(updated));
    } catch (e) {}
    setFpo(updated);
    window.dispatchEvent(new CustomEvent('velaan_storage_update', { detail: { key: 'vb_platform_fpo' } }));
    window.dispatchEvent(new CustomEvent('velaan_buyer_storage_update', { detail: { key: 'vb_platform_fpo' } }));
    window.dispatchEvent(new CustomEvent('velaan_platform_sync', { detail: { key: 'vb_platform_fpo', value: updated } }));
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

  // Offers Management (F02, F03)
  const createOffer = (offerData) => {
    const newOffer = {
      ...offerData,
      id: `OFF-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      createdAt: new Date().toISOString(),
      status: offerData.status || 'Submitted',
      qcStatus: 'Not Started'
    };
    storageService.addRecord(STORAGE_KEYS.OFFERS, newOffer);
    reloadAll();
    showToast(`Supply offer ${newOffer.id} created.`);
    return newOffer;
  };

  const negotiateOfferPrice = (offerId, agreedPrice, salesPrice, notes, isAgreed) => {
    const offer = offers.find(o => o.id === offerId);
    if (!offer) return;

    if (!isAgreed) {
      storageService.updateRecord(STORAGE_KEYS.OFFERS, offerId, {
        status: 'Closed - Not Agreed',
        negotiationNotes: notes
      });
      reloadAll();
      showToast('Offer closed as price could not be agreed.', 'warning');
      return;
    }

    const marginOrComm = (salesPrice || (agreedPrice * 1.25)) - agreedPrice;

    storageService.updateRecord(STORAGE_KEYS.OFFERS, offerId, {
      agreedPrice: Number(agreedPrice),
      salesPrice: Number(salesPrice || agreedPrice + marginOrComm),
      commissionOrMargin: Number(marginOrComm),
      status: 'Price Agreed',
      agreementDate: new Date().toISOString().split('T')[0],
      negotiationNotes: notes
    });
    reloadAll();
    showToast(`Price agreed at ₹${agreedPrice}/${offer.unit}. Ready for QC.`);
  };

  // QC Inspection (F04, F17, F18)
  const submitQcInspection = (qcData) => {
    const { offerId, scenario, goodQuantity, rejectedQuantity, decision, parameters, grade, qcNotes, photos, qcStaff } = qcData;
    const offer = offers.find(o => o.id === offerId);

    const newQc = {
      id: `QC-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      offerId,
      scenario: offer ? offer.scenario : scenario,
      supplierId: offer ? offer.supplierId : '',
      supplierName: offer ? offer.supplierName : '',
      productName: offer ? offer.productName : '',
      inspectionDate: new Date().toISOString().split('T')[0],
      qcStaff: qcStaff || 'M. Thangavel (QC Officer)',
      inspectedQuantity: Number(goodQuantity) + Number(rejectedQuantity),
      goodQuantity: Number(goodQuantity),
      rejectedQuantity: Number(rejectedQuantity),
      unit: offer ? offer.unit : 'KG',
      parameters,
      grade,
      qcNotes,
      photos: photos || (offer ? offer.images : []),
      decision, // "Full Pass", "Partial Acceptance", "Rejected"
      qcStatus: decision === 'Rejected' ? 'Failed' : 'Passed',
      resultingInventoryStatus: scenario === 'Scenario A' ? 'At Supplier Site' : 'At FPO Central Warehouse'
    };

    storageService.addRecord(STORAGE_KEYS.QC, newQc);

    // Update Offer Status
    storageService.updateRecord(STORAGE_KEYS.OFFERS, offerId, {
      status: decision === 'Rejected' ? 'QC Failed' : 'Accepted',
      qcStatus: decision === 'Rejected' ? 'Failed' : 'Passed',
      acceptedQuantity: Number(goodQuantity)
    });

    // If accepted or partial, feed into inventory! (F05 for Scenario A, F19 for Scenario B)
    if (decision !== 'Rejected' && Number(goodQuantity) > 0) {
      if (offer.scenario === 'Scenario A') {
        // Supplier-Site Inventory
        const invRecord = {
          id: `INV-SUP-${Date.now()}`,
          productId: `PROD-${Date.now()}`,
          productName: `${offer.productName} (${offer.variety})`,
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
          lastUpdated: new Date().toISOString().split('T')[0]
        };
        storageService.addRecord(STORAGE_KEYS.INVENTORY, invRecord);

        // Also create / update Catalogue Product draft (F06)
        const productRecord = {
          id: invRecord.productId,
          name: `${offer.productName} (${offer.variety})`,
          category: offer.category,
          variety: offer.variety,
          scenario: 'Scenario A',
          sellerName: offer.supplierName,
          supplierId: offer.supplierId,
          supplierPrice: offer.agreedPrice,
          salesPrice: offer.salesPrice || Math.round(offer.agreedPrice * 1.25),
          commissionOrMargin: (offer.salesPrice || Math.round(offer.agreedPrice * 1.25)) - offer.agreedPrice,
          availableQuantity: Number(goodQuantity),
          totalStock: Number(goodQuantity),
          lockedQuantity: 0,
          soldQuantity: 0,
          unit: offer.unit,
          description: `${offer.expectedQuality}. Sourced directly from ${offer.supplierName}.`,
          fpoTag: true,
          giTag: offer.giEligible || false,
          giDetails: offer.giEligible ? 'Authentic Registered GI Produce' : '',
          status: 'Published',
          images: offer.images,
          pickupAddress: offer.farmLocation,
          rating: 4.8,
          reviewsCount: 1
        };
        storageService.addRecord(STORAGE_KEYS.PRODUCTS, productRecord);
      } else {
        // Scenario B: FPO Central Warehouse Inventory (F19)
        const invRecord = {
          id: `INV-FPO-${Date.now()}`,
          productId: `PROD-${Date.now()}`,
          productName: `${offer.productName} (${offer.variety})`,
          scenario: 'Scenario B',
          supplierId: offer.supplierId,
          supplierName: offer.supplierName,
          fpoWarehouse: fpo?.address || 'Velaan Bay Central Hub, Udumalpet',
          purchasePrice: offer.agreedPrice,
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

        // Record supplier payable in accounts (F19 / F24)
        const currentLedgers = storageService.getData(STORAGE_KEYS.LEDGERS) || { supplierLedger: [], fpoCommissionLedger: [] };
        const payableAmount = Number(goodQuantity) * offer.agreedPrice;
        currentLedgers.supplierLedger.unshift({
          id: `SL-${Date.now()}`,
          date: new Date().toISOString().split('T')[0],
          supplierId: offer.supplierId,
          supplierName: offer.supplierName,
          scenario: 'Scenario B',
          description: `Procured ${goodQuantity} ${offer.unit} ${offer.productName} at ₹${offer.agreedPrice}/${offer.unit}`,
          creditAmount: payableAmount,
          debitAmount: 0,
          balance: payableAmount,
          status: 'Accounts Payable - Upcoming Due'
        });
        storageService.setData(STORAGE_KEYS.LEDGERS, currentLedgers);

        // Create product catalogue draft (F20)
        const productRecord = {
          id: invRecord.productId,
          name: `${offer.productName} (${offer.variety})`,
          category: offer.category,
          variety: offer.variety,
          scenario: 'Scenario B',
          sellerName: fpo?.name || 'Velaan Bay FPO',
          supplierId: offer.supplierId,
          purchasePrice: offer.agreedPrice,
          salesPrice: offer.salesPrice || Math.round(offer.agreedPrice * 1.3),
          commissionOrMargin: (offer.salesPrice || Math.round(offer.agreedPrice * 1.3)) - offer.agreedPrice,
          availableQuantity: Number(goodQuantity),
          totalStock: Number(goodQuantity),
          lockedQuantity: 0,
          soldQuantity: 0,
          unit: offer.unit,
          description: `${offer.expectedQuality}. Direct FPO procurement with certified quality.`,
          fpoTag: true,
          giTag: offer.giEligible || false,
          giDetails: offer.giEligible ? 'Authentic Registered GI Produce' : '',
          status: 'Published',
          images: offer.images,
          pickupAddress: fpo?.address,
          rating: 4.9,
          reviewsCount: 1
        };
        storageService.addRecord(STORAGE_KEYS.PRODUCTS, productRecord);
      }
    }

    reloadAll();
    showToast(`QC completed: ${goodQuantity} ${offer ? offer.unit : ''} accepted.`);
    return newQc;
  };

  // Pricing & Catalogue (F06, F20)
  const updateProductPricing = (productId, salesPrice, status, description) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    const basePrice = product.scenario === 'Scenario A' ? product.supplierPrice : product.purchasePrice;
    
    // D08 validation for Scenario A
    if (product.scenario === 'Scenario A' && salesPrice <= basePrice) {
      showToast(`Error: Scenario A sales price (₹${salesPrice}) must be greater than agreed supplier price (₹${basePrice})!`, 'error');
      return false;
    }

    const marginOrComm = salesPrice - basePrice;

    storageService.updateRecord(STORAGE_KEYS.PRODUCTS, productId, {
      salesPrice: Number(salesPrice),
      price: Number(salesPrice),
      commissionOrMargin: Number(marginOrComm),
      status: status || product.status,
      description: description || product.description
    });

    reloadAll();
    showToast(`Catalogue updated for ${product.name}.`);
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
    const newOrder = {
      ...orderData,
      id: orderId,
      date: new Date().toISOString(),
      orderStatus: orderData.paymentStatus === 'Paid' ? 'Confirmed' : 'Pending',
      stockLocked: true,
      stockReduced: false,
      timeline: [
        { status: 'Order Created', time: new Date().toISOString(), note: 'Manual order entered by FPO staff' },
        { status: 'Stock Locked', time: new Date().toISOString(), note: 'Stock locked to prevent overselling' }
      ]
    };

    // Lock stock immediately (D11 / D25)
    orderData.items.forEach(item => {
      lockStockForItem(item.productId, item.quantity);
    });

    storageService.addRecord(STORAGE_KEYS.ORDERS, newOrder);
    reloadAll();
    showToast(`Order ${orderId} created successfully.`);
    return newOrder;
  };

  const lockStockForItem = (productId, qty) => {
    const currentProducts = storageService.getData(STORAGE_KEYS.PRODUCTS) || [];
    const prod = currentProducts.find(p => p.id === productId);
    if (prod) {
      prod.lockedQuantity = (prod.lockedQuantity || 0) + Number(qty);
      prod.availableQuantity = Math.max(0, prod.totalStock - prod.lockedQuantity - (prod.soldQuantity || 0));
      storageService.setData(STORAGE_KEYS.PRODUCTS, currentProducts);
    }

    const currentInv = storageService.getData(STORAGE_KEYS.INVENTORY) || [];
    const inv = currentInv.find(i => i.productId === productId);
    if (inv) {
      inv.lockedQuantity = (inv.lockedQuantity || 0) + Number(qty);
      inv.availableQuantity = Math.max(0, inv.totalStock - inv.lockedQuantity - (inv.soldQuantity || 0));
      storageService.setData(STORAGE_KEYS.INVENTORY, currentInv);
    }
  };

  const releaseStockForItem = (productId, qty) => {
    const currentProducts = storageService.getData(STORAGE_KEYS.PRODUCTS) || [];
    const prod = currentProducts.find(p => p.id === productId);
    if (prod) {
      prod.lockedQuantity = Math.max(0, (prod.lockedQuantity || 0) - Number(qty));
      prod.availableQuantity = Math.max(0, prod.totalStock - prod.lockedQuantity - (prod.soldQuantity || 0));
      storageService.setData(STORAGE_KEYS.PRODUCTS, currentProducts);
    }

    const currentInv = storageService.getData(STORAGE_KEYS.INVENTORY) || [];
    const inv = currentInv.find(i => i.productId === productId);
    if (inv) {
      inv.lockedQuantity = Math.max(0, (inv.lockedQuantity || 0) - Number(qty));
      inv.availableQuantity = Math.max(0, inv.totalStock - inv.lockedQuantity - (inv.soldQuantity || 0));
      storageService.setData(STORAGE_KEYS.INVENTORY, currentInv);
    }
  };

  const permanentlyReduceStock = (productId, qty) => {
    const currentProducts = storageService.getData(STORAGE_KEYS.PRODUCTS) || [];
    const prod = currentProducts.find(p => p.id === productId);
    if (prod) {
      prod.lockedQuantity = Math.max(0, (prod.lockedQuantity || 0) - Number(qty));
      prod.soldQuantity = (prod.soldQuantity || 0) + Number(qty);
      prod.totalStock = Math.max(0, (prod.totalStock || 0) - Number(qty));
      prod.availableQuantity = Math.max(0, prod.totalStock - prod.lockedQuantity);
      storageService.setData(STORAGE_KEYS.PRODUCTS, currentProducts);
    }

    const currentInv = storageService.getData(STORAGE_KEYS.INVENTORY) || [];
    const inv = currentInv.find(i => i.productId === productId);
    if (inv) {
      inv.lockedQuantity = Math.max(0, (inv.lockedQuantity || 0) - Number(qty));
      inv.soldQuantity = (inv.soldQuantity || 0) + Number(qty);
      inv.totalStock = Math.max(0, (inv.totalStock || 0) - Number(qty));
      inv.availableQuantity = Math.max(0, inv.totalStock - inv.lockedQuantity);
      inv.stockStatus = inv.totalStock === 0 ? 'Out of Stock' : 'In Stock';
      storageService.setData(STORAGE_KEYS.INVENTORY, currentInv);
    }
  };

  const confirmOrder = (orderId) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    const timeline = order.timeline || [];
    timeline.push({
      status: 'Order Confirmed',
      time: new Date().toISOString(),
      note: 'FPO Staff confirmed order and validated stock'
    });

    storageService.updateRecord(STORAGE_KEYS.ORDERS, orderId, {
      orderStatus: 'Confirmed',
      timeline
    });

    reloadAll();
    showToast(`Order ${orderId} confirmed.`);
  };

  const verifyPayment = (orderId, verified = true) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    const timeline = order.timeline || [];

    if (verified) {
      timeline.push({
        status: 'Payment Verified',
        time: new Date().toISOString(),
        note: 'Accounts staff verified bank receipt against uploaded evidence.'
      });

      storageService.updateRecord(STORAGE_KEYS.ORDERS, orderId, {
        paymentStatus: 'Paid',
        orderStatus: 'Payment Verified',
        timeline
      });
      showToast(`Payment for ${orderId} verified.`);
    } else {
      timeline.push({
        status: 'Payment Rejected',
        time: new Date().toISOString(),
        note: 'Uploaded payment evidence could not be verified in bank ledger.'
      });

      storageService.updateRecord(STORAGE_KEYS.ORDERS, orderId, {
        paymentStatus: 'Payment Rejected',
        timeline
      });
      showToast(`Payment for ${orderId} rejected.`, 'warning');
    }

    reloadAll();
  };

  const cancelOrder = (orderId, reason = 'Buyer requested cancellation') => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    // Release locked stock (D12)
    if (order.stockLocked && !order.stockReduced) {
      order.items?.forEach(item => {
        releaseStockForItem(item.productId, item.quantity);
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
      items: (order.items || []).map(i => ({
        productName: i.productName || i.name,
        quantity: i.quantity,
        unit: i.unit,
        supplier: i.supplierName || 'Velaan Bay FPO'
      })),
      status: 'Generated',
      notes: deliveryDetails.notes || 'Handle agricultural perishables with care.'
    };

    storageService.addRecord(STORAGE_KEYS.DELIVERIES, newDC);

    // Stock reduction at DC creation (Slide 20, C14 rule)
    if (!order.stockReduced) {
      order.items?.forEach(item => {
        permanentlyReduceStock(item.productId, item.quantity);
      });
    }

    // Generate Invoice automatically (F13)
    const invId = `INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const subtotal = order.itemsSubtotal || order.subtotal || order.grandTotal || 0;
    const deliveryFee = order.deliveryCharges || order.deliveryFee || 0;
    const grandTotal = order.grandTotal || order.totalAmount || order.total || subtotal + deliveryFee;

    const newInvoice = {
      id: invId,
      invoiceNumber: `INV/VB/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`,
      orderId,
      date: new Date().toISOString().split('T')[0],
      dueDate: new Date().toISOString().split('T')[0],
      scenario: order.scenario,
      fpoDetails: fpo,
      buyerDetails: {
        name: buyerName,
        phone: buyerPhone,
        address: deliveryAddress
      },
      items: (order.items || []).map(item => ({
        productName: item.productName || item.name,
        unitPrice: item.unitPrice || item.price || 0,
        quantity: item.quantity,
        unit: item.unit,
        subtotal: (item.unitPrice || item.price || 0) * item.quantity
      })),
      subtotal: subtotal,
      deliveryCharge: deliveryFee,
      gstRate: 0,
      gstAmount: 0,
      grandTotal: grandTotal,
      paymentStatus: order.paymentStatus || 'Paid',
      paymentMode: order.paymentMode || 'Direct',
      settlementDetails: order.scenario === 'Scenario A' ? {
        supplierId: order.items[0]?.supplierId,
        supplierName: order.items[0]?.supplierName,
        agreedSupplierPrice: order.items[0]?.supplierPrice,
        deliveredQuantity: order.items[0]?.quantity,
        supplierPayable: (order.items[0]?.supplierPrice || 0) * (order.items[0]?.quantity || 0),
        fpoCommission: ((order.items[0]?.unitPrice || order.items[0]?.price || 0) - (order.items[0]?.supplierPrice || 0)) * (order.items[0]?.quantity || 0),
        settlementStatus: 'Pending Disbursement'
      } : null
    };

    storageService.addRecord(STORAGE_KEYS.INVOICES, newInvoice);

    // Update order status and attach live delivery info
    const timeline = order.timeline || [];
    timeline.push({
      status: 'DC Generated',
      time: new Date().toISOString(),
      note: `Delivery Challan ${challanNumber} generated. Vehicle: ${newDC.vehicleNumber}, Driver: ${newDC.driverName}. Physical stock permanently reduced. Invoice created.`
    });

    storageService.updateRecord(STORAGE_KEYS.ORDERS, orderId, {
      orderStatus: 'DC Generated',
      status: 'Dispatched',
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
    showToast(`Delivery Challan & Invoice generated for ${orderId}.`);
    return { dc: newDC, invoice: newInvoice };
  };

  const markOrderDelivered = (orderId) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    const timeline = order.timeline || [];
    timeline.push({
      status: 'Delivered',
      time: new Date().toISOString(),
      note: 'Goods safely handed over to buyer. Proof of delivery logged.'
    });

    storageService.updateRecord(STORAGE_KEYS.ORDERS, orderId, {
      orderStatus: 'Delivered',
      timeline
    });

    // Update DC status
    if (order.deliveryChallanId) {
      storageService.updateRecord(STORAGE_KEYS.DELIVERIES, order.deliveryChallanId, {
        status: 'Delivered'
      });
    }

    // Trigger settlement ledger update (F14)
    if (order.scenario === 'Scenario A') {
      const currentLedgers = storageService.getData(STORAGE_KEYS.LEDGERS) || { supplierLedger: [], fpoCommissionLedger: [] };
      const item = order.items[0];
      if (item) {
        const payable = item.supplierPrice * item.quantity;
        const comm = (item.unitPrice - item.supplierPrice) * item.quantity;

        currentLedgers.supplierLedger.unshift({
          id: `SL-${Date.now()}`,
          date: new Date().toISOString().split('T')[0],
          supplierId: item.supplierId,
          supplierName: item.supplierName,
          scenario: 'Scenario A',
          orderId: order.id,
          description: `Delivered ${item.quantity} ${item.unit} ${item.productName} to ${order.buyer.name}`,
          creditAmount: payable,
          debitAmount: 0,
          balance: payable,
          status: 'Payable (Buyer Payment Settled)'
        });

        currentLedgers.fpoCommissionLedger.unshift({
          id: `FCL-${Date.now()}`,
          date: new Date().toISOString().split('T')[0],
          orderId: order.id,
          scenario: 'Scenario A',
          salesAmount: item.unitPrice * item.quantity,
          supplierPayable: payable,
          commissionEarned: comm,
          status: 'Realized'
        });

        storageService.setData(STORAGE_KEYS.LEDGERS, currentLedgers);
      }
    }

    reloadAll();
    showToast(`Order ${orderId} marked Delivered. Ledgers updated.`);
  };

  // Complaint Resolution (F15, F25)
  const resolveComplaint = (complaintId, isValid, outcome, notes) => {
    const complaint = complaints.find(c => c.id === complaintId);
    if (!complaint) return;

    let tagAction = 'No Tag Change';

    // Scenario A: If valid complaint, remove FPO/GI listing tag (F15 / D18)
    if (complaint.scenario === 'Scenario A' && isValid) {
      tagAction = 'FPO & GI Tags Removed from Supplier Listing';
      
      // Update the product in catalogue
      const currentProducts = storageService.getData(STORAGE_KEYS.PRODUCTS) || [];
      const prod = currentProducts.find(p => p.id === complaint.productId || p.supplierId === complaint.supplierId);
      if (prod) {
        prod.fpoTag = false;
        prod.giTag = false;
        storageService.setData(STORAGE_KEYS.PRODUCTS, currentProducts);
      }
    }

    storageService.updateRecord(STORAGE_KEYS.COMPLAINTS, complaintId, {
      status: isValid ? 'Resolved - Valid' : 'Closed - Rejected',
      isValid,
      outcome,
      investigationNotes: notes,
      tagActionTaken: tagAction
    });

    reloadAll();
    showToast(`Complaint ${complaintId} processed. Outcome: ${outcome}.`);
  };

  // Settings Updates (C01-C15)
  const updateSettings = (key, val) => {
    const updated = { ...settings, [key]: val };
    storageService.setData(STORAGE_KEYS.SETTINGS, updated);
    setSettings(updated);
    showToast('Open Decisions configuration saved.');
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
        qcRecords,
        submitQcInspection,
        inventory,
        products,
        updateProductPricing,
        orders,
        createManualOrder,
        confirmOrder,
        verifyPayment,
        cancelOrder,
        generateDeliveryChallan,
        markOrderDelivered,
        deliveries,
        invoices,
        complaints,
        resolveComplaint,
        ledgers,
        settings,
        updateSettings,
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

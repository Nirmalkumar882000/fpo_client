import React, { createContext, useContext, useState, useEffect } from 'react';
import { buyerStorageService, BUYER_STORAGE_KEYS } from '../services/storageService';
import { initialCategories } from '../data/dummyData';
import { unifiedStorageService } from '../../shared/services/unifiedStorageService';
import { initialFpoProfile, initialClients } from '../../shared/data/initialData';
import { sanitizeProduceCatalog } from '../../shared/utils/produceImageResolver';
import { buildBuyerListings, catalogueIdOf, lockLotStock, deriveProductFromLots } from '../../shared/utils/inventoryStock';
import { getScenarioACommissionPercent, scenarioASupplierRate, isScenarioAValue } from '../../shared/utils/commission';

const INVENTORY_KEY = 'vb_platform_inventory';

// Payment proof is the screenshot, the UTR, or both.
const describePaymentProof = (proofUrl, utr) =>
  [proofUrl && 'screenshot', utr && `UTR ${utr}`].filter(Boolean).join(' + ') || 'none';

const loadAndHealBuyerProducts = () => {
  // Buyer Portal shows only products that exist in the agent's Product Catalogue.
  const raw = buyerStorageService.getData(BUYER_STORAGE_KEYS.PRODUCTS) || [];
  const res = sanitizeProduceCatalog(raw);
  const healed = Array.isArray(res) ? res : (res?.products || []);
  if (res?.wasModified) {
    buyerStorageService.setData(BUYER_STORAGE_KEYS.PRODUCTS, healed);
  }
  const suppliers = unifiedStorageService.get('vb_platform_suppliers') || [];
  // One listing per scenario, built from the FPO inventory lots:
  //   Scenario B (FPO warehouse) — always listed, Out of Stock + Notify Me at zero.
  //   Scenario A (supplier site) — listed only while it has stock.
  const fpoProfile = unifiedStorageService.get('vb_platform_fpo') || unifiedStorageService.get('vb_platform_profile');
  const inventory = unifiedStorageService.get(INVENTORY_KEY) || [];
  return buildBuyerListings(healed, inventory, fpoProfile?.shortTitle || fpoProfile?.name)
    .filter(p => p.status === 'Published')
    .map(p => {
      const matchedSup = suppliers.find(
        s =>
          (p.supplierId && s.id === p.supplierId) ||
          (p.sellerName && s.name === p.sellerName) ||
          (p.supplierName && s.name === p.supplierName)
      );
      const isGiSupplier = Boolean(matchedSup?.giEligibility);
      // Scenario B is already GI by default (buildBuyerListings); GI-eligible
      // suppliers add it too unless a complaint suspended the tag.
      return {
        ...p,
        giTag: p.giTag || (isGiSupplier && !p.tagRemovedReason)
      };
    });
};

const BuyerContext = createContext(null);

export const BuyerProvider = ({ children }) => {
  const [fpo, setFpo] = useState(() => unifiedStorageService.get('vb_platform_profile') || unifiedStorageService.get('vb_platform_fpo') || initialFpoProfile);
  const [clients, setClients] = useState(() => unifiedStorageService.get('vb_platform_clients') || []);
  const [activeClientId, setActiveClientId] = useState(() => {
    const authBuyer = buyerStorageService.getData(BUYER_STORAGE_KEYS.AUTH)?.user;
    return authBuyer?.id || 'CLI-001';
  });

  const [products, setProducts] = useState(() => loadAndHealBuyerProducts());
  const [categories, setCategories] = useState(initialCategories);
  const [orders, setOrders] = useState(() => buyerStorageService.getData(BUYER_STORAGE_KEYS.ORDERS) || []);
  const [wishlist, setWishlist] = useState(() => buyerStorageService.getData(BUYER_STORAGE_KEYS.WISHLIST) || []);
  const [complaints, setComplaints] = useState(() => buyerStorageService.getData(BUYER_STORAGE_KEYS.COMPLAINTS) || []);
  const [addresses, setAddresses] = useState(() => buyerStorageService.getData(BUYER_STORAGE_KEYS.ADDRESSES) || []);
  const [stockRequests, setStockRequests] = useState(() => buyerStorageService.getData(BUYER_STORAGE_KEYS.STOCK_REQUESTS) || []);
  const [wholesaleRfqs, setWholesaleRfqs] = useState(() => buyerStorageService.getData(BUYER_STORAGE_KEYS.WHOLESALE_RFQS) || []);
  const [notifications, setNotifications] = useState(() => buyerStorageService.getData(BUYER_STORAGE_KEYS.NOTIFICATIONS) || []);
  const [lastImportInfo, setLastImportInfo] = useState(() => buyerStorageService.getData(BUYER_STORAGE_KEYS.LAST_CATALOGUE_IMPORT));
  const [invoices, setInvoices] = useState(() => buyerStorageService.getData(BUYER_STORAGE_KEYS.INVOICES) || []);

  const activeClient = clients.find(c => c.id === activeClientId) || clients[0] || null;

  const reloadBuyerData = () => {
    setFpo(unifiedStorageService.get('vb_platform_profile') || unifiedStorageService.get('vb_platform_fpo') || initialFpoProfile);
    setClients(unifiedStorageService.get('vb_platform_clients') || []);
    setProducts(loadAndHealBuyerProducts());
    setOrders(buyerStorageService.getData(BUYER_STORAGE_KEYS.ORDERS) || []);
    setWishlist(buyerStorageService.getData(BUYER_STORAGE_KEYS.WISHLIST) || []);
    setComplaints(buyerStorageService.getData(BUYER_STORAGE_KEYS.COMPLAINTS) || []);
    setAddresses(buyerStorageService.getData(BUYER_STORAGE_KEYS.ADDRESSES) || []);
    setStockRequests(buyerStorageService.getData(BUYER_STORAGE_KEYS.STOCK_REQUESTS) || []);
    setWholesaleRfqs(buyerStorageService.getData(BUYER_STORAGE_KEYS.WHOLESALE_RFQS) || []);
    setNotifications(buyerStorageService.getData(BUYER_STORAGE_KEYS.NOTIFICATIONS) || []);
    setLastImportInfo(buyerStorageService.getData(BUYER_STORAGE_KEYS.LAST_CATALOGUE_IMPORT));
    setInvoices(buyerStorageService.getData(BUYER_STORAGE_KEYS.INVOICES) || []);
  };

  const switchClient = (clientId) => {
    const targetClient = clients.find(c => c.id === clientId);
    if (!targetClient) return;
    setActiveClientId(clientId);

    const clientAddresses = [
      {
        id: 'ADDR-1',
        title: `${targetClient.businessName || targetClient.name} Destination`,
        recipient: targetClient.name,
        phone: targetClient.phone,
        addressLine1: targetClient.billingAddress,
        city: targetClient.city || 'Coimbatore',
        district: targetClient.district || 'Coimbatore',
        state: 'Tamil Nadu',
        pincode: targetClient.pincode || '641012',
        isDefault: true
      }
    ];

    const authObj = {
      user: {
        id: targetClient.id,
        name: `${targetClient.name} (${targetClient.businessName})`,
        businessName: targetClient.businessName,
        email: targetClient.email,
        phone: targetClient.phone,
        gstNumber: targetClient.gstNumber,
        type: targetClient.type,
        addresses: clientAddresses
      },
      isAuthenticated: true,
      loginTime: new Date().toISOString()
    };

    buyerStorageService.setData(BUYER_STORAGE_KEYS.AUTH, authObj);
    buyerStorageService.setData(BUYER_STORAGE_KEYS.ADDRESSES, clientAddresses);
    setAddresses(clientAddresses);

    window.dispatchEvent(new CustomEvent('velaan_buyer_storage_update', { detail: { key: 'AUTH' } }));
    window.dispatchEvent(new Event('storage'));
  };

  useEffect(() => {
    // Guard against recursive reloads: reloadBuyerData() may write healed products
    // back to storage, which synchronously dispatches the same events again.
    let isReloading = false;
    const handleUpdate = () => {
      if (isReloading) return;
      isReloading = true;
      try {
        reloadBuyerData();
      } finally {
        isReloading = false;
      }
    };
    window.addEventListener('velaan_buyer_storage_update', handleUpdate);
    window.addEventListener('velaan_storage_update', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('velaan_buyer_storage_update', handleUpdate);
      window.removeEventListener('velaan_storage_update', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const toggleWishlist = (product) => {
    const exists = wishlist.some(w => w.id === product.id);
    let updated;
    if (exists) {
      updated = wishlist.filter(w => w.id !== product.id);
    } else {
      updated = [...wishlist, product];
    }
    setWishlist(updated);
    buyerStorageService.setData(BUYER_STORAGE_KEYS.WISHLIST, updated);
  };

  const createOrder = (orderData) => {
    const orderId = `VB-ORD-${Math.floor(1000 + Math.random() * 9000)}`;
    const buyerName = orderData.buyer?.name || orderData.customerName || 'K. Saravanan';
    const buyerMobile = orderData.buyer?.phone || orderData.customerMobile || '+91 98432 55410';
    const buyerEmail = orderData.buyer?.email || orderData.customerEmail || 'buyer@example.com';
    const totalAmount = orderData.grandTotal || orderData.total || (orderData.itemsSubtotal + (orderData.deliveryCharges || 0));

    const currentCatalog = buyerStorageService.getData(BUYER_STORAGE_KEYS.PRODUCTS) || [];

    const formattedItems = (orderData.items || []).map(item => {
      const listingId = item.productId || item.id;
      const prodFromCatalog = products.find(p => p.id === listingId)
        || currentCatalog.find(p => p.id === catalogueIdOf(listingId)) || {};
      const prod = item.product || prodFromCatalog;
      const unitPrice = Number(
        item.unitPrice ?? item.price ?? prod.salesPrice ?? prod.price ?? 100
      );
      const qty = Number(item.quantity) || 1;
      const subtotal = Number(item.subtotal ?? item.total ?? (unitPrice * qty));
      const pName = (item.productName && item.productName !== 'Produce Item')
        ? item.productName
        : (item.name && item.name !== 'Produce Item' ? item.name : (prod.name || 'Pure Agricultural Produce'));
      const sName = (item.sellerName && item.sellerName !== 'Velaan Bay FPO')
        ? item.sellerName
        : (item.supplierName || prod.sellerName || prod.supplierName || 'Velaan Bay Farmers Collective');
      const scenario = item.scenario || prod.scenario || orderData.scenario || 'Scenario A';

      return {
        // Orders always reference the catalogue product; `scenario` says which lots
        // (supplier site or FPO warehouse) the quantity comes from.
        productId: catalogueIdOf(item.productId || prod.id),
        listingId: item.productId || prod.id,
        productName: pName,
        name: pName,
        sellerName: sName,
        supplierName: sName,
        supplierId: item.supplierId || prod.supplierId || '',
        quantity: qty,
        unit: item.unit || prod.unit || 'KG',
        unitPrice: unitPrice,
        price: unitPrice,
        subtotal: subtotal,
        total: subtotal,
        // Scenario A: supplier is paid (100 − commission %) of the price the buyer actually paid
        supplierPrice: isScenarioAValue(scenario)
          ? scenarioASupplierRate(unitPrice, getScenarioACommissionPercent(fpo))
          : Number(prod.purchasePrice || prod.agreedSupplierPrice || prod.supplierPrice || (unitPrice > 40 ? unitPrice - 40 : unitPrice)),
        commissionPercent: isScenarioAValue(scenario) ? getScenarioACommissionPercent(fpo) : undefined,
        commission: isScenarioAValue(scenario)
          ? Number((unitPrice - scenarioASupplierRate(unitPrice, getScenarioACommissionPercent(fpo))).toFixed(2))
          : Number(prod.fpoCommission || prod.commissionOrMargin || 40),
        fpoMargin: Number(prod.fpoMargin || 10),
        scenario: scenario,
        image: item.image || prod.images?.[0] || ''
      };
    });

    const isPickup = orderData.deliveryOption === 'pickup' || orderData.deliveryCharges === 0;
    const deliveryType = isPickup ? 'Buyer Pickup from Supplier Site' : 'FPO Standard Delivery';
    const isCreditMode = orderData.paymentMode === 'Wholesale Credit (Net 30)';
    const resolvedPaymentStatus = orderData.paymentStatus || (
      isCreditMode
        ? 'Credit Approved - Due Net 30'
        : orderData.paymentMode?.includes('UPI')
          ? 'Payment Submitted - To Verify'
          : orderData.paymentMode === 'Cash on Delivery'
            ? 'COD'
            : 'Paid'
    );
    // UPI QR orders (Courier Delivery / Scenario B) wait for agent verification:
    // no invoice is issued until the agent confirms the payment.
    const awaitingVerification = resolvedPaymentStatus === 'Payment Submitted - To Verify';
    const resolvedOrderCategory = orderData.orderCategory || 'Retail / Direct';
    const dueDate = isCreditMode
      ? (orderData.creditDueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0])
      : null;

    const newOrder = {
      ...orderData,
      id: orderId,
      orderType: resolvedOrderCategory === 'Wholesale B2B' ? 'Wholesale B2B (Buyer Portal)' : 'Online (Buyer Portal)',
      orderCategory: resolvedOrderCategory,
      scenario: formattedItems[0]?.scenario || 'Scenario A',
      customerName: buyerName,
      customerMobile: buyerMobile,
      customerEmail: buyerEmail,
      buyerName: buyerName,
      buyerPhone: buyerMobile,
      buyerEmail: buyerEmail,
      buyer: {
        ...orderData.buyer,
        clientId: orderData.buyer?.clientId || activeClient?.id,
        gstNumber: orderData.buyerGstNumber || orderData.buyer?.gstNumber || activeClient?.gstNumber || ''
      },
      buyerGstNumber: orderData.buyerGstNumber || activeClient?.gstNumber || '',
      poNumber: orderData.poNumber || '',
      wholesaleDiscountAmount: Number(orderData.wholesaleDiscountAmount) || 0,
      creditDueDate: dueDate,
      items: formattedItems,
      subtotal: orderData.itemsSubtotal || totalAmount,
      deliveryFee: orderData.deliveryCharges || 0,
      deliveryCharges: orderData.deliveryCharges || 0,
      gstRate: orderData.gstRate || 0,
      gstAmount: orderData.gstAmount || 0,
      cgst: orderData.cgst || 0,
      sgst: orderData.sgst || 0,
      totalAmount: totalAmount,
      grandTotal: totalAmount,
      total: totalAmount,
      deliveryType: orderData.deliveryMode || deliveryType,
      deliveryMode: orderData.deliveryMode || deliveryType,
      paymentMode: orderData.paymentMode || 'Online (Razorpay)',
      paymentStatus: resolvedPaymentStatus,
      orderStatus: (orderData.paymentMode?.includes('UPI')) ? 'Pending' : 'Confirmed',
      status: (orderData.paymentMode?.includes('UPI')) ? 'Pending Verification' : 'Confirmed',
      paymentReference: orderData.transactionId || orderData.paymentReference || `TXN-ONL-${Date.now().toString().slice(-6)}`,
      paymentProofUrl: orderData.paymentProofUrl || null,
      utrNumber: orderData.utrNumber || '',
      paymentSubmittedAt: awaitingVerification ? new Date().toISOString() : null,
      timeline: [
        {
          status: 'Order Placed',
          time: new Date().toISOString(),
          note: `Order placed via Buyer Portal (${orderData.deliveryMode || deliveryType}).`
        },
        ...(awaitingVerification ? [{
          status: 'Payment Submitted',
          time: new Date().toISOString(),
          note: `Buyer paid via FPO Agent UPI QR. Proof: ${describePaymentProof(orderData.paymentProofUrl, orderData.utrNumber || orderData.transactionId)}. Awaiting agent verification.`
        }] : [])
      ],
      date: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      stockLocked: true,
      dcGenerated: false,
      invoiceGenerated: !awaitingVerification
    };

    // Deduct stock in platform view
    // Products with inventory lots lock the lots (FPO warehouse / supplier site) and
    // re-derive product totals; catalogue-only products keep product-level math.
    const currentProducts = buyerStorageService.getData(BUYER_STORAGE_KEYS.PRODUCTS) || [];
    let currentInventory = unifiedStorageService.get(INVENTORY_KEY) || [];
    const lotProductIds = new Set();
    formattedItems.forEach(item => {
      const prod = currentProducts.find(p => p.id === item.productId);
      if (prod && currentInventory.some(l => l.productId === prod.id)) {
        currentInventory = lockLotStock(currentInventory, prod.id, Number(item.quantity) || 1, {
          scenario: item.scenario,
          listingId: item.listingId,
          catalogueSalesPrice: Number(prod.salesPrice ?? prod.price ?? 0)
        });
        lotProductIds.add(prod.id);
      } else if (prod) {
        const curAvail = (prod.availableQuantity !== null && prod.availableQuantity !== undefined && !isNaN(prod.availableQuantity))
          ? Number(prod.availableQuantity)
          : Math.max(0, Number(prod.totalStock || prod.totalQuantity || 100) - Number(prod.lockedQuantity || 0));
        prod.availableQuantity = Math.max(0, curAvail - (Number(item.quantity) || 1));
        prod.lockedQuantity = (Number(prod.lockedQuantity) || 0) + (Number(item.quantity) || 1);
      }
    });

    if (lotProductIds.size > 0) {
      const fpoName = fpo?.shortTitle || fpo?.name;
      lotProductIds.forEach(id => {
        const idx = currentProducts.findIndex(p => p.id === id);
        const lots = currentInventory.filter(l => l.productId === id);
        if (idx !== -1) currentProducts[idx] = deriveProductFromLots(currentProducts[idx], lots, fpoName);
      });
      unifiedStorageService.set(INVENTORY_KEY, currentInventory);
    }

    buyerStorageService.setData(BUYER_STORAGE_KEYS.PRODUCTS, currentProducts);
    buyerStorageService.addRecord(BUYER_STORAGE_KEYS.ORDERS, newOrder);

    // Notify Agent Portal Bell about new Buyer Order
    const currentNotifs = buyerStorageService.getData(BUYER_STORAGE_KEYS.NOTIFICATIONS) || [];
    const orderNotif = {
      id: `MSG-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      timestamp: new Date().toISOString(),
      channel: resolvedOrderCategory === 'Wholesale B2B' ? 'Wholesale Order' : 'Buyer Order',
      recipientRole: 'FPO Agent',
      recipientName: buyerName,
      recipientPhone: buyerMobile,
      message: awaitingVerification
        ? `New Order (${orderId}) for ₹${Number(totalAmount).toLocaleString('en-IN')}: UPI payment proof submitted (${describePaymentProof(newOrder.paymentProofUrl, newOrder.utrNumber || newOrder.paymentReference)}). Verify payment to generate the invoice.`
        : `New ${resolvedOrderCategory} Order (${orderId}) placed for ₹${Number(totalAmount).toLocaleString('en-IN')} (${newOrder.paymentMode}).`,
      flowTag: resolvedOrderCategory === 'Wholesale B2B' ? 'Wholesale Order Placed' : 'New Buyer Order',
      entityId: orderId,
      route: `/agent/orders/${orderId}`,
      buyerRoute: `/buyer/orders/${orderId}`,
      isReadByAgent: false,
      isReadByBuyer: false,
      status: 'Received'
    };
    buyerStorageService.setData(BUYER_STORAGE_KEYS.NOTIFICATIONS, [orderNotif, ...currentNotifs].slice(0, 100));

    // Sync client stats & wholesale credit balance
    const storedClients = unifiedStorageService.get('vb_platform_clients') || [];
    const targetClientId = newOrder.buyer?.clientId || activeClient?.id;
    const updatedClients = storedClients.map(c => {
      if (c.id !== targetClientId) return c;
      return {
        ...c,
        ordersCount: (Number(c.ordersCount) || 0) + 1,
        lifetimeSpend: (Number(c.lifetimeSpend) || 0) + Number(totalAmount),
        outstandingBalance: isCreditMode
          ? (Number(c.outstandingBalance) || 0) + Number(totalAmount)
          : (Number(c.outstandingBalance) || 0)
      };
    });
    buyerStorageService.setData('vb_platform_clients', updatedClients);

    // Raise a Proforma Invoice at checkout. The agent converts this same record
    // into the GST Tax Invoice when the order is fulfilled (no duplicate invoice).
    // UPI orders awaiting verification get their Tax Invoice when the agent verifies payment.
    if (awaitingVerification) {
      reloadBuyerData();
      return newOrder;
    }
    const invoiceId = `INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const newInvoice = {
      id: invoiceId,
      invoiceType: 'Proforma Invoice',
      invoiceNumber: `PI/VB/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`,
      orderId,
      clientId: newOrder.buyer?.clientId || '',
      date: new Date().toISOString().split('T')[0],
      orderCategory: resolvedOrderCategory,
      poNumber: newOrder.poNumber,
      buyerGstNumber: newOrder.buyerGstNumber,
      creditDueDate: dueDate,
      grandTotal: totalAmount,
      subtotal: newOrder.subtotal,
      wholesaleDiscountAmount: newOrder.wholesaleDiscountAmount,
      deliveryCharge: newOrder.deliveryFee,
      gstRate: newOrder.gstRate || 0,
      gstAmount: newOrder.gstAmount || 0,
      cgst: newOrder.cgst || 0,
      sgst: newOrder.sgst || 0,
      items: formattedItems,
      paymentStatus: newOrder.paymentStatus,
      paymentMode: newOrder.paymentMode,
      buyerDetails: {
        name: buyerName,
        phone: buyerMobile,
        email: buyerEmail,
        gstNumber: newOrder.buyerGstNumber,
        address: orderData.deliveryAddress
      }
    };
    buyerStorageService.addRecord(BUYER_STORAGE_KEYS.INVOICES, newInvoice);

    reloadBuyerData();
    return newOrder;
  };

  // Buyer re-uploads UPI payment proof after the agent rejected it
  const resubmitPaymentProof = (orderId, { paymentProofUrl, utrNumber }) => {
    const all = buyerStorageService.getData(BUYER_STORAGE_KEYS.ORDERS) || [];
    const order = all.find(o => o.id === orderId);
    if (!order) return null;
    const now = new Date().toISOString();
    const updates = {
      paymentProofUrl,
      utrNumber,
      transactionId: utrNumber,
      paymentReference: utrNumber,
      paymentStatus: 'Payment Submitted - To Verify',
      paymentSubmittedAt: now,
      paymentRejectionReason: '',
      timeline: [
        ...(order.timeline || []),
        { status: 'Payment Re-submitted', time: now, note: `Buyer re-submitted payment proof: ${describePaymentProof(paymentProofUrl, utrNumber)}. Awaiting agent verification.` }
      ]
    };
    buyerStorageService.updateRecord(BUYER_STORAGE_KEYS.ORDERS, orderId, updates);

    const currentNotifs = buyerStorageService.getData(BUYER_STORAGE_KEYS.NOTIFICATIONS) || [];
    const notif = {
      id: `MSG-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      timestamp: now,
      channel: 'Payment Re-submitted',
      recipientRole: 'FPO Agent',
      recipientName: order.buyer?.name || order.customerName || 'Buyer',
      recipientPhone: order.buyer?.phone || order.customerMobile || '',
      message: `Buyer re-submitted UPI payment proof for ${orderId} (${describePaymentProof(paymentProofUrl, utrNumber)}). Please verify.`,
      flowTag: 'UPI Payment Re-submitted',
      entityId: orderId,
      route: `/agent/orders/${orderId}`,
      isReadByAgent: false,
      isReadByBuyer: true,
      status: 'Received'
    };
    buyerStorageService.setData(BUYER_STORAGE_KEYS.NOTIFICATIONS, [notif, ...currentNotifs].slice(0, 100));
    reloadBuyerData();
    return { ...order, ...updates };
  };

  // C12: Out-of-stock "Notify Me" Buyer Request
  const requestStockNotification = ({
    product,
    buyerName,
    buyerBusinessName,
    buyerPhone,
    buyerEmail,
    requestedQuantity = 10,
    neededByDate = '',
    preferredChannel = 'WhatsApp Web',
    notes = ''
  }) => {
    const reqId = `REQ-${Math.floor(1000 + Math.random() * 9000)}`;
    const newReq = {
      id: reqId,
      productId: catalogueIdOf(product.id),
      productName: product.name,
      productImage: product.images?.[0] || product.image || '',
      category: product.category || 'Produce',
      scenario: product.scenario || 'Scenario B',
      unit: product.unit || 'KG',
      unitPrice: Number(product.salesPrice || product.price || 0),
      supplierId: product.supplierId || '',
      supplierName: product.sellerName || product.supplierName || 'Velaan Bay Central Warehouse',
      clientId: activeClient?.id || 'CLI-001',
      buyerName: buyerName || activeClient?.name || 'Registered Buyer',
      buyerBusinessName: buyerBusinessName || activeClient?.businessName || '',
      buyerPhone: buyerPhone || activeClient?.phone || '+91 98432 55410',
      buyerEmail: buyerEmail || activeClient?.email || '',
      requestedQuantity: Number(requestedQuantity) || 10,
      neededByDate,
      preferredChannel,
      notes,
      status: 'Pending',
      requestedAt: new Date().toISOString()
    };

    buyerStorageService.addRecord(BUYER_STORAGE_KEYS.STOCK_REQUESTS, newReq);

    // Log notification for Agent Portal Navbar Bell
    const currentNotifs = buyerStorageService.getData(BUYER_STORAGE_KEYS.NOTIFICATIONS) || [];
    const notifEntry = {
      id: `MSG-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      timestamp: new Date().toISOString(),
      channel: 'Notify Me Request (C12)',
      recipientRole: 'FPO Agent',
      recipientName: newReq.buyerBusinessName || newReq.buyerName,
      recipientPhone: newReq.buyerPhone,
      message: `Buyer Restock Ask (${reqId}): ${newReq.buyerBusinessName || newReq.buyerName} asked "Notify Me" for ${newReq.requestedQuantity} ${newReq.unit} of "${newReq.productName}" via ${preferredChannel}.`,
      flowTag: 'C12 Buyer Notify Me',
      entityId: reqId,
      productId: catalogueIdOf(product.id),
      route: '/agent/inventory?tab=requests',
      buyerRoute: `/buyer/product/${product.id}`,
      isReadByAgent: false,
      isReadByBuyer: false,
      status: 'Received'
    };
    buyerStorageService.setData(BUYER_STORAGE_KEYS.NOTIFICATIONS, [notifEntry, ...currentNotifs].slice(0, 100));

    reloadBuyerData();
    return newReq;
  };

  // Wholesale B2B RFQ Submission (Buyer -> Agent Approval)
  const submitWholesaleRfq = (rfqData) => {
    const rfqId = `RFQ-${Math.floor(1000 + Math.random() * 9000)}`;
    const newRfq = {
      ...rfqData,
      id: rfqId,
      clientId: activeClient?.id || 'CLI-001',
      buyerName: rfqData.buyerName || activeClient?.name || 'Registered Buyer',
      buyerBusinessName: rfqData.buyerBusinessName || activeClient?.businessName || '',
      buyerPhone: rfqData.buyerPhone || activeClient?.phone || '+91 98432 55410',
      buyerEmail: rfqData.buyerEmail || activeClient?.email || '',
      buyerGstNumber: rfqData.buyerGstNumber || activeClient?.gstNumber || '',
      status: 'Pending Agent Review',
      createdAt: new Date().toISOString()
    };

    buyerStorageService.addRecord(BUYER_STORAGE_KEYS.WHOLESALE_RFQS, newRfq);

    const currentNotifs = buyerStorageService.getData(BUYER_STORAGE_KEYS.NOTIFICATIONS) || [];
    const notifEntry = {
      id: `MSG-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      timestamp: new Date().toISOString(),
      channel: 'Wholesale RFQ',
      recipientRole: 'FPO Agent',
      recipientName: newRfq.buyerBusinessName || newRfq.buyerName,
      recipientPhone: newRfq.buyerPhone,
      message: `New Wholesale Bulk RFQ (${rfqId}): ${newRfq.buyerBusinessName || newRfq.buyerName} submitted ${newRfq.items?.length || 1} bulk line items (Est. ₹${Number(newRfq.estimatedGrandTotal || 0).toLocaleString('en-IN')}).`,
      flowTag: 'Wholesale B2B RFQ',
      entityId: rfqId,
      route: '/agent/wholesale',
      buyerRoute: '/buyer/wholesale',
      isReadByAgent: false,
      isReadByBuyer: false,
      status: 'Received'
    };
    buyerStorageService.setData(BUYER_STORAGE_KEYS.NOTIFICATIONS, [notifEntry, ...currentNotifs].slice(0, 100));

    reloadBuyerData();
    return newRfq;
  };

  // Buyer Accepts an Agent-Approved Wholesale Quote -> Converts straight to Wholesale B2B Order
  const acceptWholesaleRfqToOrder = (rfqId, paymentMode = 'Wholesale Credit (Net 30)') => {
    const allRfqs = buyerStorageService.getData(BUYER_STORAGE_KEYS.WHOLESALE_RFQS) || [];
    const rfq = allRfqs.find(r => r.id === rfqId);
    if (!rfq) return null;

    const orderItems = (rfq.items || []).map(item => {
      const rate = Number(item.quotedUnitPrice || item.unitPrice || item.price || 0);
      const qty = Number(item.quantity) || 1;
      return {
        productId: item.productId,
        productName: item.productName,
        name: item.productName,
        scenario: item.scenario || 'Scenario A',
        sellerName: item.sellerName || 'Velaan Bay Farmers Collective',
        supplierName: item.sellerName || 'Velaan Bay Farmers Collective',
        unitPrice: rate,
        price: rate,
        quantity: qty,
        unit: item.unit || 'KG',
        subtotal: rate * qty,
        total: rate * qty,
        wholesaleSlabBadge: item.quotedUnitPrice ? 'Agent Quoted Rate' : item.slabBadge
      };
    });

    const createdOrder = createOrder({
      buyer: {
        clientId: rfq.clientId,
        name: `${rfq.buyerName} (${rfq.buyerBusinessName})`,
        phone: rfq.buyerPhone,
        email: rfq.buyerEmail,
        address: rfq.deliveryAddress || activeClient?.billingAddress || '',
        gstNumber: rfq.buyerGstNumber,
        district: rfq.district || activeClient?.district || 'Coimbatore',
        pincode: rfq.pincode || activeClient?.pincode || '641012'
      },
      orderCategory: 'Wholesale B2B',
      poNumber: rfq.poNumber || `PO-${rfq.id}`,
      buyerGstNumber: rfq.buyerGstNumber,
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
      deliveryAddress: rfq.deliveryAddress || activeClient?.billingAddress || '',
      paymentMode,
      paymentStatus: paymentMode === 'Wholesale Credit (Net 30)'
        ? 'Credit Approved - Due Net 30'
        : paymentMode.includes('UPI')
          ? 'Payment Submitted - To Verify'
          : 'Paid'
    });

    const updatedRfqs = allRfqs.map(r =>
      r.id === rfqId ? { ...r, status: 'Converted to Order', convertedOrderId: createdOrder.id, convertedAt: new Date().toISOString() } : r
    );
    buyerStorageService.setData(BUYER_STORAGE_KEYS.WHOLESALE_RFQS, updatedRfqs);
    reloadBuyerData();
    return createdOrder;
  };

  const submitComplaint = (complaintData) => {
    const newComplaint = {
      ...complaintData,
      id: `CMP-${Date.now()}`,
      complaintDate: new Date().toISOString().split('T')[0],
      status: 'Submitted',
      tagActionTaken: 'Under Investigation',
      outcome: 'Pending'
    };
    buyerStorageService.addRecord(BUYER_STORAGE_KEYS.COMPLAINTS, newComplaint);
    reloadBuyerData();
    return newComplaint;
  };

  const saveAddress = (addressData) => {
    const current = buyerStorageService.getData(BUYER_STORAGE_KEYS.ADDRESSES) || [];
    const newAddr = {
      ...addressData,
      id: addressData.id || `addr_${Date.now()}`
    };
    current.push(newAddr);
    buyerStorageService.setData(BUYER_STORAGE_KEYS.ADDRESSES, current);
    reloadBuyerData();
    return newAddr;
  };

  const updateClientProfile = (updates) => {
    const allClients = unifiedStorageService.get('vb_platform_clients') || [];
    const targetId = activeClient?.id || activeClientId;
    const updatedClients = allClients.map((c) =>
      c.id === targetId ? { ...c, ...updates } : c
    );
    unifiedStorageService.set('vb_platform_clients', updatedClients);
    setClients(updatedClients);
    showToast('Profile details updated.');
  };

  const markBuyerNotificationsRead = (id = null) => {
    const current = buyerStorageService.getData(BUYER_STORAGE_KEYS.NOTIFICATIONS) || [];
    const updated = current.map(n =>
      !id || n.id === id ? { ...n, isReadByBuyer: true } : n
    );
    buyerStorageService.setData(BUYER_STORAGE_KEYS.NOTIFICATIONS, updated);
    setNotifications(updated);
  };

  // Cross-portal functions
  const importAgentCatalogue = (jsonPayload) => {
    const res = buyerStorageService.importCatalogueFromAgent(jsonPayload);
    reloadBuyerData();
    return res;
  };

  const exportBuyerOrders = () => {
    return buyerStorageService.exportOrdersForAgent();
  };

  const resetToDemoData = () => {
    unifiedStorageService.resetAll();
    reloadBuyerData();
  };

  const syncWithAgentStorage = () => {
    reloadBuyerData();
    const prods = buyerStorageService.getData(BUYER_STORAGE_KEYS.PRODUCTS) || [];
    return { success: true, count: prods.length };
  };

  return (
    <BuyerContext.Provider
      value={{
        fpo,
        clients,
        activeClient,
        switchClient,
        products,
        categories,
        orders,
        invoices,
        resubmitPaymentProof,
        wishlist,
        toggleWishlist,
        complaints,
        submitComplaint,
        addresses,
        saveAddress,
        updateClientProfile,
        stockRequests,
        wholesaleRfqs,
        notifications,
        markBuyerNotificationsRead,
        requestStockNotification,
        submitWholesaleRfq,
        acceptWholesaleRfqToOrder,
        createOrder,
        importAgentCatalogue,
        importCatalogue: importAgentCatalogue,
        exportBuyerOrders,
        exportOrders: exportBuyerOrders,
        resetToDemoData,
        syncWithAgentStorage,
        lastImportInfo,
        reloadBuyerData
      }}
    >
      {children}
    </BuyerContext.Provider>
  );
};

export const useBuyer = () => useContext(BuyerContext);

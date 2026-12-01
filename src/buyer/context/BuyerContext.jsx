import React, { createContext, useContext, useState, useEffect } from 'react';
import { buyerStorageService, BUYER_STORAGE_KEYS } from '../services/storageService';
import { initialCategories } from '../data/dummyData';
import { unifiedStorageService } from '../../shared/services/unifiedStorageService';
import { initialFpoProfile, initialClients } from '../../shared/data/initialData';
import { sanitizeProduceCatalog } from '../../shared/utils/produceImageResolver';

const loadAndHealBuyerProducts = () => {
  const raw = buyerStorageService.getData(BUYER_STORAGE_KEYS.PRODUCTS) || [];
  const { products: healed, wasModified } = sanitizeProduceCatalog(raw);
  if (wasModified) {
    buyerStorageService.setData(BUYER_STORAGE_KEYS.PRODUCTS, healed);
  }
  return healed;
};

const BuyerContext = createContext(null);

export const BuyerProvider = ({ children }) => {
  const [fpo, setFpo] = useState(() => unifiedStorageService.get('vb_platform_profile') || unifiedStorageService.get('vb_platform_fpo') || initialFpoProfile);
  const [clients, setClients] = useState(() => unifiedStorageService.get('vb_platform_clients') || initialClients);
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
  const [notifications, setNotifications] = useState(() => buyerStorageService.getData(BUYER_STORAGE_KEYS.NOTIFICATIONS) || []);
  const [lastImportInfo, setLastImportInfo] = useState(() => buyerStorageService.getData(BUYER_STORAGE_KEYS.LAST_CATALOGUE_IMPORT));

  const activeClient = clients.find(c => c.id === activeClientId) || clients[0] || initialClients[0];

  const reloadBuyerData = () => {
    setFpo(unifiedStorageService.get('vb_platform_profile') || unifiedStorageService.get('vb_platform_fpo') || initialFpoProfile);
    setClients(unifiedStorageService.get('vb_platform_clients') || initialClients);
    setProducts(loadAndHealBuyerProducts());
    setOrders(buyerStorageService.getData(BUYER_STORAGE_KEYS.ORDERS) || []);
    setWishlist(buyerStorageService.getData(BUYER_STORAGE_KEYS.WISHLIST) || []);
    setComplaints(buyerStorageService.getData(BUYER_STORAGE_KEYS.COMPLAINTS) || []);
    setAddresses(buyerStorageService.getData(BUYER_STORAGE_KEYS.ADDRESSES) || []);
    setStockRequests(buyerStorageService.getData(BUYER_STORAGE_KEYS.STOCK_REQUESTS) || []);
    setNotifications(buyerStorageService.getData(BUYER_STORAGE_KEYS.NOTIFICATIONS) || []);
    setLastImportInfo(buyerStorageService.getData(BUYER_STORAGE_KEYS.LAST_CATALOGUE_IMPORT));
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
    const handleUpdate = () => {
      reloadBuyerData();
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
      const prodFromCatalog = currentCatalog.find(p => p.id === (item.productId || item.id)) || {};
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
        productId: item.productId || prod.id,
        productName: pName,
        name: pName,
        sellerName: sName,
        supplierName: sName,
        quantity: qty,
        unit: item.unit || prod.unit || 'KG',
        unitPrice: unitPrice,
        price: unitPrice,
        subtotal: subtotal,
        total: subtotal,
        supplierPrice: Number(prod.agreedSupplierPrice || prod.supplierPrice || prod.purchasePrice || (unitPrice > 40 ? unitPrice - 40 : unitPrice)),
        commission: Number(prod.fpoCommission || prod.commissionOrMargin || 40),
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
      date: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      stockLocked: true,
      dcGenerated: false,
      invoiceGenerated: true
    };

    // Deduct stock in platform view
    const currentProducts = buyerStorageService.getData(BUYER_STORAGE_KEYS.PRODUCTS) || [];
    formattedItems.forEach(item => {
      const prod = currentProducts.find(p => p.id === item.productId);
      if (prod) {
        const curAvail = (prod.availableQuantity !== null && prod.availableQuantity !== undefined && !isNaN(prod.availableQuantity))
          ? Number(prod.availableQuantity)
          : Math.max(0, Number(prod.totalStock || prod.totalQuantity || 100) - Number(prod.lockedQuantity || 0));
        prod.availableQuantity = Math.max(0, curAvail - (Number(item.quantity) || 1));
        prod.lockedQuantity = (Number(prod.lockedQuantity) || 0) + (Number(item.quantity) || 1);
      }
    });

    buyerStorageService.setData(BUYER_STORAGE_KEYS.PRODUCTS, currentProducts);
    buyerStorageService.addRecord(BUYER_STORAGE_KEYS.ORDERS, newOrder);

    // Sync client stats & wholesale credit balance
    const storedClients = unifiedStorageService.get('vb_platform_clients') || initialClients;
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

    // Also auto-generate invoice record
    const invoiceId = `INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const newInvoice = {
      id: invoiceId,
      invoiceNumber: `INV/VB/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`,
      orderId,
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
      productId: product.id,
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
      channel: 'In-App Alert (C12)',
      recipientRole: 'FPO Agent',
      recipientName: 'Inventory & Procurement Desk',
      recipientPhone: newReq.buyerPhone,
      message: `Buyer Restock Request (${reqId}): ${newReq.buyerBusinessName || newReq.buyerName} asked to notify for ${newReq.requestedQuantity} ${newReq.unit} of "${newReq.productName}" via ${preferredChannel}.`,
      flowTag: 'C12 Buyer Notify Me',
      entityId: reqId,
      status: 'Received'
    };
    buyerStorageService.setData(BUYER_STORAGE_KEYS.NOTIFICATIONS, [notifEntry, ...currentNotifs].slice(0, 100));

    reloadBuyerData();
    return newReq;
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
        wishlist,
        toggleWishlist,
        complaints,
        submitComplaint,
        addresses,
        saveAddress,
        stockRequests,
        notifications,
        requestStockNotification,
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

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

    const newOrder = {
      ...orderData,
      id: orderId,
      orderType: 'Online (Buyer Portal)',
      scenario: formattedItems[0]?.scenario || 'A',
      customerName: buyerName,
      customerMobile: buyerMobile,
      customerEmail: buyerEmail,
      buyerName: buyerName,
      buyerPhone: buyerMobile,
      buyerEmail: buyerEmail,
      items: formattedItems,
      subtotal: orderData.itemsSubtotal || totalAmount,
      deliveryFee: orderData.deliveryCharges || 0,
      deliveryCharges: orderData.deliveryCharges || 0,
      totalAmount: totalAmount,
      grandTotal: totalAmount,
      total: totalAmount,
      deliveryType: deliveryType,
      deliveryMode: deliveryType,
      paymentMode: orderData.paymentMode || 'Online (Razorpay)',
      paymentStatus: orderData.paymentMode?.includes('UPI') ? 'Payment Submitted' : 'Paid',
      orderStatus: orderData.paymentMode?.includes('UPI') ? 'Pending' : 'Confirmed',
      status: orderData.paymentMode?.includes('UPI') ? 'Pending Verification' : 'Confirmed',
      paymentReference: orderData.paymentReference || `TXN-ONL-${Date.now().toString().slice(-6)}`,
      paymentProofUrl: orderData.paymentProofUrl || null,
      date: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      stockLocked: true,
      dcGenerated: false,
      invoiceGenerated: false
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

    // Also auto-generate invoice record
    const invoiceId = `INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const newInvoice = {
      id: invoiceId,
      invoiceNumber: `INV/VB/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`,
      orderId,
      date: new Date().toISOString().split('T')[0],
      grandTotal: totalAmount,
      subtotal: newOrder.subtotal,
      deliveryCharge: newOrder.deliveryFee,
      items: formattedItems,
      paymentStatus: newOrder.paymentStatus,
      paymentMode: newOrder.paymentMode,
      buyerDetails: {
        name: buyerName,
        phone: buyerMobile,
        email: buyerEmail,
        address: orderData.deliveryAddress
      }
    };
    buyerStorageService.addRecord(BUYER_STORAGE_KEYS.INVOICES, newInvoice);

    reloadBuyerData();
    return newOrder;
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

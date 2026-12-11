// Supplier payables, payouts & dispatch (Flows F14 / F24).
//
// Scenario A (commission): the goods belong to the supplier. When a buyer pays for
// an order, the FPO keeps its commission and owes each supplier
//   agreed supplier price × quantity
// — one payable per supplier per order (an order can hold items from several
// supplier-site cards). The supplier may also ship the goods directly to the buyer;
// that leg is tracked per supplier on the order (`order.supplierDispatch`).
//
// Scenario B (procurement): the FPO bought the batch. It owes the supplier
//   purchase price × accepted quantity
// on the supplier's agreed payment cycle, whether or not the goods have sold.
//
// Scenario A settlement order (per supplier on an order):
//   1. Buyer pays the FPO (payment verified).
//   2. The supplier delivers; the agent updates that supplier's delivery leg to
//      "Delivered to Buyer".
//   3. Only then is the supplier's balance payable.
// Payables can be paid in parts. Every payout is kept in `payments`; the balance and
// status are derived from them.

import { isScenarioB, supplierKeyOf } from './inventoryStock';

export const SUPPLIER_PAYOUT_MODES = [
  'UPI Transfer',
  'Bank Transfer (NEFT/RTGS/IMPS)',
  'Cash',
  'Cheque'
];

export const SUPPLIER_DISPATCH_STEPS = [
  'Awaiting Supplier Dispatch',
  'Packed at Supplier Site',
  'Dispatched',
  'Delivered to Buyer'
];

export const SUPPLIER_DISPATCH_MODES = ['Supplier Direct Delivery', 'FPO Pickup & Delivery'];

const num = (v) => Number(v) || 0;

// Buyer settlement for an order: verified UPI / online payments count as paid;
// cash on delivery only counts once the order is delivered.
export const isBuyerPaymentComplete = (order) => {
  if (!order) return false;
  const status = String(order.paymentStatus || '').toLowerCase();
  if (status.startsWith('paid') || status.startsWith('verified') || status.includes('settled')) return true;
  if (status === 'cod' || status.includes('cash on delivery')) return order.orderStatus === 'Delivered';
  return false;
};

export const payableIdFor = (orderId, supplierKey) => `SL-${orderId}-${supplierKey}`;

export const itemSupplierKey = (item) =>
  supplierKeyOf({ supplierId: item?.supplierId, supplierName: item?.supplierName || item?.sellerName });

// Scenario A payables for one order, grouped by supplier.
export const buildScenarioAPayables = (order, suppliers = []) => {
  if (!order || order.orderStatus === 'Cancelled') return [];
  const aItems = (order.items || []).filter(i => !isScenarioB(i.scenario || order.scenario));
  if (aItems.length === 0) return [];

  const buyerPaid = isBuyerPaymentComplete(order);
  const groups = new Map();
  aItems.forEach(item => {
    const key = itemSupplierKey(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  });

  return [...groups.entries()].map(([key, items]) => {
    const first = items[0];
    const sup = suppliers.find(s => s.id === first.supplierId || s.name === (first.supplierName || first.sellerName));
    const lines = items.map(i => {
      const qty = num(i.quantity) || 1;
      const sellRate = num(i.unitPrice ?? i.price);
      const costRate = num(i.agreedSupplierPrice ?? i.supplierPrice ?? i.purchasePrice);
      return { productName: i.productName || i.name, quantity: qty, unit: i.unit || 'KG', sellRate, costRate };
    });
    const payable = lines.reduce((acc, l) => acc + l.costRate * l.quantity, 0);
    const sales = lines.reduce((acc, l) => acc + l.sellRate * l.quantity, 0);
    const totalQty = lines.reduce((acc, l) => acc + l.quantity, 0);
    const label = lines.map(l => `${l.quantity} ${l.unit} ${l.productName}`).join(', ');

    return {
      id: payableIdFor(order.id, key),
      supplierKey: key,
      date: String(order.date || order.createdAt || new Date().toISOString()).split('T')[0],
      supplierId: first.supplierId || sup?.id || '',
      supplierName: first.supplierName || first.sellerName || sup?.name || 'Member Farmer',
      scenario: 'Scenario A',
      orderId: order.id,
      orderStatus: order.orderStatus,
      productName: lines.length === 1 ? lines[0].productName : `${lines.length} products`,
      quantity: totalQty,
      unit: lines[0].unit,
      lines,
      baseCostPrice: lines.length === 1 ? lines[0].costRate : undefined,
      sellingPrice: lines.length === 1 ? lines[0].sellRate : undefined,
      produceSubtotal: sales,
      transportCharges: num(order.deliveryCharges ?? order.deliveryFee),
      gstAmount: num(order.gstAmount),
      gstRate: num(order.gstRate),
      gatewayFee: num(order.gatewayFee),
      orderTotal: num(order.grandTotal) || sales,
      commissionObtained: Math.max(0, sales - payable),
      buyerPaymentStatus: order.paymentStatus || 'Pending',
      buyerPaymentCompleted: buyerPaid,
      description: `${label} (${order.buyer?.name || order.buyerName || order.customerName || 'Buyer'})`,
      agreedPaymentCycle: sup?.agreedPaymentCycle || 'On Buyer Settlement',
      creditAmount: payable
    };
  });
};

export const totalPaid = (entry) =>
  Array.isArray(entry?.payments) && entry.payments.length > 0
    ? entry.payments.reduce((acc, p) => acc + num(p.amount), 0)
    : num(entry?.debitAmount);

// Balance + status from payouts made so far.
export const withPayoutStatus = (entry) => {
  const paid = totalPaid(entry);
  const balance = Math.max(0, num(entry.creditAmount) - paid);
  let status = entry.status;
  if (num(entry.creditAmount) > 0 && balance <= 0) status = 'Paid & Settled';
  else if (paid > 0) status = 'Partially Paid';
  else if (entry.scenario === 'Scenario A') {
    if (!entry.buyerPaymentCompleted) status = 'Awaiting Buyer Payment';
    else if (entry.supplierDelivered === false) status = 'Awaiting Delivery Confirmation';
    else status = 'Payable (Delivered)';
  }
  return { ...entry, debitAmount: paid, balance, status };
};

// Scenario A: pay the supplier only after the buyer has paid the FPO AND the agent
// has confirmed that supplier's delivery. `label` is a short button text.
export const canPaySupplier = (entry) => {
  if (!entry || num(entry.balance) <= 0) return { ok: false, reason: 'Already settled', label: 'Settled' };
  if (entry.scenario === 'Scenario A' && !entry.buyerPaymentCompleted) {
    return { ok: false, reason: 'Awaiting buyer payment — supplier is paid after the buyer settles', label: 'Awaiting Buyer Payment' };
  }
  if (entry.scenario === 'Scenario A' && entry.supplierDelivered === false) {
    return {
      ok: false,
      reason: 'Update this supplier\'s delivery to "Delivered to Buyer" first — the balance is paid after delivery',
      label: 'Confirm Delivery First'
    };
  }
  return { ok: true, reason: '', label: 'Pay Supplier' };
};

// Scenario A payable rows for one order: saved ledger entries (with payouts) win,
// otherwise they are computed from the order. Buyer settlement is read live.
export const resolveOrderPayables = (order, ledgerEntries = [], suppliers = []) => {
  if (!order) return [];
  const buyerPaid = isBuyerPaymentComplete(order);
  const saved = ledgerEntries.filter(e => e.scenario === 'Scenario A' && e.orderId === order.id);
  // Older entries were one per order (no supplierKey) — show them as they are.
  if (saved.some(e => !e.supplierKey)) {
    return saved.map(e => withPayoutStatus({
      ...e,
      buyerPaymentCompleted: buyerPaid,
      orderStatus: order.orderStatus,
      supplierDelivered: order.orderStatus === 'Delivered'
    }));
  }
  return buildScenarioAPayables(order, suppliers).map(p => {
    const stored = saved.find(e => e.id === p.id);
    const dispatchStatus = getSupplierDispatch(order, p.supplierKey).status;
    const live = {
      buyerPaymentCompleted: buyerPaid,
      buyerPaymentStatus: order.paymentStatus,
      orderStatus: order.orderStatus,
      dispatchStatus,
      supplierDelivered: dispatchStatus === 'Delivered to Buyer'
    };
    return withPayoutStatus(
      stored
        ? { ...p, ...stored, ...live }
        : { ...p, ...live, payments: [], isVirtualOrderRow: true }
    );
  });
};

// Supplier leg of a Scenario A order (who ships, and how far it has got).
export const getSupplierDispatch = (order, supplierKey) => {
  const saved = order?.supplierDispatch?.[supplierKey];
  if (saved?.status) return saved;
  const deliveryMethod = order?.deliveryMethod || order?.deliveryMode || '';
  const mode = /supplier/i.test(deliveryMethod) ? SUPPLIER_DISPATCH_MODES[0] : SUPPLIER_DISPATCH_MODES[1];
  let status = SUPPLIER_DISPATCH_STEPS[0];
  if (order?.orderStatus === 'Delivered') status = 'Delivered to Buyer';
  else if (order?.deliveryChallanId || order?.orderStatus === 'Order Fulfilled' || order?.orderStatus === 'Dispatched') status = 'Dispatched';
  return { status, mode, history: [] };
};

export const dispatchBadgeClass = (status) => {
  if (status === 'Delivered to Buyer') return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  if (status === 'Dispatched') return 'bg-sky-50 text-sky-800 border-sky-200';
  if (status === 'Packed at Supplier Site') return 'bg-indigo-50 text-indigo-800 border-indigo-200';
  return 'bg-amber-50 text-amber-800 border-amber-200';
};

// Every payout made to suppliers (Scenario A orders + Scenario B batches) as flat
// rows, newest first, with the running balance left on that payable after each one.
// Older entries saved before `payments[]` existed show as a single payment.
export const buildSupplierPaymentRegister = (entries = []) => {
  const rows = [];
  entries.forEach(entry => {
    const payments = Array.isArray(entry.payments) && entry.payments.length > 0
      ? entry.payments
      : num(entry.debitAmount) > 0
        ? [{
            id: `${entry.id}-legacy`,
            amount: num(entry.debitAmount),
            mode: entry.paymentMode || '—',
            reference: entry.paymentRef || '',
            paidOn: (entry.paidAt || entry.date || '').split('T')[0],
            recordedAt: entry.paidAt || entry.date || ''
          }]
        : [];
    let paidSoFar = 0;
    payments.forEach(p => {
      paidSoFar += num(p.amount);
      rows.push({
        ...p,
        id: p.id || `${entry.id}-${paidSoFar}`,
        ledgerId: entry.id,
        scenario: entry.scenario,
        supplierId: entry.supplierId,
        supplierName: entry.supplierName,
        orderId: entry.orderId || '',
        reference: p.reference || '',
        against: entry.scenario === 'Scenario A'
          ? (entry.orderId || entry.id)
          : (entry.inventoryId || entry.id),
        description: entry.description || entry.productName || '',
        payableTotal: num(entry.creditAmount),
        balanceAfter: Math.max(0, num(entry.creditAmount) - paidSoFar)
      });
    });
  });
  return rows.sort((a, b) =>
    String(b.recordedAt || b.paidOn || '').localeCompare(String(a.recordedAt || a.paidOn || '')));
};

// Scenario A orders (produce shipped from supplier sites) are closed per supplier on the
// Invoices & Payouts page, so in the order screens a fulfilled Scenario A order is shown read-only as
// "In Transit" / "Partly Delivered". Scenario B orders are marked delivered directly.
export const getOrderDisplayStatus = (order, suppliers = []) => {
  const payables = buildScenarioAPayables(order, suppliers);
  const isSupplierRouted = payables.length > 0;
  if (order.orderStatus !== 'Order Fulfilled' || !isSupplierRouted) {
    return { label: order.orderStatus, isSupplierRouted, inTransit: false };
  }
  const delivered = payables.filter(p => getSupplierDispatch(order, p.supplierKey).status === 'Delivered to Buyer').length;
  return {
    label: delivered > 0 ? `Partly Delivered (${delivered}/${payables.length})` : 'In Transit',
    isSupplierRouted,
    inTransit: true
  };
};

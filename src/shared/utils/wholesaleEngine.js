/**
 * Unified Wholesale B2B Order, Tiered Volume Pricing & Credit Line Engine
 * Shared by Buyer Portal & Agent ERP Portal for consistent B2B wholesale handling.
 */

export const WHOLESALE_SLABS = [
  { minQty: 100, discountPercent: 12, label: 'Institutional Contract (100+ units)', badge: '12% Bulk Off' },
  { minQty: 50, discountPercent: 8, label: 'Wholesale Tier 2 (50–99 units)', badge: '8% Wholesale' },
  { minQty: 25, discountPercent: 5, label: 'Wholesale Tier 1 (25–49 units)', badge: '5% Trade Off' }
];

export const isWholesaleClient = (client) => {
  if (!client) return false;
  const hay = `${client.type || ''} ${client.category || ''}`.toLowerCase();
  return (
    hay.includes('wholesale') ||
    hay.includes('processor') ||
    hay.includes('manufacturer') ||
    hay.includes('institutional') ||
    hay.includes('co-operative') ||
    hay.includes('cooperative') ||
    hay.includes('bulk')
  );
};

/**
 * Returns effective wholesale pricing for a product line at a given quantity.
 * Wholesale accounts unlock automatic tiered slab rebates starting at 25+ units
 * (or any volume buyer meeting bulk thresholds if applyBulkAlways=true).
 */
export const getWholesaleTierPricing = (product, quantity = 1, client = null, applyBulkAlways = false) => {
  const basePrice = Number(product?.salesPrice ?? product?.price ?? 0);
  const qty = Math.max(1, Number(quantity) || 1);
  const wholesaleEligible = applyBulkAlways || isWholesaleClient(client);

  let matchedSlab = null;
  if (wholesaleEligible) {
    matchedSlab = WHOLESALE_SLABS.find(slab => qty >= slab.minQty) || null;
  }

  const discountPercent = matchedSlab ? matchedSlab.discountPercent : 0;
  const effectiveUnitPrice = discountPercent > 0
    ? Math.round(basePrice * (1 - discountPercent / 100))
    : basePrice;

  const lineBaseTotal = basePrice * qty;
  const lineEffectiveTotal = effectiveUnitPrice * qty;
  const wholesaleSavings = Math.max(0, lineBaseTotal - lineEffectiveTotal);

  const recommendedWholesaleMoq = Math.max(Number(product?.minOrderQty) || 1, 25);

  return {
    basePrice,
    effectiveUnitPrice,
    discountPercent,
    slabLabel: matchedSlab?.label || null,
    slabBadge: matchedSlab?.badge || null,
    lineBaseTotal,
    lineEffectiveTotal,
    wholesaleSavings,
    isWholesaleApplied: discountPercent > 0,
    isWholesaleClient: wholesaleEligible,
    recommendedWholesaleMoq,
    nextSlab: WHOLESALE_SLABS.slice().reverse().find(s => qty < s.minQty) || null
  };
};

/**
 * Computes live credit metrics and live procurement totals for a B2B client
 * combining baseline history + active live platform orders.
 */
export const computeClientCreditSummary = (client, orders = []) => {
  if (!client) {
    return {
      creditLimit: 0,
      usedCredit: 0,
      availableCredit: 0,
      utilizationPercent: 0,
      liveOrdersCount: 0,
      liveLifetimeSpend: 0,
      pendingCreditOrders: []
    };
  }

  const creditLimit = Number(client.creditLimit) || 0;
  const clientOrders = (orders || []).filter(o => {
    const matchId = o.buyer?.clientId && o.buyer.clientId === client.id;
    const matchGst = client.gstNumber && client.gstNumber !== 'Unregistered (B2C Group)' && o.buyer?.gstNumber === client.gstNumber;
    const matchPhone = client.phone && o.buyer?.phone === client.phone;
    const matchEmail = client.email && o.buyer?.email === client.email;
    return matchId || matchGst || matchPhone || matchEmail;
  });

  const activeNonCancelled = clientOrders.filter(o => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Rejected');

  const pendingCreditOrders = activeNonCancelled.filter(o =>
    o.paymentStatus === 'Credit Approved - Due Net 30' ||
    o.paymentMode === 'Wholesale Credit (Net 30)'
  );

  const unpaidCreditSum = pendingCreditOrders
    .filter(o => o.paymentStatus !== 'Paid')
    .reduce((sum, o) => sum + (Number(o.grandTotal) || 0), 0);

  const usedCredit = Math.max(unpaidCreditSum, Number(client.outstandingBalance) || 0);
  const availableCredit = Math.max(0, creditLimit - usedCredit);
  const utilizationPercent = creditLimit > 0 ? Math.min(100, Math.round((usedCredit / creditLimit) * 100)) : 0;

  const liveOrderSpend = activeNonCancelled.reduce((sum, o) => sum + (Number(o.grandTotal) || 0), 0);

  return {
    creditLimit,
    usedCredit,
    availableCredit,
    utilizationPercent,
    liveOrdersCount: Math.max(Number(client.ordersCount) || 0, activeNonCancelled.length),
    liveLifetimeSpend: Math.max(Number(client.lifetimeSpend) || 0, liveOrderSpend),
    clientOrders: activeNonCancelled,
    pendingCreditOrders
  };
};

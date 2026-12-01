/**
 * Agricultural & Processed Produce GST Calculation Helper (Flows F08 Step 5, F09 & F13)
 * Standard Indian GST rules:
 * - Unprocessed fresh agricultural produce (Tender Coconut, Nungu, Raw Millets, Raw Turmeric) = 0% (Exempt)
 * - Value-added / processed & packaged agri goods (Karupatti, Panangarkandu, Padaneer Syrup, Chekku Oil, Leaf Crafts) = 5% GST (2.5% CGST + 2.5% SGST)
 */

export const getItemGstRate = (itemOrProduct = {}, gstOverride = null) => {
  if (gstOverride !== null && gstOverride !== undefined && gstOverride !== 'auto') {
    return Number(gstOverride) || 0;
  }

  if (typeof itemOrProduct.gstRate === 'number') {
    return itemOrProduct.gstRate;
  }

  const query = `${itemOrProduct.productName || itemOrProduct.name || ''} ${itemOrProduct.category || ''}`.toLowerCase();

  // Processed / packaged sweetening & artisanal value-added items -> 5% GST
  if (
    query.includes('karupatti') ||
    query.includes('jaggery') ||
    query.includes('candy') ||
    query.includes('karkandu') ||
    query.includes('syrup') ||
    query.includes('neera') ||
    query.includes('oil') ||
    query.includes('basket') ||
    query.includes('processed') ||
    query.includes('handicraft')
  ) {
    return 5;
  }

  // Fresh fruits, coconuts, raw spices & grains -> 0% GST Exempt
  return 0;
};

export const calculateOrderGstSummary = ({
  items = [],
  deliveryCharges = 0,
  discountAmount = 0,
  gstOverride = 'auto'
}) => {
  let rawItemsSubtotal = 0;
  let weightedGstTotal = 0;

  items.forEach((item) => {
    const qty = Number(item.quantity) || 1;
    const price = Number(item.unitPrice ?? item.price ?? item.salesPrice ?? 0);
    const lineSub = Number(item.subtotal ?? item.total ?? (price * qty));
    const rate = getItemGstRate(item, gstOverride);

    rawItemsSubtotal += lineSub;
    // Apply proportional discount share to taxable value if coupon used
    const discountRatio = rawItemsSubtotal > 0 ? Math.max(0, 1 - discountAmount / Math.max(1, lineSub)) : 1;
    const effectiveLineTaxable = Math.max(0, lineSub * (items.length === 1 ? discountRatio : 1));
    weightedGstTotal += (effectiveLineTaxable * rate) / 100;
  });

  // Re-adjust cleanly across total discounted subtotal when multiple items exist
  const netItemsSubtotal = Math.max(0, rawItemsSubtotal - Number(discountAmount || 0));
  if (items.length > 1 && rawItemsSubtotal > 0 && discountAmount > 0) {
    const scaleFactor = netItemsSubtotal / rawItemsSubtotal;
    weightedGstTotal = weightedGstTotal * scaleFactor;
  }

  const gstAmount = Math.round(weightedGstTotal);
  const cgst = Number((gstAmount / 2).toFixed(2));
  const sgst = Number((gstAmount / 2).toFixed(2));
  const effectiveRate =
    gstOverride !== null && gstOverride !== undefined && gstOverride !== 'auto'
      ? Number(gstOverride) || 0
      : netItemsSubtotal > 0 && gstAmount > 0
        ? Math.round((gstAmount / netItemsSubtotal) * 100)
        : 0;
  const delivery = Number(deliveryCharges || 0);
  const grandTotal = netItemsSubtotal + delivery + gstAmount;

  return {
    rawItemsSubtotal,
    netItemsSubtotal,
    deliveryCharges: delivery,
    gstRate: effectiveRate,
    gstAmount,
    cgst,
    sgst,
    grandTotal
  };
};

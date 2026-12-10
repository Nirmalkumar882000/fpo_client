/**
 * Unified Communication & Notification Service for Velaan Bay FPO
 * Handles SMS & WhatsApp Web dispatch templates, URL generation, and audit logging
 * across Flows F03, F04, F05, F11, F12, F13, F14, F15, F16-F18, F24, F25.
 */

export const sanitizePhoneDigits = (phone = '') => {
  const digits = String(phone).replace(/\D/g, '');
  if (!digits) return '919443182740';
  if (digits.length === 10) return `91${digits}`;
  if (digits.startsWith('0') && digits.length === 11) return `91${digits.slice(1)}`;
  return digits;
};

export const buildWhatsAppWebUrl = (phone, message) => {
  const cleanPhone = sanitizePhoneDigits(phone);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
};

export const buildSmsUri = (phone, message) => {
  const cleanPhone = sanitizePhoneDigits(phone);
  return `sms:+${cleanPhone}?body=${encodeURIComponent(message)}`;
};

// F03 Step 5: Price Agreed Confirmation to Supplier (SMS / WhatsApp)
export const buildOfferAgreedMessage = (offer, supplier, fpoName = 'Velaan Bay FPO') => {
  const rate = offer.agreedPrice || offer.negotiatedPrice;
  const routeNote =
    offer.scenario === 'Scenario B'
      ? 'Next Step (F16): FPO Sourcing Route (Pickup/Delivery) will be scheduled shortly.'
      : 'Next Step (F04): QC officer will be assigned for supplier-site quality inspection.';

  return [
    `[${fpoName} - Price Agreed (F03)]`,
    `Dear ${offer.supplierName || supplier?.name || 'Supplier'},`,
    `Your supply offer ${offer.id} for ${offer.productName} (${offer.quantity} ${offer.unit}) under ${offer.scenario} is APPROVED.`,
    `Agreed Rate: ₹${rate}/${offer.unit}`,
    routeNote,
    offer.negotiationNotes ? `Remarks: ${offer.negotiationNotes}` : '',
    `Thank you - ${fpoName}`
  ]
    .filter(Boolean)
    .join('\n');
};

// F03 Step 2 (No): Offer Not Agreed Reason to Supplier
export const buildOfferRejectedMessage = (offer, supplier, reason, fpoName = 'Velaan Bay FPO') => {
  return [
    `[${fpoName} - Offer Closed (F03)]`,
    `Dear ${offer.supplierName || supplier?.name || 'Supplier'},`,
    `Your supply offer ${offer.id} (${offer.productName} - ${offer.quantity} ${offer.unit}) could not proceed as price was not agreed.`,
    `Reason: ${reason || offer.negotiationNotes || 'Price above current APMC benchmark.'}`,
    `Please contact FPO procurement desk for fresh offers.`
  ].join('\n');
};

// F04 Boxes 3 & 4: Inform Supplier on QC Outcome (Partial Acceptance / Full Rejection / Pass)
export const buildQcNotificationMessage = ({
  offer,
  qcRecord,
  supplier,
  decision,
  goodQuantity,
  rejectedQuantity,
  reason,
  fpoName = 'Velaan Bay FPO'
}) => {
  const unit = offer?.unit || qcRecord?.unit || 'KG';
  const prod = offer?.productName || qcRecord?.productName || 'Produce';
  const supName = offer?.supplierName || qcRecord?.supplierName || supplier?.name || 'Supplier';

  if (decision === 'Rejected') {
    return [
      `[${fpoName} - QC REJECTED (F04)]`,
      `Dear ${supName},`,
      `Offer ${offer?.id || qcRecord?.offerId} (${prod} - ${Number(goodQuantity) + Number(rejectedQuantity)} ${unit}) FAILED Quality Inspection (${qcRecord?.id || 'QC'}).`,
      `Decision: FULL REJECTION (0 ${unit} accepted). Item will NOT be listed in marketplace.`,
      `Reason: ${reason || qcRecord?.qcNotes || 'Quality parameters outside FPO standards.'}`,
      `Inspected By: ${qcRecord?.qcStaff || 'FPO QC Staff'}`,
      `Please contact FPO QC Team for re-sorting.`
    ].join('\n');
  }

  if (decision === 'Partial Acceptance') {
    return [
      `[${fpoName} - QC PARTIAL ACCEPTANCE (F04)]`,
      `Dear ${supName},`,
      `Offer ${offer?.id || qcRecord?.offerId} (${prod}) completed Quality Inspection (${qcRecord?.id || 'QC'}).`,
      `Accepted Qty: ${goodQuantity} ${unit} (Listed for Sale)`,
      `Rejected Qty: ${rejectedQuantity} ${unit} (Remains at Supplier Site - Not Listed)`,
      `Rejection Reason: ${reason || qcRecord?.qcNotes || 'Surface moisture / grading tolerance mismatch.'}`,
      `Inspected By: ${qcRecord?.qcStaff || 'FPO QC Staff'}`,
      `Next Step (F05): Confirm stock lock for ${goodQuantity} ${unit}.`
    ].join('\n');
  }

  return [
    `[${fpoName} - QC PASSED (F04)]`,
    `Dear ${supName},`,
    `Good news! Offer ${offer?.id || qcRecord?.offerId} (${prod}) PASSED 100% QC (${qcRecord?.id || 'QC'}).`,
    `Accepted Qty: ${goodQuantity} ${unit} • Grade: ${qcRecord?.grade || 'Grade A'}`,
    `Inspected By: ${qcRecord?.qcStaff || 'FPO QC Staff'}`,
    `Proceeding to Inventory Lock (F05) & Buyer Portal Publishing.`
  ].join('\n');
};

// F05 Decision 03: Supplier Stock Lock Confirmation Request
export const buildStockLockRequestMessage = ({ inventoryItem, supplier, fpoName = 'Velaan Bay FPO' }) => {
  return [
    `[${fpoName} - STOCK LOCK CONFIRMATION (F05)]`,
    `Dear ${inventoryItem.supplierName || supplier?.name || 'Supplier'},`,
    `Please confirm if you are holding & locking the full accepted stock for Velaan Bay Buyer Portal orders:`,
    `Produce: ${inventoryItem.productName}`,
    `Batch ID: ${inventoryItem.id}`,
    `Expected Available Qty: ${inventoryItem.availableQuantity} ${inventoryItem.unit}`,
    `Agreed Price: Rs.${inventoryItem.agreedSupplierPrice}/${inventoryItem.unit}`,
    `Reply "LOCK ${inventoryItem.availableQuantity}" if full qty is locked for FPO, or reply with your revised stock qty if sold locally.`
  ].join('\n');
};

// F12 Delivery Challan Sharing (Buyer Pickup -> Buyer; Supplier Direct -> Supplier)
export const buildDeliveryChallanMessage = ({
  dc,
  order,
  targetRole = 'buyer', // 'buyer' | 'supplier'
  supplier,
  fpoName = 'Velaan Bay FPO'
}) => {
  const dcNum = dc?.challanNumber || order?.deliveryDetails?.challanNumber || `DC-${order?.id}`;
  const mode = dc?.deliveryMethod || order?.deliveryMode || 'FPO Delivery';
  const itemsList = (dc?.items || order?.items || [])
    .map((i, idx) => `${idx + 1}. ${i.productName || i.name} - ${i.quantity} ${i.unit || 'KG'}`)
    .join('\n');

  const pickupLocation =
    dc?.pickupAddress ||
    order?.items?.[0]?.pickupAddress ||
    supplier?.farmLocation ||
    `${supplier?.village || ''}, ${supplier?.district || 'Tamil Nadu'}`;

  if (targetRole === 'supplier') {
    return [
      `[${fpoName} - DELIVERY CHALLAN SHARE (F12)]`,
      `Dear ${supplier?.name || dc?.items?.[0]?.supplier || 'Supplier'},`,
      `Order ${dc?.orderId || order?.id} is CONFIRMED. Delivery Challan: ${dcNum}`,
      `Delivery Mode: ${mode}`,
      mode.toLowerCase().includes('pickup')
        ? `ACTION REQUIRED: Buyer (${dc?.buyerName || order?.buyer?.name}, ${dc?.buyerPhone || order?.buyer?.phone}) will PICK UP from your farm site: ${pickupLocation}. Please verify DC# ${dcNum} before handover.`
        : `ACTION REQUIRED: Please DISPATCH produce directly to Buyer:\nBuyer: ${dc?.buyerName || order?.buyer?.name}\nPhone: ${dc?.buyerPhone || order?.buyer?.phone}\nDelivery Address: ${dc?.deliveryAddress || order?.buyer?.address}\nCapture buyer signature/POD upon delivery.`,
      `Items:\n${itemsList}`,
      dc?.vehicleNumber ? `Vehicle/Transport: ${dc.vehicleNumber} (${dc.driverName})` : '',
      `Instructions: ${dc?.notes || 'Verify count/weight at handover.'}`
    ]
      .filter(Boolean)
      .join('\n');
  }

  // Buyer message (especially when Delivery Mode = Buyer Pickup or FPO Delivery)
  return [
    `[${fpoName} - DIGITAL DELIVERY CHALLAN (F12)]`,
    `Dear ${dc?.buyerName || order?.buyer?.name || 'Customer'},`,
    `Your Delivery Challan ${dcNum} for Order ${dc?.orderId || order?.id} is ready!`,
    `Delivery Mode: ${mode}`,
    mode.toLowerCase().includes('pickup')
      ? `PICKUP LOCATION (₹0 Fee): ${pickupLocation}\nSupplier Contact: ${supplier?.name || 'Farm Representative'} (${supplier?.mobile || '+91 94431 82740'})\nPlease show this DC# ${dcNum} at farm site during pickup.`
      : `Delivery Address: ${dc?.deliveryAddress || order?.buyer?.address}\nVehicle: ${dc?.vehicleNumber || 'TN-38-BZ-4102'}\nDriver: ${dc?.driverName || 'S. Murugan'} (${dc?.driverPhone || '+91 96299 55667'})`,
    `Produce Items:\n${itemsList}`,
    `Thank you for sourcing directly from farmers via ${fpoName}!`
  ]
    .filter(Boolean)
    .join('\n');
};

// F15 / F25 Complaint Resolution Notice (Supplier & Buyer)
export const buildComplaintNoticeMessage = ({
  complaint,
  targetRole = 'supplier',
  isValid,
  outcome,
  tagAction,
  notes,
  fpoName = 'Velaan Bay FPO'
}) => {
  if (targetRole === 'supplier') {
    return [
      `[${fpoName} - QUALITY COMPLAINT GOVERNANCE (F15)]`,
      `Dear ${complaint.supplierName || 'Supplier'},`,
      `Quality Complaint ${complaint.id} (Order ${complaint.orderId} - ${complaint.productName}) has been investigated.`,
      `Verdict: ${isValid ? 'VALID DEFECT FOUND' : 'REJECTED / CLOSED'}`,
      `Tag Action: ${tagAction || 'No Tag Change'}`,
      outcome ? `Buyer Remediation: ${outcome}` : '',
      `Notes: ${notes || complaint.investigationNotes || 'Recorded against supplier governance log.'}`,
      isValid && complaint.scenario === 'Scenario A'
        ? `Notice: FPO/GI tags have been suspended on this listing under Flow F15 until corrective audit.`
        : ''
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    `[${fpoName} - COMPLAINT RESOLUTION UPDATE]`,
    `Dear ${complaint.buyerName || 'Customer'},`,
    `Your quality complaint ${complaint.id} for Order ${complaint.orderId} (${complaint.productName}) is ${isValid ? 'APPROVED' : 'CLOSED'}.`,
    isValid ? `Resolution Outcome: ${outcome}` : `Closure Reason: ${notes}`,
    `Investigation Notes: ${notes || 'Action recorded by FPO QA Team.'}`
  ].join('\n');
};

// F14 / F24 Payment Advice SMS to Supplier
// `payment` (optional) is a single payout; without it the advice covers what was paid so far.
export const buildPaymentAdviceMessage = ({ entry, supplier, payment = null, fpoName = 'Velaan Bay FPO' }) => {
  const paidNow = Number(payment?.amount ?? entry.debitAmount ?? entry.creditAmount ?? 0);
  const balance = Number(entry.balance ?? 0);
  return [
    `[${fpoName} - SUPPLIER PAYMENT ADVICE (F14/F24)]`,
    `Dear ${entry.supplierName || supplier?.name || 'Supplier'},`,
    `Rs.${paidNow.toLocaleString('en-IN')} has been paid to you${payment?.mode ? ` via ${payment.mode}` : ''}${payment?.paidOn ? ` on ${payment.paidOn}` : ''}.`,
    `Ref / UTR: ${payment?.reference || entry.paymentRef || 'Cash'}`,
    entry.orderId ? `Order: ${entry.orderId}` : null,
    `Details: ${entry.description || entry.productName || ''}`,
    `Total payable Rs.${Number(entry.creditAmount || 0).toLocaleString('en-IN')} • ${balance > 0 ? `Balance due Rs.${balance.toLocaleString('en-IN')}` : 'Fully settled'}.`,
    `Thank you for partnering with ${fpoName}.`
  ].filter(Boolean).join('\n');
};

// C12 Buyer Out-of-Stock Request -> Restock / ETA Notification to Buyer
export const buildRestockNotifyBuyerMessage = ({
  request,
  product,
  mode = 'restocked', // 'restocked' | 'eta'
  restockedQty = 0,
  etaDate = '',
  customNote = '',
  fpoName = 'Velaan Bay FPO'
}) => {
  const unit = request?.unit || product?.unit || 'KG';
  const prodName = request?.productName || product?.name || 'Farm Produce';
  const buyerName = request?.buyerBusinessName || request?.buyerName || 'Valued Buyer';

  if (mode === 'eta') {
    return [
      `[${fpoName} - STOCK REQUEST UPDATE (C12)]`,
      `Dear ${buyerName},`,
      `We received your "Notify Me" request (${request?.id}) for ${request?.requestedQuantity || ''} ${unit} of ${prodName}.`,
      etaDate ? `Expected Fresh Harvest / Warehouse Restock ETA: ${etaDate}` : 'Our procurement team is coordinating fresh farm harvest.',
      customNote ? `Agent Note: ${customNote}` : '',
      `We will alert you immediately once the batch passes Quality Control (F04).`,
      `Thank you - ${fpoName}`
    ].filter(Boolean).join('\n');
  }

  return [
    `[${fpoName} - BACK IN STOCK ALERT!]`,
    `Dear ${buyerName},`,
    `Good news! Your requested produce "${prodName}" is now BACK IN STOCK.`,
    `Fresh Available Quantity: ${restockedQty || product?.availableQuantity || request?.requestedQuantity} ${unit}`,
    request?.requestedQuantity ? `Your Requested Qty: ${request.requestedQuantity} ${unit}` : '',
    `Price: Rs.${product?.salesPrice || product?.price || request?.unitPrice || ''}/${unit}`,
    customNote ? `Agent Note: ${customNote}` : '',
    `Log into the Velaan Bay Buyer Portal now to place your order before stock locks out!`
  ].filter(Boolean).join('\n');
};

// Wholesale B2B Order Proforma / Confirmation / Credit Approval to Buyer
export const buildWholesaleOrderConfirmationMessage = ({ order, fpoName = 'Velaan Bay FPO' }) => {
  const itemsList = (order?.items || [])
    .map((i, idx) => `${idx + 1}. ${i.productName || i.name} - ${i.quantity} ${i.unit || 'KG'} @ Rs.${i.unitPrice || i.price}/${i.unit || 'KG'}`)
    .join('\n');

  return [
    `[${fpoName} - B2B WHOLESALE ORDER CONFIRMATION]`,
    `Dear ${order?.buyer?.name || 'Wholesale Partner'},`,
    `Order ID: ${order?.id}`,
    order?.poNumber ? `Your PO Ref: ${order.poNumber}` : '',
    order?.buyer?.gstNumber ? `Buyer GSTIN: ${order.buyer.gstNumber}` : '',
    `Items:\n${itemsList}`,
    order?.wholesaleDiscountAmount > 0 ? `Wholesale Trade Rebate Saved: Rs.${Number(order.wholesaleDiscountAmount).toLocaleString('en-IN')}` : '',
    order?.gstAmount > 0 ? `GST (${order.gstRate}%): Rs.${Number(order.gstAmount).toLocaleString('en-IN')}` : 'GST: Rs.0 (Exempt Agri Produce)',
    `Grand Total: Rs.${Number(order?.grandTotal || 0).toLocaleString('en-IN')}`,
    `Payment Terms: ${order?.paymentMode} (${order?.paymentStatus})`,
    order?.creditDueDate ? `Credit Due Date (Net 30): ${new Date(order.creditDueDate).toLocaleDateString('en-IN')}` : '',
    `Thank you for wholesale procurement with ${fpoName}.`
  ].filter(Boolean).join('\n');
};

// Wholesale Credit Net-30 Settlement Receipt to Buyer
export const buildWholesaleCreditSettlementMessage = ({ order, settledAmount, paymentRef, fpoName = 'Velaan Bay FPO' }) => {
  return [
    `[${fpoName} - WHOLESALE CREDIT SETTLEMENT RECEIPT]`,
    `Dear ${order?.buyer?.name || 'Wholesale Partner'},`,
    `We confirm receipt of Rs.${Number(settledAmount || order?.grandTotal || 0).toLocaleString('en-IN')} towards Order ${order?.id}.`,
    paymentRef ? `Bank / UTR Reference: ${paymentRef}` : '',
    order?.poNumber ? `PO Number: ${order.poNumber}` : '',
    `Your B2B Credit Limit has been restored accordingly. Thank you!`
  ].filter(Boolean).join('\n');
};

// Wholesale RFQ Approved / Formal Rate Quote to Buyer
export const buildWholesaleQuoteApprovedMessage = ({ rfq, fpoName = 'Velaan Bay FPO' }) => {
  const lines = (rfq?.items || [])
    .map((item, idx) => `${idx + 1}. ${item.productName} - ${item.quantity} ${item.unit} @ Rs.${item.quotedUnitPrice || item.unitPrice}/${item.unit}`)
    .join('\n');

  return [
    `[${fpoName} - WHOLESALE B2B RATE QUOTE APPROVED (${rfq?.id})]`,
    `Dear ${rfq?.buyerBusinessName || rfq?.buyerName || 'Wholesale Partner'},`,
    `Your wholesale bulk request (${rfq?.id}${rfq?.poNumber ? ` | PO: ${rfq.poNumber}` : ''}) has been APPROVED:`,
    lines,
    `Quoted Total (incl. delivery & GST): Rs.${Number(rfq?.quotedGrandTotal || rfq?.estimatedGrandTotal || 0).toLocaleString('en-IN')}`,
    rfq?.validUntil ? `Quote Valid Until: ${rfq.validUntil}` : '',
    rfq?.agentRemarks ? `Agent Remarks: ${rfq.agentRemarks}` : '',
    `Open Buyer Portal -> Wholesale B2B Desk to accept this quote & confirm delivery!`
  ].filter(Boolean).join('\n');
};

// FPO Call / SMS / WhatsApp Seller to Send Courier for Buyer Order
export const buildSellerCourierDispatchMessage = ({ order, supplier, fpoName = 'Velaan Bay FPO' }) => {
  const itemsList = (order?.items || [])
    .map((i, idx) => `${idx + 1}. ${i.productName || i.name} - ${i.quantity} ${i.unit || 'KG'}`)
    .join('\n');

  return [
    `[${fpoName} - COURIER DISPATCH REQUEST]`,
    `Dear ${supplier?.name || order?.items?.[0]?.sellerName || 'Seller'},`,
    `Order ${order?.id} is CONFIRMED (${order?.deliveryMode || 'Courier Delivery'}).`,
    `Please pack and send the following locked stock via courier today:`,
    itemsList,
    `Recipient Buyer: ${order?.buyer?.name || order?.buyerName || 'Customer'} (${order?.buyer?.phone || order?.buyerPhone || ''})`,
    `Delivery Address: ${order?.deliveryAddress?.addressLine1 || order?.buyer?.address || ''}, ${order?.deliveryAddress?.city || order?.buyer?.district || ''} - ${order?.deliveryAddress?.pincode || order?.buyer?.pincode || ''}`,
    `Please share the courier tracking number / LR slip after dispatch. Thank you - ${fpoName}`
  ].filter(Boolean).join('\n');
};

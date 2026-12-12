/**
 * Demo SMS / WhatsApp send records for the communication register.
 * Timestamps are generated relative to "now" so the log always looks recent.
 */

const FPO = 'Velaan Bay FPO';

const SUPPLIERS = {
  shanmugam: { name: 'C. Shanmugasundaram', phone: '+91 94432 77101' },
  thangavel: { name: 'V. Thangavel', phone: '+91 94432 77102' },
  chellammal: { name: 'P. Chellammal', phone: '+91 94432 77103' },
  arumugam: { name: 'S. Arumugam', phone: '+91 94432 77104' }
};

const BUYERS = {
  saravanan: { name: 'K. Saravanan (Aarogya Natural Stores)', phone: '+91 98432 55410' },
  soundar: { name: 'M. Soundararajan (Coimbatore Organic Co-operative)', phone: '+91 98940 33819' },
  meenakshi: { name: 'S. Meenakshi Sundaram (Annapoorna Heritage Sweets)', phone: '+91 98421 99120' },
  bala: { name: 'R. Balasubramanian (Sri Krishna Sweets & Bakery)', phone: '+91 94431 88200' },
  priya: { name: 'Dr. Priya Sundaram (Natural Roots Collective)', phone: '+91 97890 22345' }
};

const AGENTS = ['M. Revathi', 'R. Karthikeyan', 'T. Annamalai', 'P. Muthusamy', 'Dr. S. Vetrivel'];

// [daysAgo, hour, minute, channel, role, party, flowTag, entityId, route, status, source, agentIdx, message]
const ROWS = [
  [0, 10, 42, 'WhatsApp Web', 'Buyer', BUYERS.saravanan, 'F12 DC Dispatch', 'DC-2026-0118', '/agent/delivery', 'Sent', 'Manual (WhatsApp Web)', 1,
    `[${FPO} - DIGITAL DELIVERY CHALLAN (F12)]\nDear K. Saravanan,\nYour Delivery Challan DC-2026-0118 for Order ORD-1042 is ready!\nDelivery Mode: FPO Delivery\nVehicle: TN-38-BZ-4102\nDriver: S. Murugan (+91 96299 55667)\nProduce Items:\n1. Cold Pressed Groundnut Oil - 40 LTR\n2. Country Jaggery - 25 KG\nThank you for sourcing directly from farmers via ${FPO}!`],
  [0, 9, 15, 'SMS', 'Supplier', SUPPLIERS.thangavel, 'F12 DC Dispatch', 'DC-2026-0118', '/agent/delivery', 'Delivered', 'Manual (SMS App)', 1,
    `[${FPO} - DELIVERY CHALLAN SHARE (F12)]\nDear V. Thangavel,\nOrder ORD-1042 is CONFIRMED. Delivery Challan: DC-2026-0118\nDelivery Mode: FPO Delivery\nPlease keep 40 LTR Groundnut Oil packed for FPO vehicle pickup by 11 AM.`],
  [1, 17, 5, 'SMS', 'Supplier', SUPPLIERS.shanmugam, 'F14/F24 Payment Advice', 'LED-SUP-0087', '/agent/accounts', 'Delivered', 'Manual (SMS App)', 2,
    `[${FPO} - SUPPLIER PAYMENT ADVICE (F14/F24)]\nDear C. Shanmugasundaram,\nRs.18,500 has been paid to you via NEFT on 2026-12-10.\nRef / UTR: SBIN226344812290\nOrder: ORD-1037\nDetails: Red Chilli (Gundu) - 250 KG\nTotal payable Rs.18,500 • Fully settled.\nThank you for partnering with ${FPO}.`],
  [1, 14, 30, 'WhatsApp Web', 'Buyer', BUYERS.soundar, 'Wholesale Quote Approved', 'RFQ-2026-014', '/agent/orders', 'Sent', 'Manual (WhatsApp Web)', 1,
    `[${FPO} - WHOLESALE B2B RATE QUOTE APPROVED (RFQ-2026-014)]\nDear Coimbatore Organic Co-operative,\nYour wholesale bulk request (RFQ-2026-014 | PO: CBE-PO-7781) has been APPROVED:\n1. Turmeric Finger (Erode) - 500 KG @ Rs.142/KG\n2. Small Onion - 800 KG @ Rs.48/KG\nQuoted Total (incl. delivery & GST): Rs.1,13,400\nQuote Valid Until: 2026-12-20\nOpen Buyer Portal -> Wholesale B2B Desk to accept this quote & confirm delivery!`],
  [1, 11, 12, 'SMS', 'Supplier', SUPPLIERS.arumugam, 'F03 Step 5 (SMS Confirm)', 'OFF-2026-0231', '/agent/offers', 'Delivered', 'System', 0,
    `[${FPO} - Price Agreed (F03)]\nDear S. Arumugam,\nYour supply offer OFF-2026-0231 for Banana (Nendran) (1200 KG) under Scenario A is APPROVED.\nAgreed Rate: ₹34/KG\nNext Step (F04): QC officer will be assigned for supplier-site quality inspection.\nThank you - ${FPO}`],
  [2, 16, 48, 'SMS', 'Buyer', BUYERS.bala, 'Back In Stock Alert (C12)', 'SR-2026-0045', '/agent/inventory', 'Failed', 'Manual (SMS App)', 1,
    `[${FPO} - BACK IN STOCK ALERT!]\nDear Sri Krishna Sweets & Bakery (Tiruppur),\nGood news! Your requested produce "Country Jaggery" is now BACK IN STOCK.\nFresh Available Quantity: 300 KG\nYour Requested Qty: 120 KG\nPrice: Rs.78/KG\nLog into the Velaan Bay Buyer Portal now to place your order before stock locks out!`],
  [2, 16, 52, 'WhatsApp Web', 'Buyer', BUYERS.bala, 'Back In Stock Alert (C12)', 'SR-2026-0045', '/agent/inventory', 'Delivered', 'Resend of failed SMS', 1,
    `[${FPO} - BACK IN STOCK ALERT!]\nDear Sri Krishna Sweets & Bakery (Tiruppur),\nGood news! Your requested produce "Country Jaggery" is now BACK IN STOCK.\nFresh Available Quantity: 300 KG\nYour Requested Qty: 120 KG\nPrice: Rs.78/KG\nLog into the Velaan Bay Buyer Portal now to place your order before stock locks out!`],
  [3, 12, 20, 'SMS', 'Supplier', SUPPLIERS.chellammal, 'F04 QC Outcome', 'QC-2026-0098', '/agent/offers', 'Delivered', 'System', 4,
    `[${FPO} - QC PARTIAL ACCEPTANCE (F04)]\nDear P. Chellammal,\nOffer OFF-2026-0226 (Groundnut Kernel) completed Quality Inspection (QC-2026-0098).\nAccepted Qty: 420 KG (Listed for Sale)\nRejected Qty: 30 KG (Remains at Supplier Site - Not Listed)\nRejection Reason: Surface moisture above 9%.\nInspected By: Dr. S. Vetrivel\nNext Step (F05): Confirm stock lock for 420 KG.`],
  [3, 10, 5, 'WhatsApp Web', 'Supplier', SUPPLIERS.chellammal, 'F05 Stock Lock Request', 'INV-2026-0311', '/agent/inventory', 'Sent', 'Manual (WhatsApp Web)', 3,
    `[${FPO} - STOCK LOCK CONFIRMATION (F05)]\nDear P. Chellammal,\nPlease confirm if you are holding & locking the full accepted stock for Velaan Bay Buyer Portal orders:\nProduce: Groundnut Kernel\nBatch ID: INV-2026-0311\nExpected Available Qty: 420 KG\nAgreed Price: Rs.96/KG\nReply "LOCK 420" if full qty is locked for FPO, or reply with your revised stock qty if sold locally.`],
  [4, 18, 40, 'SMS + WhatsApp Gateway', 'Buyer', BUYERS.meenakshi, 'B2B Order Confirmation', 'ORD-1039', '/agent/orders', 'Delivered', 'Auto-Dispatch Gateway', 0,
    `[${FPO} - B2B WHOLESALE ORDER CONFIRMATION]\nDear S. Meenakshi Sundaram,\nOrder ID: ORD-1039\nYour PO Ref: AHS/PO/2026/412\nItems:\n1. Cold Pressed Sesame Oil - 60 LTR @ Rs.410/LTR\n2. Country Jaggery - 100 KG @ Rs.78/KG\nGST: Rs.0 (Exempt Agri Produce)\nGrand Total: Rs.32,400\nPayment Terms: Credit Net-30 (Pending)\nThank you for wholesale procurement with ${FPO}.`],
  [5, 15, 25, 'WhatsApp Web', 'Supplier', SUPPLIERS.thangavel, 'Courier Dispatch Request', 'ORD-1036', '/agent/orders', 'Delivered', 'Manual (WhatsApp Web)', 1,
    `[${FPO} - COURIER DISPATCH REQUEST]\nDear V. Thangavel,\nOrder ORD-1036 is CONFIRMED (Courier Delivery).\nPlease pack and send the following locked stock via courier today:\n1. Coconut (Husked) - 200 NOS\nRecipient Buyer: Dr. Priya Sundaram (+91 97890 22345)\nDelivery Address: 14, Race Course Road, Coimbatore - 641018\nPlease share the courier tracking number / LR slip after dispatch. Thank you - ${FPO}`],
  [5, 11, 0, 'SMS', 'Buyer', BUYERS.priya, 'Order Update', 'ORD-1036', '/agent/orders', 'Sent', 'System', 1,
    `[${FPO}] Dear Dr. Priya Sundaram, your order ORD-1036 (Coconut - 200 NOS) is confirmed and will be dispatched by courier today. Tracking details will follow.`],
  [6, 13, 35, 'SMS', 'Supplier', SUPPLIERS.shanmugam, 'F15 Complaint Notice', 'CMP-2026-0012', '/agent/complaints', 'Delivered', 'Manual (SMS App)', 4,
    `[${FPO} - QUALITY COMPLAINT GOVERNANCE (F15)]\nDear C. Shanmugasundaram,\nQuality Complaint CMP-2026-0012 (Order ORD-1029 - Red Chilli (Gundu)) has been investigated.\nVerdict: VALID DEFECT FOUND\nTag Action: Warning Issued\nBuyer Remediation: 15% Partial Refund\nNotes: Moisture content above agreed spec in 2 of 10 bags.`],
  [6, 13, 40, 'WhatsApp Web', 'Buyer', BUYERS.soundar, 'F25 Complaint Resolution', 'CMP-2026-0012', '/agent/complaints', 'Sent', 'Manual (WhatsApp Web)', 4,
    `[${FPO} - COMPLAINT RESOLUTION UPDATE]\nDear M. Soundararajan,\nYour quality complaint CMP-2026-0012 for Order ORD-1029 (Red Chilli (Gundu)) is APPROVED.\nResolution Outcome: 15% Partial Refund\nInvestigation Notes: Moisture content above agreed spec in 2 of 10 bags.`],
  [8, 10, 18, 'SMS', 'Supplier', SUPPLIERS.arumugam, 'F03 Offer Closed', 'OFF-2026-0219', '/agent/offers', 'Failed', 'System', 0,
    `[${FPO} - Offer Closed (F03)]\nDear S. Arumugam,\nYour supply offer OFF-2026-0219 (Cardamom - 50 KG) could not proceed as price was not agreed.\nReason: Price above current APMC benchmark.\nPlease contact FPO procurement desk for fresh offers.`],
  [9, 17, 55, 'WhatsApp Web', 'Buyer', BUYERS.meenakshi, 'Wholesale Credit Settlement', 'ORD-1021', '/agent/orders', 'Delivered', 'Manual (WhatsApp Web)', 2,
    `[${FPO} - WHOLESALE CREDIT SETTLEMENT RECEIPT]\nDear S. Meenakshi Sundaram,\nWe confirm receipt of Rs.27,800 towards Order ORD-1021.\nBank / UTR Reference: HDFC26112934871\nPO Number: AHS/PO/2026/377\nYour B2B Credit Limit has been restored accordingly. Thank you!`],
  [10, 12, 10, 'SMS', 'Supplier', SUPPLIERS.thangavel, 'F14/F24 Payment Advice', 'LED-SUP-0079', '/agent/accounts', 'Delivered', 'Manual (SMS App)', 2,
    `[${FPO} - SUPPLIER PAYMENT ADVICE (F14/F24)]\nDear V. Thangavel,\nRs.12,000 has been paid to you via UPI on 2026-12-01.\nRef / UTR: 433812774501\nOrder: ORD-1024\nDetails: Coconut (Husked) - 600 NOS\nTotal payable Rs.16,800 • Balance due Rs.4,800.\nThank you for partnering with ${FPO}.`],
  [11, 9, 45, 'WhatsApp Web', 'Supplier', SUPPLIERS.shanmugam, 'F04 QC Outcome', 'QC-2026-0091', '/agent/offers', 'Delivered', 'System', 4,
    `[${FPO} - QC PASSED (F04)]\nDear C. Shanmugasundaram,\nGood news! Offer OFF-2026-0214 (Red Chilli (Gundu)) PASSED 100% QC (QC-2026-0091).\nAccepted Qty: 250 KG • Grade: Grade A\nInspected By: Dr. S. Vetrivel\nProceeding to Inventory Lock (F05) & Buyer Portal Publishing.`],
  [12, 16, 30, 'SMS', 'Buyer', BUYERS.saravanan, 'Stock Request ETA (C12)', 'SR-2026-0039', '/agent/inventory', 'Delivered', 'Manual (SMS App)', 1,
    `[${FPO} - STOCK REQUEST UPDATE (C12)]\nDear Aarogya Natural Stores,\nWe received your "Notify Me" request (SR-2026-0039) for 50 KG of Turmeric Finger (Erode).\nExpected Fresh Harvest / Warehouse Restock ETA: 2026-12-08\nWe will alert you immediately once the batch passes Quality Control (F04).\nThank you - ${FPO}`],
  [13, 11, 25, 'WhatsApp Web', 'Buyer', BUYERS.priya, 'Payment Reminder', 'INV-2026-0204', '/agent/invoices', 'Sent', 'Manual (WhatsApp Web)', 2,
    `[${FPO}] Dear Dr. Priya Sundaram, a gentle reminder that Tax Invoice INV-2026-0204 for Rs.9,450 (Order ORD-1018) is due. Please pay via UPI to velaanbayfpo@sbi and share the UTR. Thank you!`]
];

const at = (daysAgo, hour, minute) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

export const buildDemoCommLog = () =>
  ROWS.map(([daysAgo, h, m, channel, role, party, flowTag, entityId, route, status, source, agentIdx, message], i) => {
    const sentAt = at(daysAgo, h, m);
    const by = AGENTS[agentIdx] || AGENTS[0];
    const statusHistory = [{ status: 'Sent', time: sentAt, by }];
    if (status !== 'Sent') {
      const later = new Date(new Date(sentAt).getTime() + 3 * 60 * 1000).toISOString();
      statusHistory.push({
        status,
        time: later,
        by,
        note: status === 'Failed' ? 'Number not reachable / message not delivered' : 'Recipient confirmed receipt'
      });
    }
    return {
      id: `MSG-DEMO-${String(i + 1).padStart(3, '0')}`,
      timestamp: sentAt,
      channel,
      recipientRole: role,
      recipientName: party.name,
      recipientPhone: party.phone,
      message,
      flowTag,
      entityId,
      route,
      status,
      source,
      sentBy: by,
      isDemo: true,
      statusHistory
    };
  });

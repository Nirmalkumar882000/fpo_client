import {
  PRODUCT_CATEGORY_DETAILS,
  buildSeedCatalogueProducts,
  buildSeedOffers,
  buildSeedInventory
} from './productCatalogue';

// Unified Initial Seed Data for Velaan Bay FPO Platform
// Single Source of Truth shared between Agent Portal (/agent) and Buyer Portal (/buyer)

export const initialFpoProfile = {
  name: "Velaan Bay Farmers Producer Company Limited",
  shortTitle: "Velaan Bay FPO",
  logo: "🌾",
  registrationNumber: "U01100TN2024PTC158942",
  gstNumber: "33AABCV1234F1Z8",
  incorporationDate: "2024-01-15",
  contactNumber: "+91 94431 82740",
  email: "admin@velaanbay.com",
  address: "SF No. 248/2, Pollachi Main Road, Udumalpet, Tiruppur, Tamil Nadu - 642126",
  village: "Kurunjeri",
  district: "Tiruppur",
  state: "Tamil Nadu",
  pincode: "642126",
  description: "Specialized Farmer Producer Organisation championing GI-tagged traditional agricultural produce, Palmyra palm derivatives, organic native pulses, and cold-pressed oils.",
  bankDetails: {
    accountName: "Velaan Bay Farmers Producer Co Ltd",
    accountNumber: "50200088921473",
    bankName: "HDFC Bank",
    branch: "Udumalpet Branch",
    ifsc: "HDFC0001842"
  },
  upiId: "velaanbay.fpo@okhdfcbank",
  agentQrCode: "https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=velaanbay.fpo@okhdfcbank&pn=Velaan%20Bay%20FPO&cu=INR",
  giAuthorizations: [
    { tag: "Udangudi Panangkarupatti", regNo: "GI-AUTH-TN-2023-089", status: "Active" },
    { tag: "Madurai Malli", regNo: "GI-AUTH-TN-2022-045", status: "Active" },
    { tag: "Pollachi Tender Coconut", regNo: "GI-AUTH-TN-2021-012", status: "Active" }
  ]
};

export const initialClients = [
  {
    id: "CLI-001",
    name: "K. Saravanan",
    businessName: "Aarogya Natural Stores",
    category: "Wholesale Organic Retailer",
    email: "saravanan@aarogyanaturals.in",
    phone: "+91 98432 55410",
    gstNumber: "33AABCS8891P1ZV",
    billingAddress: "No. 42, Cross Cut Road, Gandhipuram, Coimbatore, Tamil Nadu - 641012",
    city: "Coimbatore",
    district: "Coimbatore",
    pincode: "641012",
    creditLimit: 200000,
    outstandingBalance: 19000,
    ordersCount: 8,
    lifetimeSpend: 142500,
    status: "Active",
    type: "Wholesale Institutional",
    preferredPaymentMode: "Razorpay Gateway (NetBanking)"
  },
  {
    id: "CLI-002",
    name: "M. Soundararajan",
    businessName: "Coimbatore Organic Co-operative",
    category: "Agricultural Co-operative Society",
    email: "orders@cbecooperative.org",
    phone: "+91 98940 33819",
    gstNumber: "33AAATC4412M1Z0",
    billingAddress: "Co-op Towers, R.S. Puram, Coimbatore, Tamil Nadu - 641002",
    city: "Coimbatore",
    district: "Coimbatore",
    pincode: "641002",
    creditLimit: 500000,
    outstandingBalance: 2750,
    ordersCount: 14,
    lifetimeSpend: 289000,
    status: "Active",
    type: "Cooperative Society",
    preferredPaymentMode: "FPO Agent UPI QR Code"
  },
  {
    id: "CLI-003",
    name: "S. Meenakshi Sundaram",
    businessName: "Annapoorna Heritage Sweets & Foods",
    category: "Food Processing & Confectionery",
    email: "procurement@annapoornaheritage.com",
    phone: "+91 98421 99120",
    gstNumber: "33AABCA9918K1ZX",
    billingAddress: "88, West Masi Street, Madurai, Tamil Nadu - 625001",
    city: "Madurai",
    district: "Madurai",
    pincode: "625001",
    creditLimit: 350000,
    outstandingBalance: 0,
    ordersCount: 5,
    lifetimeSpend: 98000,
    status: "Active",
    type: "Food Processor / Bulk Buyer",
    preferredPaymentMode: "NEFT / RTGS Bank Transfer"
  },
  {
    id: "CLI-004",
    name: "R. Balasubramanian",
    businessName: "Sri Krishna Sweets & Bakery (Tiruppur)",
    category: "Commercial Sweet Manufacturer",
    email: "orders@srikrishnasweets.in",
    phone: "+91 94431 88200",
    gstNumber: "33AABCS4451M1ZW",
    billingAddress: "14, Kumaran Road, Tiruppur, Tamil Nadu - 641601",
    city: "Tiruppur",
    district: "Tiruppur",
    pincode: "641601",
    creditLimit: 150000,
    outstandingBalance: 0,
    ordersCount: 3,
    lifetimeSpend: 47500,
    status: "Active",
    type: "Wholesale Bulk Buyer",
    preferredPaymentMode: "Cash on Delivery"
  },
  {
    id: "CLI-005",
    name: "Dr. Priya Sundaram",
    businessName: "Natural Roots Community Collective",
    category: "Community Consumer Group",
    email: "priya.roots@gmail.com",
    phone: "+91 97890 22345",
    gstNumber: "Unregistered (B2C Group)",
    billingAddress: "Plot 18, 4th Seaward Road, Valmiki Nagar, Thiruvanmiyur, Chennai - 600041",
    city: "Chennai",
    district: "Chennai",
    pincode: "600041",
    creditLimit: 50000,
    outstandingBalance: 0,
    ordersCount: 6,
    lifetimeSpend: 31200,
    status: "Active",
    type: "Direct Consumer Group",
    preferredPaymentMode: "FPO Agent UPI QR Code"
  }
];

export const demoStaffUsers = [
  { id: "USR-01", name: "K. Senthamizhan", role: "Super Admin", email: "admin@velaanbay.com", phone: "+91 98421 11001", department: "Executive" },
  { id: "USR-02", name: "M. Revathi", role: "FPO Admin", email: "fpo@velaanbay.com", phone: "+91 98421 11002", department: "Operations" },
  { id: "USR-03", name: "R. Karthikeyan", role: "Sales Staff", email: "sales@velaanbay.com", phone: "+91 98421 11003", department: "Sales" },
  { id: "USR-04", name: "Dr. S. Vetrivel", role: "QC Staff", email: "qc@velaanbay.com", phone: "+91 98421 11004", department: "Quality Assurance" },
  { id: "USR-05", name: "T. Annamalai", role: "Accounts Staff", email: "accounts@velaanbay.com", phone: "+91 98421 11005", department: "Finance" },
  { id: "USR-06", name: "P. Muthusamy", role: "Field Staff", email: "field@velaanbay.com", phone: "+91 98421 11006", department: "Field Logistics" }
];

export const demoBuyerUser = {
  id: 'BUYER-001',
  name: 'K. Saravanan (Aarogya Natural Stores)',
  email: 'buyer@example.com',
  phone: '+91 98432 55410',
  type: 'Wholesale Buyer / Institutional',
  gstNumber: '33AABCS8891P1ZV',
  addresses: [
    {
      id: 'ADDR-1',
      title: 'Retail Flagship Outlet',
      recipient: 'K. Saravanan',
      phone: '+91 98432 55410',
      addressLine1: 'No. 42, Cross Cut Road, Gandhipuram',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      pincode: '641012',
      isDefault: true
    },
    {
      id: 'ADDR-2',
      title: 'Central Warehouse Chennai',
      recipient: 'M. Anand (Store Manager)',
      phone: '+91 97890 12345',
      addressLine1: 'Plot 18, SIDCO Industrial Estate, Guindy',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pincode: '600032',
      isDefault: false
    }
  ]
};

export const initialSuppliers = [
  {
    id: "SUP-001",
    name: "C. Shanmugasundaram",
    farmName: "Kurunji Palmyra Groves",
    mobile: "+91 94432 77101",
    email: "shanmugam@farmfresh.in",
    village: "Alangulam",
    district: "Tenkasi",
    farmLocation: "Survey No. 44/2A, Alangulam, Tenkasi",
    bankDetails: { accountName: "C Shanmugasundaram", accountNumber: "30891244567", bankName: "SBI", branch: "Alangulam", ifsc: "SBIN0001244" },
    upiId: "shanmugam.farm@sbi",
    supplierType: "Individual Farmer",
    agreedPaymentCycle: "Net 7 Days",
    paymentCycleDays: 7,
    associatedProducts: ["Udangudi Karupatti", "Panangarkandu", "Fresh Nungu"],
    giEligibility: true,
    giCertificateNumber: "GI-SUP-TN-2023-412",
    status: "Active"
  },
  {
    id: "SUP-002",
    name: "V. Thangavel",
    farmName: "Annam Coconut Farms",
    mobile: "+91 94432 77102",
    email: "thangavel@annamayil.in",
    village: "Negamam",
    district: "Coimbatore",
    farmLocation: "SF 112/1B, Negamam, Pollachi Taluk",
    bankDetails: { accountName: "V Thangavel", accountNumber: "14820100004921", bankName: "IOB", branch: "Negamam", ifsc: "IOBA0001482" },
    upiId: "thangavel.pollachi@iob",
    supplierType: "Farmer Group Leader",
    agreedPaymentCycle: "Net 15 Days",
    paymentCycleDays: 15,
    associatedProducts: ["Pollachi Tender Coconut", "Desiccated Copra"],
    giEligibility: true,
    giCertificateNumber: "GI-SUP-TN-2021-088",
    status: "Active"
  },
  {
    id: "SUP-003",
    name: "P. Chellammal",
    farmName: "Vellore Organic Heritage",
    mobile: "+91 94432 77103",
    email: "chellammal.spices@gmail.com",
    village: "Anaicut",
    district: "Vellore",
    farmLocation: "SF 89/3, Anaicut, Vellore",
    bankDetails: { accountName: "P Chellammal", accountNumber: "601928374612", bankName: "Canara Bank", branch: "Anaicut", ifsc: "CNRB0002194" },
    upiId: "chellammal.organic@upi",
    supplierType: "Self Help Group (SHG)",
    agreedPaymentCycle: "Immediate on Receipt",
    paymentCycleDays: 0,
    associatedProducts: ["Organic Finger Turmeric", "Raw Country Coriander"],
    giEligibility: false,
    giCertificateNumber: null,
    status: "Active"
  },
  {
    id: "SUP-004",
    name: "S. Arumugam",
    farmName: "Theni Banana Collective",
    mobile: "+91 94432 77104",
    email: "arumugam.theni@yahoo.com",
    village: "Chinnamanur",
    district: "Theni",
    farmLocation: "SF 204/1A, Chinnamanur, Theni",
    bankDetails: { accountName: "S Arumugam", accountNumber: "91201004491028", bankName: "Axis Bank", branch: "Chinnamanur", ifsc: "UTIB0000841" },
    upiId: "arumugam.theni@axisbank",
    supplierType: "Individual Farmer",
    agreedPaymentCycle: "Net 7 Days",
    paymentCycleDays: 7,
    associatedProducts: ["Grand Naine Bananas", "Red Banana (Sevvazhai)"],
    giEligibility: false,
    giCertificateNumber: null,
    status: "Active"
  }
];

// Categories, products, offers & inventory all come from the Product Catalogue master
// so every page shows the same products with the same Selling Price / MRP.
export const initialCategories = PRODUCT_CATEGORY_DETAILS;

export const initialProducts = buildSeedCatalogueProducts();

export const initialOffers = buildSeedOffers();

export const initialInventory = buildSeedInventory();

export const initialQcRecords = [];

const seedOrderItem = (productId, quantity) => {
  const prod = initialProducts.find(p => p.id === productId);
  const subtotal = prod.salesPrice * quantity;
  return {
    productId: prod.id,
    productName: prod.name,
    name: prod.name,
    supplierName: prod.sellerName,
    sellerName: prod.sellerName,
    quantity,
    unit: prod.unit,
    unitPrice: prod.salesPrice,
    price: prod.salesPrice,
    subtotal,
    total: subtotal
  };
};

const ORDER_A_ITEM = seedOrderItem('CAT-001', 50);
const ORDER_B_ITEM = seedOrderItem('CAT-005', 50);

export const initialOrders = [
  {
    id: "VB-ORD-9021",
    scenario: "A",
    buyerName: "K. Saravanan (Aarogya Natural Stores)",
    buyerPhone: "+91 98432 55410",
    buyerEmail: "buyer@example.com",
    deliveryAddress: {
      addressLine1: "No. 42, Cross Cut Road, Gandhipuram",
      city: "Coimbatore",
      state: "Tamil Nadu",
      pincode: "641012"
    },
    items: [ORDER_A_ITEM],
    itemsSubtotal: ORDER_A_ITEM.subtotal,
    subtotal: ORDER_A_ITEM.subtotal,
    deliveryFee: 0,
    deliveryCharges: 0,
    total: ORDER_A_ITEM.subtotal,
    totalAmount: ORDER_A_ITEM.subtotal,
    grandTotal: ORDER_A_ITEM.subtotal,
    deliveryMode: "Buyer Pickup from Supplier Site",
    pickupLocation: "Survey No. 44/2A, Alangulam, Tenkasi",
    paymentMode: "Razorpay Gateway (NetBanking)",
    paymentReference: "pay_Rzp992481024",
    paymentStatus: "Paid",
    status: "Confirmed",
    orderStatus: "Confirmed",
    createdAt: "2026-12-05T10:30:00.000Z",
    date: "2026-12-05T10:30:00.000Z",
    stockLocked: true,
    dcGenerated: false,
    invoiceGenerated: false
  },
  {
    id: "VB-ORD-9022",
    scenario: "B",
    buyerName: "Coimbatore Organic Co-operative",
    buyerPhone: "+91 98940 33819",
    buyerEmail: "orders@cbecooperative.org",
    deliveryAddress: {
      addressLine1: "Co-op Towers, R.S. Puram",
      city: "Coimbatore",
      state: "Tamil Nadu",
      pincode: "641002"
    },
    items: [ORDER_B_ITEM],
    itemsSubtotal: ORDER_B_ITEM.subtotal,
    subtotal: ORDER_B_ITEM.subtotal,
    deliveryFee: 250,
    deliveryCharges: 250,
    total: ORDER_B_ITEM.subtotal + 250,
    totalAmount: ORDER_B_ITEM.subtotal + 250,
    grandTotal: ORDER_B_ITEM.subtotal + 250,
    deliveryMode: "FPO Standard Delivery",
    paymentMode: "FPO Agent UPI QR Code",
    paymentReference: "UPI-REF-20261204-9921",
    paymentStatus: "Verified",
    status: "Delivered",
    orderStatus: "Delivered",
    createdAt: "2026-12-04T14:15:00.000Z",
    date: "2026-12-04T14:15:00.000Z",
    stockLocked: true,
    dcGenerated: true,
    deliveryChallanId: "DC-VB-2026-0042",
    invoiceGenerated: true,
    invoiceId: "INV-VB-2026-0038"
  }
];

export const initialDecisions = {
  C01_transportCostTracking: { value: "Separate", label: "Track transport charges as independent line item" },
  C02_qcEnforcementScenarioA: { value: "Mandatory", label: "QC inspection mandatory before listing produce" },
  C03_minimumMarginThreshold: { value: 5, label: "Minimum required gross margin threshold (%)" },
  C04_unsoldProduceOwnershipA: { value: "Supplier", label: "Unsold produce remains under supplier ownership" },
  C05_paymentProofScenarioB: { value: "MandatoryUTRAndPhoto", label: "Mandatory UTR number and receipt screenshot" },
  C06_mixedOrderSplitting: { value: "AutoSplit", label: "Auto split orders into Scenario A & B sub-orders" },
  C07_manualOrderStockValidation: { value: "ImmediateLock", label: "Lock stock immediately upon manual phone entry" },
  C08_scenarioBRejectedGoodsAction: { value: "ReturnToSupplierDock", label: "Immediate gate-dock return to supplier" },
  C09_complaintTimeLimitHours: { value: 48, label: "Buyer complaint filing window (hours from delivery)" },
  C10_auditLogRetentionYears: { value: 3, label: "Inspection logs and image archive retention (years)" },
  C11_giEligibilityVerification: { value: "GovtPortalMatch", label: "Require verifiable GI certificate number" },
  C12_zeroStockScenarioBVisibility: { value: "ShowOutOfStockDisabled", label: "Show Out of Stock badge & disable purchase" },
  C13_directDeliverySupplierScenarioA: { value: "AllowedWithPhotoPOD", label: "Allowed with recipient signature/photo proof" },
  C14_stockReductionTrigger: { value: "AtDeliveryChallan", label: "Permanently reduce physical stock at DC generation" },
  C15_commissionAllocationFpo: { value: 100, label: "100% of realized commission retained by FPO reserves" }
};

// Initial Mock & Seed Data for Velaan Bay FPO Agent Portal
import { PRODUCT_CATEGORIES } from '../../shared/data/productCatalogue';

export const initialFpoProfile = {
  id: "fpo_velaan_01",
  name: "Velaan Bay Farmers Producer Organisation",
  registrationNumber: "FPO-TN-2024-88421",
  gstNumber: "33AABCV1234F1Z8",
  contactNumber: "+91 94421 88990",
  email: "contact@velaanbay.com",
  address: "Plot 12, Agri Business Hub, Pollachi Road, Udumalpet, Tiruppur, Tamil Nadu - 642126",
  logo: "🌾",
  description: "A premier federation of 1,200+ smallholder and marginal farmers specializing in palmyra, coconut, spices, and heritage millets across Western and Southern Tamil Nadu.",
  notificationSettings: {
    inApp: true,
    sms: true,
    email: true,
    orderAlerts: true,
    paymentAlerts: true
  },
  bankDetails: {
    bankName: "Canara Bank",
    accountNumber: "120023459812",
    ifsc: "CNRB0001200",
    branch: "Udumalpet Main Branch",
    accountHolder: "Velaan Bay Farmers Producer Org"
  },
  upiId: "velaanbay@upi",
  agentQrCode: "https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=velaanbay@upi&pn=Velaan%20Bay%20FPO&cu=INR",
  productCategories: PRODUCT_CATEGORIES,
  giTagConfigurations: [
    { id: "gi_01", name: "Udangudi Panangkarupatti (Palmyra Jaggery)", regNo: "GI-438", state: "Tamil Nadu", products: ["Palmyra Palm Jaggery", "Palm Candy"] },
    { id: "gi_02", name: "Erode Manjal (Turmeric)", regNo: "GI-284", state: "Tamil Nadu", products: ["Erode Turmeric"] },
    { id: "gi_03", name: "Kodaikanal Malai Poondu (Hill Garlic)", regNo: "GI-616", state: "Tamil Nadu", products: ["Fresh Hill Garlic"] },
    { id: "gi_04", name: "Madurai Malli", regNo: "GI-197", state: "Tamil Nadu", products: ["Madurai Malli Extract"] }
  ]
};

export const initialUsers = [
  {
    id: "usr_admin",
    name: "Dr. K. Senthilvelan",
    email: "admin@velaanbay.com",
    password: "Admin@123",
    role: "FPO Admin",
    phone: "+91 94421 88990",
    status: "Active"
  },
  {
    id: "usr_superadmin",
    name: "Velaan Bay Executive Board",
    email: "superadmin@velaanbay.com",
    password: "Admin@123",
    role: "Super Admin",
    phone: "+91 94421 88999",
    status: "Active"
  },
  {
    id: "usr_sales",
    name: "R. Kavitha (Sales Lead)",
    email: "sales@velaanbay.com",
    password: "Sales@123",
    role: "Sales Staff",
    phone: "+91 98422 77112",
    status: "Active"
  },
  {
    id: "usr_qc",
    name: "M. Thangavel (QC Officer)",
    email: "qc@velaanbay.com",
    password: "Qc@123",
    role: "QC Staff",
    phone: "+91 97511 44223",
    status: "Active"
  },
  {
    id: "usr_accounts",
    name: "P. Meenakshi (Accountant)",
    email: "accounts@velaanbay.com",
    password: "Accounts@123",
    role: "Accounts Staff",
    phone: "+91 94882 33114",
    status: "Active"
  },
  {
    id: "usr_field",
    name: "S. Murugan (Field Coordinator)",
    email: "field@velaanbay.com",
    password: "Field@123",
    role: "Field Staff",
    phone: "+91 96299 55667",
    status: "Active"
  }
];

// Products, offers, inventory and orders are seeded from the shared Product Catalogue
// master (src/shared/data/productCatalogue.js) — no separate agent-only dummy data.

export const initialOpenDecisionsSettings = {
  c01_setupRoles: {
    description: "C01: FPO Setup & Role Permissions",
    captureFarmerKyc: true,
    requireGstVerification: false,
    priceApprovalRole: "FPO Admin", // Who approves prices
    qcApprovalRole: "QC Staff",
    paymentApprovalRole: "Accounts Staff"
  },
  c02_scenarioSelectionLevel: {
    description: "C02: Choosing Scenario A or B",
    level: "Per Supply Offer", // Options: "Per Supply Offer", "Per Supplier", "Per Item"
    allowSameItemBothScenarios: true
  },
  c03_priceAgreementValidity: {
    description: "C03: Price Agreement & Validity Period",
    validityDays: 14,
    allowPriceRenegotiationAfterListing: false,
    requireAdminOverrideForPriceChange: true
  },
  c04_qcTolerances: {
    description: "C04: Scenario A Supplier-Site QC Rules",
    allowPartialAcceptance: true,
    requirePhotoEvidence: true,
    repeatQcAtDispatch: false
  },
  c05_supplierStockSync: {
    description: "C05: Supplier Site Stock Accuracy",
    syncMethod: "Staff Verification Call", // "Staff Verification Call", "Supplier Mobile App Self-Audit"
    periodicConfirmationDays: 7
  },
  c06_commissionModel: {
    description: "C06: Commission Calculation & Gateway Fee Bearer",
    calculationType: "Margin (Sales Price - Supplier Price)", // "Margin", "Percentage", "Fixed per KG"
    percentageValue: 15,
    razorpayFeeBearer: "Split (1% FPO, 1% Buyer)", // "FPO", "Supplier", "Buyer", "Split"
    gatewayFeePercentage: 2.0
  },
  c07_paymentWordingManual: {
    description: "C07: Manual Orders Payment Configuration",
    allowOnlineLinkForManualOrders: true,
    allowCodForManualOrders: true
  },
  c08_deliveryChargeConfig: {
    description: "C08: Delivery Charge Rules",
    fixedFpoDeliveryRate: 350,
    buyerPickupRate: 0, // D10 / Slide 15: Always 0
    supplierDeliveryRate: 400,
    applyToScenarioB: true
  },
  c09_stockLockTimeout: {
    description: "C09: Cancellation, Refunds & Stock Lock Timeout",
    stockLockTimeoutMinutes: 240, // 4 hours auto-release if payment unverified
    autoRefundOnRejection: true
  },
  c10_codRemittance: {
    description: "C10: Cash on Delivery Collection & Remittance",
    collector: "Delivery Personnel",
    remittanceWindowHours: 24
  },
  c11_complaintTagRules: {
    description: "C11: Complaint Outcomes & Tag Penalty (Scenario A)",
    tagRemovalAction: "Remove GI and FPO Tags Immediately", // "Remove GI and FPO Tags Immediately", "Warning First", "Remove GI Only"
    restorationRequirement: "Re-inspection and 3 successive fault-free batches"
  },
  c12_zeroStockScenarioB: {
    description: "C12: Zero Stock Behavior for Scenario B",
    displayBehavior: "Show item marked Out of Stock; disable ordering", // Slide 27: visible, out of stock, ordering disabled
    enableNotifyMeButton: true
  },
  c13_agentQrEvidence: {
    description: "C13: Agent QR Code Payment Evidence",
    allowedEvidenceType: "UPI Payment Receipt Screenshot",
    requireUtrExtraction: true
  },
  c14_deliveryAndTransport: {
    description: "C14: Delivery, Transport Charges & Rejected Produce Returns",
    stockReductionPoint: "At Delivery Challan Generation", // Slide 20 / C14
    trackTransportAsExpense: true,
    whoBearsRejectReturnCost: "Supplier"
  },
  c15_supplierPaymentTiming: {
    description: "C15: Supplier Payment Timing & Terms",
    scenarioATiming: "Immediate after Buyer Payment received",
    scenarioBTiming: "15-day Credit Terms after Goods Receipt",
    blockPaymentIfUnsettledBuyer: true
  }
};

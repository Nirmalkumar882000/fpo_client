// Initial Mock & Seed Data for Velaan Bay FPO Agent Portal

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
  productCategories: [
    "Palmyra Products",
    "Natural Sweeteners",
    "Fresh Fruits",
    "Coconut",
    "Processed Agriculture",
    "Palm Products",
    "Spices",
    "Millets",
    "Rice and Paddy",
    "Oil Seeds",
    "Organic Vegetables",
    "Organic Products"
  ],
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

export const initialSuppliers = [
  {
    id: "sup_01",
    name: "Muthusamy Gounder",
    mobile: "+91 98421 11201",
    email: "muthusamy.pollachi@gmail.com",
    address: "East Farm, Thoppampatti Village, Pollachi Taluk",
    village: "Thoppampatti",
    district: "Coimbatore",
    farmLocation: "Pollachi Coconut Belt (10.66°N, 77.01°E)",
    bankDetails: { bankName: "SBI Pollachi", accountNumber: "30882190341", ifsc: "SBIN0001244" },
    upiId: "muthusamy@upi",
    supplierType: "Member Farmer",
    agreedPaymentCycle: "Net 7 Days",
    paymentCycleDays: 7,
    associatedProducts: ["Fresh Coconut", "Tender Coconut", "Coconut Oil"],
    giEligibility: false,
    giCertificateRef: "",
    status: "Active",
    rating: 4.8,
    totalSuppliedQty: 18500
  },
  {
    id: "sup_02",
    name: "Arumugam Nadar & Sons",
    mobile: "+91 97512 33412",
    email: "arumugam.udangudi@gmail.com",
    address: "Palmyra Groves, Kulasekarapattinam Road, Udangudi",
    village: "Udangudi",
    district: "Thoothukudi",
    farmLocation: "Udangudi Coastal Palm Belt (8.43°N, 78.03°E)",
    bankDetails: { bankName: "Indian Overseas Bank", accountNumber: "04210100008819", ifsc: "IOBA0000421" },
    upiId: "arumugam.palmyra@upi",
    supplierType: "Artisan Producer",
    agreedPaymentCycle: "Net 15 Days",
    paymentCycleDays: 15,
    associatedProducts: ["Palmyra Palm Jaggery", "Palm Candy", "Palmyra Fruit", "Palm Neera Products"],
    giEligibility: true,
    giCertificateRef: "GI-TN-UDG-438-2023",
    status: "Active",
    rating: 4.9,
    totalSuppliedQty: 8400
  },
  {
    id: "sup_03",
    name: "Selvi Marimuthu",
    mobile: "+91 94883 44521",
    email: "selvi.kodumudi@gmail.com",
    address: "Green Valley Organic Farm, Kodumudi",
    village: "Kodumudi",
    district: "Erode",
    farmLocation: "Kaveri River Basin, Kodumudi (11.08°N, 77.88°E)",
    bankDetails: { bankName: "Canara Bank Kodumudi", accountNumber: "1288101045231", ifsc: "CNRB0001288" },
    upiId: "selvi.erode@upi",
    supplierType: "Organic Collective",
    agreedPaymentCycle: "Immediate on Receipt",
    paymentCycleDays: 0,
    associatedProducts: ["Erode Turmeric", "Organic Groundnut", "Native Red Banana"],
    giEligibility: true,
    giCertificateRef: "GI-TN-ERD-284-2021",
    status: "Active",
    rating: 4.7,
    totalSuppliedQty: 5200
  },
  {
    id: "sup_04",
    name: "Ramasamy Servai",
    mobile: "+91 96291 55632",
    email: "ramasamy.chettinad@gmail.com",
    address: "Dryland Heritage Farms, Kanadukathan",
    village: "Kanadukathan",
    district: "Sivaganga",
    farmLocation: "Chettinad Dryland Belt (10.17°N, 78.78°E)",
    bankDetails: { bankName: "Bank of Baroda Karaikudi", accountNumber: "08910200004123", ifsc: "BARB0KARAII" },
    upiId: "ramasamy.millets@upi",
    supplierType: "Cooperative Farmer",
    agreedPaymentCycle: "Net 10 Days",
    paymentCycleDays: 10,
    associatedProducts: ["Thinai", "Kambu", "Ragi", "Ponni Paddy"],
    giEligibility: false,
    giCertificateRef: "",
    status: "Active",
    rating: 4.6,
    totalSuppliedQty: 12300
  }
];

export const initialOffers = [
  {
    id: "OFF-2026-001",
    supplierId: "sup_02",
    supplierName: "Arumugam Nadar & Sons",
    productName: "Palmyra Palm Jaggery",
    variety: "Traditional Udangudi Karupatti",
    category: "Palmyra Products",
    scenario: "Scenario A", // Commission Model
    quantity: 500,
    unit: "KG",
    expectedQuality: "Grade A Authentic Dark Palm Jaggery (Unrefined)",
    harvestDate: "2026-11-15",
    farmLocation: "Udangudi, Thoothukudi",
    supplierExpectedPrice: 220,
    negotiatedPrice: 200,
    agreedPrice: 200,
    salesPrice: 250,
    commissionOrMargin: 50,
    status: "Price Agreed", // Moves to F04 QC
    agreementDate: "2026-11-20",
    negotiationNotes: "Agreed at ₹200/kg. FPO to sell at ₹250/kg with ₹50/kg commission. Stock remains at supplier site.",
    images: ["https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80"],
    giEligible: true,
    qcStatus: "Passed"
  },
  {
    id: "OFF-2026-002",
    supplierId: "sup_01",
    supplierName: "Muthusamy Gounder",
    productName: "Tender Coconut",
    variety: "Pollachi Sevvazhai / Chowghat Orange",
    category: "Coconut",
    scenario: "Scenario B", // Direct Purchase by FPO
    quantity: 1200,
    unit: "Piece",
    expectedQuality: "Water volume > 350ml, thin sweet pulp, fresh green husk",
    harvestDate: "2026-11-24",
    farmLocation: "Thoppampatti, Pollachi",
    supplierExpectedPrice: 38,
    negotiatedPrice: 32,
    agreedPrice: 32, // Purchase price
    salesPrice: 45,
    commissionOrMargin: 13,
    status: "QC Pending",
    agreementDate: "2026-11-25",
    negotiationNotes: "FPO procurement batch. Picked up by FPO truck with mobile QC.",
    images: ["https://images.unsplash.com/photo-1544378730-8b5104b18790?auto=format&fit=crop&w=800&q=80"],
    giEligible: false,
    qcStatus: "Pending"
  },
  {
    id: "OFF-2026-003",
    supplierId: "sup_03",
    supplierName: "Selvi Marimuthu",
    productName: "Erode Turmeric",
    variety: "Erode Local Salem Finger (Curcumin > 3.8%)",
    category: "Spices",
    scenario: "Scenario A",
    quantity: 800,
    unit: "KG",
    expectedQuality: "Well-cured, deep golden yellow, moisture < 10%",
    harvestDate: "2026-10-28",
    farmLocation: "Kodumudi, Erode",
    supplierExpectedPrice: 160,
    negotiatedPrice: 145,
    agreedPrice: 145,
    salesPrice: 180,
    commissionOrMargin: 35,
    status: "Negotiating",
    agreementDate: "",
    negotiationNotes: "Supplier requested ₹160; FPO offered ₹145 based on APMC market rate.",
    images: ["https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=800&q=80"],
    giEligible: true,
    qcStatus: "Not Started"
  }
];

export const initialQcRecords = [
  {
    id: "QC-2026-001",
    offerId: "OFF-2026-001",
    scenario: "Scenario A",
    supplierId: "sup_02",
    supplierName: "Arumugam Nadar & Sons",
    productName: "Palmyra Palm Jaggery",
    inspectionDate: "2026-11-21",
    qcStaff: "M. Thangavel (QC Officer)",
    inspectedQuantity: 500,
    goodQuantity: 480,
    rejectedQuantity: 20,
    unit: "KG",
    parameters: [
      { name: "Moisture Content", value: "8.2%", standard: "< 10%", pass: true },
      { name: "Aroma & Sweetness", value: "Characteristic earthy palm note", standard: "Natural smoky palm flavor", pass: true },
      { name: "Impurities / Foreign Matter", value: "0.4%", standard: "< 1%", pass: true },
      { name: "Color & Hardness", value: "Deep brown, solid block", standard: "Dark brown crystalline", pass: true }
    ],
    grade: "Grade A+ (Export Quality)",
    qcNotes: "20 kg rejected due to surface dampness from unsealed gunny sack. 480 kg accepted and sealed at supplier site.",
    photos: ["https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80"],
    decision: "Partial Acceptance", // D05 / D06
    qcStatus: "Passed",
    resultingInventoryStatus: "At Supplier Site"
  }
];

export const initialInventory = [
  // Scenario A: Supplier Site Inventory (Supplier owns stock)
  {
    id: "INV-SUP-001",
    productId: "PROD-001",
    productName: "Palmyra Palm Jaggery (Karupatti)",
    scenario: "Scenario A",
    supplierId: "sup_02",
    supplierName: "Arumugam Nadar & Sons",
    location: "Udangudi Supplier Site, Thoothukudi",
    agreedSupplierPrice: 200,
    qcAcceptedQuantity: 480,
    totalStock: 480,
    availableQuantity: 380, // 480 - 100 locked
    lockedQuantity: 100,
    soldQuantity: 0,
    unit: "KG",
    stockStatus: "In Stock",
    ownership: "Supplier",
    lastUpdated: "2026-11-22"
  },
  {
    id: "INV-SUP-002",
    productId: "PROD-002",
    productName: "Palm Candy (Panangarkandu)",
    scenario: "Scenario A",
    supplierId: "sup_02",
    supplierName: "Arumugam Nadar & Sons",
    location: "Udangudi Supplier Site, Thoothukudi",
    agreedSupplierPrice: 320,
    qcAcceptedQuantity: 250,
    totalStock: 250,
    availableQuantity: 250,
    lockedQuantity: 0,
    soldQuantity: 0,
    unit: "KG",
    stockStatus: "In Stock",
    ownership: "Supplier",
    lastUpdated: "2026-11-20"
  },
  {
    id: "INV-SUP-003",
    productId: "PROD-003",
    productName: "Palmyra Fruit / Nungu (Ice Apple)",
    scenario: "Scenario A",
    supplierId: "sup_02",
    supplierName: "Arumugam Nadar & Sons",
    location: "Udangudi Supplier Site, Thoothukudi",
    agreedSupplierPrice: 50,
    qcAcceptedQuantity: 600,
    totalStock: 600,
    availableQuantity: 600,
    lockedQuantity: 0,
    soldQuantity: 0,
    unit: "Piece",
    stockStatus: "In Stock",
    ownership: "Supplier",
    lastUpdated: "2026-11-24"
  },
  // Scenario B: FPO Central Warehouse Inventory (FPO owns stock)
  {
    id: "INV-FPO-001",
    productId: "PROD-004",
    productName: "Tender Coconut (Pollachi Sevvazhai)",
    scenario: "Scenario B",
    supplierId: "sup_01",
    supplierName: "Muthusamy Gounder",
    fpoWarehouse: "Velaan Bay Central Hub, Pollachi Road, Udumalpet",
    purchasePrice: 32,
    acceptedQuantity: 1000,
    rejectedQuantity: 50,
    totalStock: 1000,
    availableQuantity: 850,
    lockedQuantity: 150,
    soldQuantity: 0,
    unit: "Piece",
    stockStatus: "In Stock",
    ownership: "FPO",
    lastUpdated: "2026-11-25"
  },
  {
    id: "INV-FPO-002",
    productId: "PROD-005",
    productName: "Palm Neera Products (Padaneer Syrup)",
    scenario: "Scenario B",
    supplierId: "sup_02",
    supplierName: "Arumugam Nadar & Sons",
    fpoWarehouse: "Velaan Bay Central Hub, Pollachi Road, Udumalpet",
    purchasePrice: 180,
    acceptedQuantity: 300,
    rejectedQuantity: 10,
    totalStock: 300,
    availableQuantity: 300,
    lockedQuantity: 0,
    soldQuantity: 0,
    unit: "Bottle (500ml)",
    stockStatus: "In Stock",
    ownership: "FPO",
    lastUpdated: "2026-11-23"
  },
  {
    id: "INV-FPO-003",
    productId: "PROD-006",
    productName: "Palmyrah Leaf Baskets (Set of 3)",
    scenario: "Scenario B",
    supplierId: "sup_02",
    supplierName: "Arumugam Nadar & Sons",
    fpoWarehouse: "Velaan Bay Central Hub, Pollachi Road, Udumalpet",
    purchasePrice: 280,
    acceptedQuantity: 120,
    rejectedQuantity: 5,
    totalStock: 120,
    availableQuantity: 120,
    lockedQuantity: 0,
    soldQuantity: 0,
    unit: "Set",
    stockStatus: "In Stock",
    ownership: "FPO",
    lastUpdated: "2026-11-22"
  },
  // Scenario B Zero-Stock Example (D24 / C12)
  {
    id: "INV-FPO-004",
    productId: "PROD-007",
    productName: "Heritage Kambu (Pearl Millet)",
    scenario: "Scenario B",
    supplierId: "sup_04",
    supplierName: "Ramasamy Servai",
    fpoWarehouse: "Velaan Bay Central Hub, Pollachi Road, Udumalpet",
    purchasePrice: 42,
    acceptedQuantity: 500,
    rejectedQuantity: 0,
    totalStock: 500,
    availableQuantity: 0, // Zero stock, must show Out of Stock in Buyer Portal!
    lockedQuantity: 0,
    soldQuantity: 500,
    unit: "KG",
    stockStatus: "Out of Stock",
    ownership: "FPO",
    lastUpdated: "2026-11-18"
  }
];

export const initialProducts = [
  {
    id: "PROD-001",
    name: "Palmyra Palm Jaggery (Udangudi Karupatti)",
    category: "Palmyra Products",
    variety: "Traditional Cast Block",
    scenario: "Scenario A", // Commission model
    sellerName: "Arumugam Nadar & Sons", // Scenario A displays Supplier Name (A-I6, A-P1)
    supplierId: "sup_02",
    supplierPrice: 200,
    salesPrice: 250,
    commissionOrMargin: 50,
    availableQuantity: 380,
    totalStock: 480,
    lockedQuantity: 100,
    soldQuantity: 0,
    unit: "KG",
    description: "Authentic Geographical Indication (GI) tagged Udangudi Karupatti hand-crafted from fresh palmyra neera without any artificial clarifiers or chemical additives. Rich in natural iron, potassium, and magnesium.",
    fpoTag: true,
    giTag: true,
    giDetails: "Udangudi Panangkarupatti (GI-438)",
    status: "Published",
    images: [
      "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80"
    ],
    pickupAddress: "Palmyra Groves, Kulasekarapattinam Road, Udangudi, Thoothukudi - 628203",
    rating: 4.9,
    reviewsCount: 38
  },
  {
    id: "PROD-002",
    name: "Palm Candy (Panangarkandu)",
    category: "Natural Sweeteners",
    variety: "Sun-crystallized Pure Palm Sugar Crystals",
    scenario: "Scenario A",
    sellerName: "Arumugam Nadar & Sons",
    supplierId: "sup_02",
    supplierPrice: 320,
    salesPrice: 390,
    commissionOrMargin: 70,
    availableQuantity: 250,
    totalStock: 250,
    lockedQuantity: 0,
    soldQuantity: 0,
    unit: "KG",
    description: "Natural unbleached sweetener with mild cooling properties. Processed naturally over 90 days from boiled neera syrup into raw therapeutic crystals.",
    fpoTag: true,
    giTag: true,
    giDetails: "Udangudi Panangkarupatti (GI-438)",
    status: "Published",
    images: [
      "https://images.unsplash.com/photo-1587132137056-bfbf0166836e?auto=format&fit=crop&w=800&q=80"
    ],
    pickupAddress: "Palmyra Groves, Kulasekarapattinam Road, Udangudi, Thoothukudi - 628203",
    rating: 4.8,
    reviewsCount: 24
  },
  {
    id: "PROD-003",
    name: "Palmyra Fruit / Nungu (Ice Apple)",
    category: "Fresh Fruits",
    variety: "Tender 3-Eyed Palm Kernels",
    scenario: "Scenario A",
    sellerName: "Arumugam Nadar & Sons",
    supplierId: "sup_02",
    supplierPrice: 50,
    salesPrice: 70,
    commissionOrMargin: 20,
    availableQuantity: 600,
    totalStock: 600,
    lockedQuantity: 0,
    soldQuantity: 0,
    unit: "Piece",
    description: "Farm-fresh translucent palm fruit (Tadgola / Nungu), harvested at dawn. Extremely hydrating and refreshing summer super-fruit packed with electrolytes.",
    fpoTag: true,
    giTag: false,
    status: "Published",
    images: [
      "https://images.unsplash.com/photo-1618897996318-5a901fa6ca71?auto=format&fit=crop&w=800&q=80"
    ],
    pickupAddress: "Palmyra Groves, Kulasekarapattinam Road, Udangudi, Thoothukudi - 628203",
    rating: 4.7,
    reviewsCount: 19
  },
  {
    id: "PROD-004",
    name: "Tender Coconut (Pollachi Sevvazhai)",
    category: "Coconut",
    variety: "Pollachi Red/Orange Dwarf",
    scenario: "Scenario B", // Direct procurement
    sellerName: "Velaan Bay FPO", // Scenario B displays FPO Name (B-I6, B-P1)
    supplierId: "sup_01",
    purchasePrice: 32,
    salesPrice: 48,
    commissionOrMargin: 16,
    availableQuantity: 850,
    totalStock: 1000,
    lockedQuantity: 150,
    soldQuantity: 0,
    unit: "Piece",
    description: "Famous Pollachi tender coconuts harvested from certified riverfront groves. Contains over 400ml of naturally sweet, vitamin-rich coconut water with tender jelly-like kernel.",
    fpoTag: true,
    giTag: false,
    status: "Published",
    images: [
      "https://images.unsplash.com/photo-1544378730-8b5104b18790?auto=format&fit=crop&w=800&q=80"
    ],
    pickupAddress: "Velaan Bay Central Hub, Pollachi Road, Udumalpet - 642126",
    rating: 4.9,
    reviewsCount: 52
  },
  {
    id: "PROD-005",
    name: "Palm Neera Products (Padaneer Syrup)",
    category: "Processed Agriculture",
    variety: "Cold Clarified Neera Nectar",
    scenario: "Scenario B",
    sellerName: "Velaan Bay FPO",
    supplierId: "sup_02",
    purchasePrice: 180,
    salesPrice: 240,
    commissionOrMargin: 60,
    availableQuantity: 300,
    totalStock: 300,
    lockedQuantity: 0,
    soldQuantity: 0,
    unit: "Bottle (500ml)",
    description: "Vacuum concentrated sweet palm neera syrup. Retains all minerals, prebiotics, and enzymes of freshly tapped morning neera sap.",
    fpoTag: true,
    giTag: true,
    giDetails: "Udangudi Panangkarupatti (GI-438)",
    status: "Published",
    images: [
      "https://images.unsplash.com/photo-1589733955941-5eeaf752f6dd?auto=format&fit=crop&w=800&q=80"
    ],
    pickupAddress: "Velaan Bay Central Hub, Pollachi Road, Udumalpet - 642126",
    rating: 4.9,
    reviewsCount: 15
  },
  {
    id: "PROD-006",
    name: "Handcrafted Palmyrah Leaf Baskets (Set of 3)",
    category: "Palm Products",
    variety: "Artisan Braided Palm Frond Weave",
    scenario: "Scenario B",
    sellerName: "Velaan Bay FPO",
    supplierId: "sup_02",
    purchasePrice: 280,
    salesPrice: 380,
    commissionOrMargin: 100,
    availableQuantity: 120,
    totalStock: 120,
    lockedQuantity: 0,
    soldQuantity: 0,
    unit: "Set",
    description: "Eco-friendly, 100% biodegradable artisan storage baskets hand-woven by women cooperative artisans in Udangudi. Sturdy, washable, and timeless.",
    fpoTag: true,
    giTag: false,
    status: "Published",
    images: [
      "https://images.unsplash.com/photo-1590736969955-71cc94801759?auto=format&fit=crop&w=800&q=80"
    ],
    pickupAddress: "Velaan Bay Central Hub, Pollachi Road, Udumalpet - 642126",
    rating: 4.8,
    reviewsCount: 12
  },
  {
    id: "PROD-007",
    name: "Heritage Kambu (Pearl Millet)",
    category: "Millets",
    variety: "Desi Chettinad Country Pearl Millet",
    scenario: "Scenario B",
    sellerName: "Velaan Bay FPO",
    supplierId: "sup_04",
    purchasePrice: 42,
    salesPrice: 60,
    commissionOrMargin: 18,
    availableQuantity: 0, // Zero stock, tests D24 & C12!
    totalStock: 500,
    lockedQuantity: 0,
    soldQuantity: 500,
    unit: "KG",
    description: "Nutritious drought-hardy heritage pearl millet grains sourced from Sivaganga dryland farmers. High dietary fiber and low glycemic index.",
    fpoTag: true,
    giTag: false,
    status: "Published",
    images: [
      "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80"
    ],
    pickupAddress: "Velaan Bay Central Hub, Pollachi Road, Udumalpet - 642126",
    rating: 4.6,
    reviewsCount: 28
  },
  {
    id: "PROD-009",
    name: "Wild Forest Multiflora Honey (Raw)",
    category: "Natural Sweeteners",
    variety: "Unheated Western Ghats Forest Honey",
    scenario: "Scenario B",
    sellerName: "Velaan Bay FPO",
    supplierId: "sup_01",
    purchasePrice: 360,
    salesPrice: 460,
    commissionOrMargin: 100,
    availableQuantity: 180,
    totalStock: 180,
    lockedQuantity: 0,
    soldQuantity: 0,
    unit: "KG",
    description: "100% raw, unfiltered multiflora honey ethically harvested from the Western Ghats foothills.",
    fpoTag: true,
    giTag: false,
    status: "Published",
    images: ["https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=600&q=80"],
    pickupAddress: "Velaan Bay Central Hub, Pollachi Road, Udumalpet - 642126",
    rating: 4.9,
    reviewsCount: 34
  },
  {
    id: "PROD-010",
    name: "Theni Red Banana (Sevvazhai)",
    category: "Fresh Fruits",
    variety: "Naturally Ripened Farm Bunch",
    scenario: "Scenario A",
    sellerName: "S. Arumugam",
    supplierId: "sup_04",
    supplierPrice: 65,
    salesPrice: 85,
    commissionOrMargin: 20,
    availableQuantity: 320,
    totalStock: 320,
    lockedQuantity: 0,
    soldQuantity: 0,
    unit: "KG",
    description: "Sweet, nutrient-dense Theni Red Bananas harvested fresh from smallholder orchards.",
    fpoTag: true,
    giTag: true,
    status: "Published",
    images: ["https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=600&q=80"],
    pickupAddress: "Chinnamanur, Theni - 625515",
    rating: 4.8,
    reviewsCount: 22
  },
  {
    id: "PROD-011",
    name: "Cold-Pressed Virgin Coconut Oil",
    category: "Processed Agriculture",
    variety: "Wood-Pressed (Marachekku) Pure Oil",
    scenario: "Scenario B",
    sellerName: "Velaan Bay FPO",
    supplierId: "sup_02",
    purchasePrice: 240,
    salesPrice: 310,
    commissionOrMargin: 70,
    availableQuantity: 250,
    totalStock: 250,
    lockedQuantity: 0,
    soldQuantity: 0,
    unit: "Litre",
    description: "Traditional wood-pressed virgin coconut oil extracted from sun-dried Pollachi copra.",
    fpoTag: true,
    giTag: true,
    status: "Published",
    images: ["https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80"],
    pickupAddress: "Velaan Bay Central Hub, Pollachi Road, Udumalpet - 642126",
    rating: 4.9,
    reviewsCount: 41
  },
  {
    id: "PROD-008",
    name: "Erode GI Cured Turmeric Finger",
    category: "Spices",
    variety: "Salem Long Local Finger",
    scenario: "Scenario A",
    sellerName: "Selvi Marimuthu",
    supplierId: "sup_03",
    supplierPrice: 145,
    salesPrice: 185,
    commissionOrMargin: 40,
    availableQuantity: 400,
    totalStock: 400,
    lockedQuantity: 0,
    soldQuantity: 0,
    unit: "KG",
    description: "Authentic GI-certified Erode turmeric grown along the fertile Kaveri basin. Sun-dried and traditionally steam-cured with curcumin content guaranteed above 3.8%.",
    fpoTag: true,
    giTag: true,
    giDetails: "Erode Manjal (GI-284)",
    status: "Published",
    images: [
      "https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=800&q=80"
    ],
    pickupAddress: "Green Valley Organic Farm, Kodumudi, Erode - 638151",
    rating: 4.9,
    reviewsCount: 41
  },
  {
    id: "PROD-009",
    name: "Cold Pressed Extra Virgin Coconut Oil",
    category: "Coconut",
    variety: "Traditional Wood Pressed (Chekku)",
    scenario: "Scenario B",
    sellerName: "Velaan Bay FPO",
    supplierId: "sup_01",
    purchasePrice: 210,
    salesPrice: 280,
    commissionOrMargin: 70,
    availableQuantity: 350,
    totalStock: 350,
    lockedQuantity: 0,
    soldQuantity: 0,
    unit: "Litre",
    description: "Extracted in vaagai wood expellers from sulfur-free sun-dried Pollachi copra. Unrefined, unbleached, with authentic natural aroma and zero chemical residues.",
    fpoTag: true,
    giTag: false,
    status: "Published",
    images: [
      "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=600&q=80"
    ],
    pickupAddress: "Velaan Bay Central Hub, Pollachi Road, Udumalpet - 642126",
    rating: 4.8,
    reviewsCount: 33
  },
  {
    id: "PROD-010",
    name: "Native Red Banana (Sevvazhai)",
    category: "Fresh Fruits",
    variety: "Traditional Sevvazhai Variety",
    scenario: "Scenario A",
    sellerName: "Selvi Marimuthu",
    supplierId: "sup_03",
    supplierPrice: 65,
    salesPrice: 90,
    commissionOrMargin: 25,
    availableQuantity: 300,
    totalStock: 300,
    lockedQuantity: 0,
    soldQuantity: 0,
    unit: "Dozen",
    description: "Organically grown native red banana with creamy berry-like sweetness and high beta-carotene levels. Ripened naturally without calcium carbide.",
    fpoTag: true,
    giTag: false,
    status: "Published",
    images: [
      "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=600&q=80"
    ],
    pickupAddress: "Green Valley Organic Farm, Kodumudi, Erode - 638151",
    rating: 4.7,
    reviewsCount: 22
  }
];

export const initialOrders = [
  {
    id: "VB-ORD-9021",
    date: "2026-11-25T10:30:00.000Z",
    buyer: {
      name: "Senthil Kumar (Madurai Sweets & Organics)",
      phone: "+91 98433 12901",
      email: "buyer@velaanbay.com",
      address: "42, South Veli Street, Madurai, Tamil Nadu",
      district: "Madurai",
      pincode: "625001"
    },
    scenario: "Scenario A", // Commission Model
    items: [
      {
        productId: "PROD-001",
        productName: "Palmyra Palm Jaggery (Udangudi Karupatti)",
        supplierId: "sup_02",
        supplierName: "Arumugam Nadar & Sons",
        unitPrice: 250,
        supplierPrice: 200,
        quantity: 100,
        unit: "KG",
        subtotal: 25000,
        supplierPayable: 20000,
        fpoCommission: 5000
      }
    ],
    itemsSubtotal: 25000,
    deliveryMode: "FPO Delivery", // Options: Supplier Delivery, FPO Delivery, Buyer Pickup
    deliveryCharges: 600,
    taxAmount: 0,
    grandTotal: 25600,
    paymentMode: "Razorpay (Online)",
    gatewayFee: 500, // 2% gateway fee simulation
    transactionId: "pay_rzp_mock_88192301",
    paymentStatus: "Paid", // Paid, COD, Payment Submitted, Payment Verified
    orderStatus: "Order Fulfilled", // Pending, Payment Verified, Confirmed, Order Fulfilled, Dispatched, Delivered, Cancelled
    stockLocked: true,
    stockReduced: true,
    deliveryChallanId: "DC-2026-001",
    invoiceId: "INV-2026-001",
    timeline: [
      { status: "Order Placed", time: "2026-11-25T10:30:00Z", note: "Order placed online via Buyer Portal" },
      { status: "Payment Received", time: "2026-11-25T10:31:00Z", note: "Razorpay online payment captured. Txn ID: pay_rzp_mock_88192301" },
      { status: "Stock Locked", time: "2026-11-25T10:31:05Z", note: "100 KG locked at Udangudi Supplier site" },
      { status: "Order Confirmed", time: "2026-11-25T11:00:00Z", note: "FPO Sales staff verified supplier availability & payment" },
      { status: "Order Fulfilled", time: "2026-11-25T14:15:00Z", note: "Delivery Challan DC-2026-001 issued. Assigned to FPO Logistics vehicle TN-38-BZ-4102" }
    ]
  },
  {
    id: "VB-ORD-9022",
    date: "2026-11-26T09:15:00.000Z",
    buyer: {
      name: "Green Basket Organics (Coimbatore)",
      phone: "+91 97890 22345",
      email: "orders@greenbasket.in",
      address: "18, D.B. Road, R.S. Puram, Coimbatore, Tamil Nadu",
      district: "Coimbatore",
      pincode: "641002"
    },
    scenario: "Scenario B", // Direct FPO Procurement
    items: [
      {
        productId: "PROD-004",
        productName: "Tender Coconut (Pollachi Sevvazhai)",
        supplierId: "sup_01",
        supplierName: "Velaan Bay FPO",
        unitPrice: 48,
        purchasePrice: 32,
        quantity: 150,
        unit: "Piece",
        subtotal: 7200,
        fpoMargin: 2400
      }
    ],
    itemsSubtotal: 7200,
    deliveryMode: "FPO Delivery",
    deliveryCharges: 350,
    taxAmount: 0,
    grandTotal: 7550,
    paymentMode: "Agent QR (UPI)",
    gatewayFee: 0,
    transactionId: "UPI-AXS-9920148",
    paymentProofUrl: "https://images.unsplash.com/photo-1556742049-0a67c5574f73?auto=format&fit=crop&w=600&q=80",
    paymentStatus: "Payment Submitted - To Verify", // Scenario B flow F22
    orderStatus: "Payment Submitted",
    stockLocked: true,
    stockReduced: false,
    deliveryChallanId: "",
    invoiceId: "",
    timeline: [
      { status: "Order Placed", time: "2026-11-26T09:15:00Z", note: "Buyer placed order on Buyer Portal" },
      { status: "Stock Locked", time: "2026-11-26T09:15:02Z", note: "150 Pieces locked in FPO Central Warehouse" },
      { status: "Payment Evidence Attached", time: "2026-11-26T09:22:00Z", note: "Screenshot of UPI payment ₹7,550 uploaded to FPO Agent QR. Awaiting Accounts verification." }
    ]
  }
];

export const initialDeliveries = [
  {
    id: "DC-2026-001",
    orderId: "VB-ORD-9021",
    challanNumber: "DC/VB/2026/001",
    date: "2026-11-25",
    buyerName: "Senthil Kumar (Madurai Sweets & Organics)",
    buyerPhone: "+91 98433 12901",
    deliveryAddress: "42, South Veli Street, Madurai, Tamil Nadu - 625001",
    pickupAddress: "Palmyra Groves, Kulasekarapattinam Road, Udangudi, Thoothukudi",
    deliveryMethod: "FPO Delivery Vehicle",
    vehicleNumber: "TN-38-BZ-4102",
    driverName: "S. Murugan (FPO Field Team)",
    driverPhone: "+91 96299 55667",
    scenario: "Scenario A",
    items: [
      {
        productName: "Palmyra Palm Jaggery (Udangudi Karupatti)",
        quantity: 100,
        unit: "KG",
        supplier: "Arumugam Nadar & Sons"
      }
    ],
    status: "In Transit", // Created, Dispatched, Delivered
    dispatchTime: "2026-11-25T14:30:00Z",
    deliveryProofPhoto: "",
    buyerSignature: "",
    notes: "Handle with care. Sealed moisture-barrier packaging."
  }
];

export const initialInvoices = [
  {
    id: "INV-2026-001",
    invoiceNumber: "INV/VB/2026/001",
    orderId: "VB-ORD-9021",
    date: "2026-11-25",
    dueDate: "2026-11-25",
    scenario: "Scenario A",
    fpoDetails: initialFpoProfile,
    buyerDetails: {
      name: "Senthil Kumar (Madurai Sweets & Organics)",
      phone: "+91 98433 12901",
      email: "buyer@velaanbay.com",
      address: "42, South Veli Street, Madurai, Tamil Nadu - 625001",
      gst: "33AABCS8891P1ZX"
    },
    items: [
      {
        productName: "Palmyra Palm Jaggery (Udangudi Karupatti)",
        hsn: "17029010",
        unitPrice: 250,
        quantity: 100,
        unit: "KG",
        subtotal: 25000
      }
    ],
    subtotal: 25000,
    deliveryCharge: 600,
    gstRate: 0,
    gstAmount: 0,
    grandTotal: 25600,
    paymentStatus: "Paid",
    paymentMode: "Razorpay (Online)",
    settlementDetails: {
      supplierId: "sup_02",
      supplierName: "Arumugam Nadar & Sons",
      agreedSupplierPrice: 200,
      deliveredQuantity: 100,
      supplierPayable: 20000,
      fpoCommission: 5000,
      settlementStatus: "Pending Disbursement" // F14 check
    }
  },
  {
    id: "INV-2026-002",
    invoiceNumber: "INV/VB/2026/002",
    orderId: "VB-ORD-9022",
    date: "2026-11-24",
    dueDate: "2026-12-09",
    scenario: "Scenario B",
    fpoDetails: initialFpoProfile,
    buyerDetails: {
      name: "Cauvery Organic Retail",
      phone: "+91 94432 99881",
      email: "procurement@cauveryorganic.in",
      address: "18, Big Bazaar Street, Trichy, Tamil Nadu - 620008",
      gst: "33AAACC4421L1Z9"
    },
    items: [
      {
        productName: "Pathaneer (Fresh Palm Nectar - Chilled)",
        hsn: "22029990",
        unitPrice: 45,
        quantity: 200,
        unit: "Liter",
        subtotal: 9000
      }
    ],
    subtotal: 9000,
    deliveryCharge: 400,
    gstRate: 5,
    gstAmount: 450,
    grandTotal: 9850,
    paymentStatus: "Payment Pending",
    paymentMode: "NEFT / Bank Transfer",
    settlementDetails: {
      supplierId: "sup_01",
      supplierName: "Murugan Palmyra Collective",
      agreedSupplierPrice: 32,
      deliveredQuantity: 200,
      supplierPayable: 6400,
      fpoCommission: 2600,
      settlementStatus: "Awaiting Buyer Settlement"
    }
  },
  {
    id: "INV-2026-003",
    invoiceNumber: "INV/VB/2026/003",
    orderId: "VB-ORD-9023",
    date: "2026-11-26",
    dueDate: "2026-11-26",
    scenario: "Scenario A",
    fpoDetails: initialFpoProfile,
    buyerDetails: {
      name: "Kovai Heritage Foods",
      phone: "+91 98940 55123",
      email: "orders@kovaiheritage.com",
      address: "105, Avinashi Road, Coimbatore, Tamil Nadu - 641018",
      gst: "33AABCK7712M1Z2"
    },
    items: [
      {
        productName: "Panangkarkandu (Palm Candy Crystals)",
        hsn: "17019990",
        unitPrice: 320,
        quantity: 50,
        unit: "KG",
        subtotal: 16000
      }
    ],
    subtotal: 16000,
    deliveryCharge: 500,
    gstRate: 12,
    gstAmount: 1920,
    grandTotal: 18420,
    paymentStatus: "COD",
    paymentMode: "Cash on Delivery",
    settlementDetails: {
      supplierId: "sup_03",
      supplierName: "Thoothukudi Palm Growers FPO",
      agreedSupplierPrice: 260,
      deliveredQuantity: 50,
      supplierPayable: 13000,
      fpoCommission: 3000,
      settlementStatus: "Pending Disbursement"
    }
  }
];

export const initialComplaints = [
  {
    id: "CMP-2026-001",
    orderId: "VB-ORD-9018",
    buyerName: "Cauvery Organic Retail",
    buyerContact: "+91 94432 99881",
    productId: "PROD-001",
    productName: "Palmyra Palm Jaggery",
    supplierId: "sup_02",
    supplierName: "Arumugam Nadar & Sons",
    scenario: "Scenario A", // Demonstrates F15
    category: "Poor Quality / Moisture",
    description: "Surface dampness and soft texture observed in 10 KG packets upon unboxing.",
    photos: [
      "https://images.unsplash.com/photo-1584473457406-6240486418e9?auto=format&fit=crop&w=600&q=80"
    ],
    complaintDate: "2026-11-20",
    status: "Under Investigation", // Submitted, Under Investigation, Valid, Closed - Rejected
    investigationNotes: "QC officer inspected lot sample. Moisture ingress occurred during transit rain cover leak.",
    isValid: null,
    tagActionTaken: "Pending Decision", // Scenario A removes FPO/GI tag if valid!
    outcome: "Pending" // Replacement, Credit, Refund
  }
];

export const initialLedgers = {
  supplierLedger: [
    {
      id: "SL-01",
      date: "2026-11-25",
      supplierId: "sup_02",
      supplierName: "Arumugam Nadar & Sons",
      scenario: "Scenario A",
      orderId: "VB-ORD-9021",
      productName: "Palmyra Palm Jaggery (Udangudi Karupatti)",
      quantity: 100,
      unit: "KG",
      baseCostPrice: 200,
      sellingPrice: 250,
      buyerPaymentStatus: "Paid",
      buyerPaymentCompleted: true,
      orderTotal: 25350,
      commissionObtained: 5000,
      description: "100 KG Palmyra Palm Jaggery delivered to Senthil Kumar",
      creditAmount: 20000,
      debitAmount: 0,
      balance: 20000,
      status: "Payable (Buyer Payment Complete)"
    },
    {
      id: "SL-02",
      date: "2026-11-18",
      supplierId: "sup_01",
      supplierName: "Muthusamy Gounder",
      scenario: "Scenario B",
      productId: "PROD-B01",
      productName: "Pollachi GI Sweet Tender Coconut (Chowghat Orange)",
      quantity: 700,
      unit: "Piece",
      baseCostPrice: 32,
      sellingPrice: 50,
      agreedPaymentCycle: "Net 7 Days",
      paymentCycleDays: 7,
      paymentDueDate: "2026-11-25",
      description: "700 Piece Tender Coconut warehouse stock received (Base ₹32 vs Selling ₹50)",
      creditAmount: 22400,
      debitAmount: 0,
      balance: 22400,
      status: "Accounts Payable - Cycle Due"
    }
  ],
  fpoCommissionLedger: [
    {
      id: "FCL-01",
      date: "2026-11-25",
      orderId: "VB-ORD-9021",
      scenario: "Scenario A",
      salesAmount: 25000,
      supplierPayable: 20000,
      commissionEarned: 5000,
      status: "Realized"
    }
  ]
};

// Configurable Settings for Open Points C01 - C15 (Slides 35-36)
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

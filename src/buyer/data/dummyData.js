// Seed products and categories for Velaan Bay Buyer Portal

export const initialCategories = [
  { id: 'cat-palmyra', name: 'Palmyra Products', icon: '🌴', desc: 'Authentic Karupatti, Nungu & Neera from Udangudi' },
  { id: 'cat-sweeteners', name: 'Natural Sweeteners', icon: '🍯', desc: 'Panangarkandu & pure herbal jaggery syrups' },
  { id: 'cat-fruits', name: 'Fresh Fruits', icon: '🥭', desc: 'Farm-fresh native bananas, ice apples & mangoes' },
  { id: 'cat-coconut', name: 'Coconut', icon: '🥥', desc: 'Pollachi tender coconuts & wood-pressed oils' },
  { id: 'cat-processed', name: 'Processed Agriculture', icon: '🧪', desc: 'Cold vacuum clarified palm syrups & extracts' },
  { id: 'cat-palm-craft', name: 'Palm Products', icon: '🧺', desc: 'Handcrafted artisan palm leaf baskets & crafts' },
  { id: 'cat-spices', name: 'Spices', icon: '🌿', desc: 'GI certified Erode turmeric & high-curcumin spices' },
  { id: 'cat-millets', name: 'Millets', icon: '🌾', desc: 'Traditional Kambu, Thinai & Ragi from dryland farms' },
  { id: 'cat-rice', name: 'Rice and Paddy', icon: '🍚', desc: 'Unpolished traditional heritage paddy varieties' },
  { id: 'cat-oilseeds', name: 'Oil Seeds', icon: '🥜', desc: 'Organic country groundnuts & sesame' },
  { id: 'cat-vegetables', name: 'Organic Vegetables', icon: '🍅', desc: 'Residue-free naturally farmed produce' },
  { id: 'cat-organic', name: 'Organic Products', icon: '🌱', desc: 'GI Kodaikanal garlic & herbal moringa' }
];

export const initialProducts = [
  {
    id: "PROD-001",
    name: "Palmyra Palm Jaggery (Udangudi Karupatti)",
    category: "Palmyra Products",
    variety: "Traditional Cast Block",
    scenario: "Scenario A",
    sellerName: "Arumugam Nadar & Sons", // Scenario A displays Supplier Name (A-I6, A-P1)
    price: 250,
    availableQuantity: 380,
    totalStock: 480,
    unit: "KG",
    minOrderQty: 1,
    maxOrderQty: 100,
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
    reviewsCount: 38,
    isFeatured: true
  },
  {
    id: "PROD-002",
    name: "Palm Candy (Panangarkandu)",
    category: "Natural Sweeteners",
    variety: "Sun-crystallized Pure Palm Sugar Crystals",
    scenario: "Scenario A",
    sellerName: "Arumugam Nadar & Sons",
    price: 390,
    availableQuantity: 250,
    totalStock: 250,
    unit: "KG",
    minOrderQty: 1,
    maxOrderQty: 50,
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
    reviewsCount: 24,
    isFeatured: true
  },
  {
    id: "PROD-003",
    name: "Palmyra Fruit / Nungu (Ice Apple)",
    category: "Fresh Fruits",
    variety: "Tender 3-Eyed Palm Kernels",
    scenario: "Scenario A",
    sellerName: "Arumugam Nadar & Sons",
    price: 70,
    availableQuantity: 600,
    totalStock: 600,
    unit: "Piece",
    minOrderQty: 5,
    maxOrderQty: 200,
    description: "Farm-fresh translucent palm fruit (Tadgola / Nungu), harvested at dawn. Extremely hydrating and refreshing summer super-fruit packed with electrolytes.",
    fpoTag: true,
    giTag: false,
    status: "Published",
    images: [
      "https://images.unsplash.com/photo-1618897996318-5a901fa6ca71?auto=format&fit=crop&w=800&q=80"
    ],
    pickupAddress: "Palmyra Groves, Kulasekarapattinam Road, Udangudi, Thoothukudi - 628203",
    rating: 4.7,
    reviewsCount: 19,
    isFeatured: true
  },
  {
    id: "PROD-004",
    name: "Tender Coconut (Pollachi Sevvazhai)",
    category: "Coconut",
    variety: "Pollachi Red/Orange Dwarf",
    scenario: "Scenario B",
    sellerName: "Velaan Bay FPO", // Scenario B displays FPO Name (B-I6, B-P1)
    price: 48,
    availableQuantity: 850,
    totalStock: 1000,
    unit: "Piece",
    minOrderQty: 10,
    maxOrderQty: 500,
    description: "Famous Pollachi tender coconuts harvested from certified riverfront groves. Contains over 400ml of naturally sweet, vitamin-rich coconut water with tender jelly-like kernel.",
    fpoTag: true,
    giTag: false,
    status: "Published",
    images: [
      "https://images.unsplash.com/photo-1544378730-8b5104b18790?auto=format&fit=crop&w=800&q=80"
    ],
    pickupAddress: "Velaan Bay Central Hub, Pollachi Road, Udumalpet - 642126",
    rating: 4.9,
    reviewsCount: 52,
    isFeatured: true
  },
  {
    id: "PROD-005",
    name: "Palm Neera Products (Padaneer Syrup)",
    category: "Processed Agriculture",
    variety: "Cold Clarified Neera Nectar",
    scenario: "Scenario B",
    sellerName: "Velaan Bay FPO",
    price: 240,
    availableQuantity: 300,
    totalStock: 300,
    unit: "Bottle (500ml)",
    minOrderQty: 1,
    maxOrderQty: 50,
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
    reviewsCount: 15,
    isFeatured: true
  },
  {
    id: "PROD-006",
    name: "Handcrafted Palmyrah Leaf Baskets (Set of 3)",
    category: "Palm Products",
    variety: "Artisan Braided Palm Frond Weave",
    scenario: "Scenario B",
    sellerName: "Velaan Bay FPO",
    price: 380,
    availableQuantity: 120,
    totalStock: 120,
    unit: "Set",
    minOrderQty: 1,
    maxOrderQty: 25,
    description: "Eco-friendly, 100% biodegradable artisan storage baskets hand-woven by women cooperative artisans in Udangudi. Sturdy, washable, and timeless.",
    fpoTag: true,
    giTag: false,
    status: "Published",
    images: [
      "https://images.unsplash.com/photo-1590736969955-71cc94801759?auto=format&fit=crop&w=800&q=80"
    ],
    pickupAddress: "Velaan Bay Central Hub, Pollachi Road, Udumalpet - 642126",
    rating: 4.8,
    reviewsCount: 12,
    isFeatured: false
  },
  // Scenario B Zero-Stock Product: MUST REMAIN VISIBLE AS OUT OF STOCK (B-P3 / D24 / C12)
  {
    id: "PROD-007",
    name: "Heritage Kambu (Pearl Millet)",
    category: "Millets",
    variety: "Desi Chettinad Country Pearl Millet",
    scenario: "Scenario B",
    sellerName: "Velaan Bay FPO",
    price: 60,
    availableQuantity: 0, // Zero Quantity: Remains visible, Out of Stock, disabled ordering
    totalStock: 500,
    unit: "KG",
    minOrderQty: 1,
    maxOrderQty: 50,
    description: "Nutritious drought-hardy heritage pearl millet grains sourced from Sivaganga dryland farmers. High dietary fiber and low glycemic index.",
    fpoTag: true,
    giTag: false,
    status: "Published",
    images: [
      "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80"
    ],
    pickupAddress: "Velaan Bay Central Hub, Pollachi Road, Udumalpet - 642126",
    rating: 4.6,
    reviewsCount: 28,
    isFeatured: false
  },
  // Scenario A Zero-Stock Product: MUST BE HIDDEN FROM MARKETPLACE (A-P3 / D09)
  {
    id: "PROD-000-HIDDEN",
    name: "Salem Malgoa Mango (Zero Stock - Scenario A)",
    category: "Fresh Fruits",
    variety: "Sweet Malgoa",
    scenario: "Scenario A",
    sellerName: "Muthusamy Gounder",
    price: 120,
    availableQuantity: 0, // In Scenario A, zero stock products must NOT be displayed!
    totalStock: 200,
    unit: "KG",
    minOrderQty: 1,
    maxOrderQty: 20,
    description: "Seasonal sweet mangoes from Salem.",
    fpoTag: true,
    giTag: false,
    status: "Published",
    images: ["https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=600&q=80"],
    pickupAddress: "Thoppampatti, Pollachi",
    rating: 4.5,
    reviewsCount: 5,
    isFeatured: false
  },
  {
    id: "PROD-008",
    name: "Erode GI Cured Turmeric Finger",
    category: "Spices",
    variety: "Salem Long Local Finger",
    scenario: "Scenario A",
    sellerName: "Selvi Marimuthu",
    price: 185,
    availableQuantity: 400,
    totalStock: 400,
    unit: "KG",
    minOrderQty: 5,
    maxOrderQty: 200,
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
    reviewsCount: 41,
    isFeatured: true
  },
  {
    id: "PROD-009",
    name: "Cold Pressed Extra Virgin Coconut Oil",
    category: "Coconut",
    variety: "Traditional Wood Pressed (Chekku)",
    scenario: "Scenario B",
    sellerName: "Velaan Bay FPO",
    price: 280,
    availableQuantity: 350,
    totalStock: 350,
    unit: "Litre",
    minOrderQty: 1,
    maxOrderQty: 50,
    description: "Extracted in vaagai wood expellers from sulfur-free sun-dried Pollachi copra. Unrefined, unbleached, with authentic natural aroma and zero chemical residues.",
    fpoTag: true,
    giTag: false,
    status: "Published",
    images: [
      "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=600&q=80"
    ],
    pickupAddress: "Velaan Bay Central Hub, Pollachi Road, Udumalpet - 642126",
    rating: 4.8,
    reviewsCount: 33,
    isFeatured: true
  },
  {
    id: "PROD-010",
    name: "Native Red Banana (Sevvazhai)",
    category: "Fresh Fruits",
    variety: "Traditional Sevvazhai Variety",
    scenario: "Scenario A",
    sellerName: "Selvi Marimuthu",
    price: 90,
    availableQuantity: 300,
    totalStock: 300,
    unit: "Dozen",
    minOrderQty: 2,
    maxOrderQty: 40,
    description: "Organically grown native red banana with creamy berry-like sweetness and high beta-carotene levels. Ripened naturally without calcium carbide.",
    fpoTag: true,
    giTag: false,
    status: "Published",
    images: [
      "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=600&q=80"
    ],
    pickupAddress: "Green Valley Organic Farm, Kodumudi, Erode - 638151",
    rating: 4.7,
    reviewsCount: 22,
    isFeatured: false
  },
  {
    id: "PROD-011",
    name: "Thinai (Foxtail Millet Grains)",
    category: "Millets",
    variety: "Heritage Dryland Thinai",
    scenario: "Scenario B",
    sellerName: "Velaan Bay FPO",
    price: 75,
    availableQuantity: 420,
    totalStock: 420,
    unit: "KG",
    minOrderQty: 1,
    maxOrderQty: 100,
    description: "Golden foxtail millet harvested from Chettinad rainfed lands. High in protein, low glycemic index, and chemical residue free.",
    fpoTag: true,
    giTag: false,
    status: "Published",
    images: [
      "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80"
    ],
    pickupAddress: "Velaan Bay Central Hub, Pollachi Road, Udumalpet - 642126",
    rating: 4.8,
    reviewsCount: 16,
    isFeatured: false
  },
  {
    id: "PROD-012",
    name: "Kodaikanal Malai Poondu (Hill Garlic)",
    category: "Organic Products",
    variety: "High Allium Hill Garlic",
    scenario: "Scenario A",
    sellerName: "Selvi Marimuthu",
    price: 340,
    availableQuantity: 180,
    totalStock: 180,
    unit: "KG",
    minOrderQty: 1,
    maxOrderQty: 30,
    description: "Smoky purple-skinned medicinal garlic with exceptionally high antioxidant potency. Certified GI produce from Kodaikanal hills.",
    fpoTag: true,
    giTag: true,
    giDetails: "Kodaikanal Malai Poondu (GI-616)",
    status: "Published",
    images: [
      "https://images.unsplash.com/photo-1584947920409-e1f40d861d84?auto=format&fit=crop&w=800&q=80"
    ],
    pickupAddress: "Green Valley Organic Farm, Kodumudi, Erode - 638151",
    rating: 4.9,
    reviewsCount: 27,
    isFeatured: true
  }
];

export const initialBuyerUser = {
  id: "usr_buyer_01",
  name: "Senthil Kumar",
  businessName: "Madurai Sweets & Organics",
  email: "buyer@velaanbay.com",
  phone: "+91 98433 12901",
  addresses: [
    {
      id: "addr_01",
      name: "Senthil Kumar",
      phone: "+91 98433 12901",
      address: "42, South Veli Street",
      villageOrCity: "Madurai",
      district: "Madurai",
      state: "Tamil Nadu",
      pincode: "625001",
      isDefault: true
    },
    {
      id: "addr_02",
      name: "Warehouse Depot",
      phone: "+91 98433 12902",
      address: "Plot 8, SIPCOT Industrial Park, Kappalur",
      villageOrCity: "Madurai",
      district: "Madurai",
      state: "Tamil Nadu",
      pincode: "625008",
      isDefault: false
    }
  ]
};

export const initialBuyerOrders = [
  {
    id: "VB-ORD-9021",
    date: "2026-11-25T10:30:00.000Z",
    items: [
      {
        productId: "PROD-001",
        productName: "Palmyra Palm Jaggery (Udangudi Karupatti)",
        scenario: "Scenario A",
        sellerName: "Arumugam Nadar & Sons",
        unitPrice: 250,
        quantity: 100,
        unit: "KG",
        subtotal: 25000,
        image: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80"
      }
    ],
    itemsSubtotal: 25000,
    deliveryMode: "FPO Delivery",
    deliveryCharges: 600,
    grandTotal: 25600,
    paymentMode: "Razorpay (Online)",
    gatewayFee: 500,
    transactionId: "pay_rzp_mock_88192301",
    paymentStatus: "Paid",
    orderStatus: "Order Fulfilled",
    deliveryChallanId: "DC-2026-001",
    invoiceId: "INV-2026-001",
    deliveryAddress: "42, South Veli Street, Madurai, Tamil Nadu - 625001"
  }
];

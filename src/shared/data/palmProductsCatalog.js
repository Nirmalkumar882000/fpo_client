// Master catalog of the 10 core Palmyra / Palm Products
export const PALM_PRODUCTS_MASTER = [
  {
    id: 'PALM-001',
    name: 'Palm Jaggery',
    category: 'Palmyra Products',
    variety: 'Traditional Udangudi Block',
    unit: 'KG',
    baseCost: 240,
    supplierPrice: 240,
    salesPrice: 320,
    mrp: 380,
    description: '100% pure chemical-free palm jaggery boiled in wood-fired pans from fresh neera.'
  },
  {
    id: 'PALM-002',
    name: 'Palm Jaggery Thangaram',
    category: 'Palmyra Products',
    variety: 'Premium Golden Thangaram Grade',
    unit: 'KG',
    baseCost: 280,
    supplierPrice: 280,
    salesPrice: 360,
    mrp: 420,
    description: 'Heritage Thangaram palm jaggery prized for medicinal purity and rich mineral profile.'
  },
  {
    id: 'PALM-003',
    name: 'Palm Candy',
    category: 'Palmyra Products',
    variety: 'Sun-Crystallized Panangarkandu',
    unit: 'KG',
    baseCost: 360,
    supplierPrice: 360,
    salesPrice: 450,
    mrp: 520,
    description: 'Slow-crystallized natural palm sugar candy used in Siddha and Ayurvedic preparations.'
  },
  {
    id: 'PALM-004',
    name: 'Palm Jaggery Syrup',
    category: 'Palmyra Products',
    variety: 'Pure Concentrated Karupatti Syrup',
    unit: 'Litre',
    baseCost: 190,
    supplierPrice: 190,
    salesPrice: 260,
    mrp: 310,
    description: 'Thick aromatic palm jaggery syrup ideal for beverages, traditional sweets, and health mixes.'
  },
  {
    id: 'PALM-005',
    name: 'Palm Jaggery Powder',
    category: 'Palmyra Products',
    variety: 'Fine Granulated Unrefined Powder',
    unit: 'KG',
    baseCost: 260,
    supplierPrice: 260,
    salesPrice: 340,
    mrp: 400,
    description: 'Easy-dissolving granulated palm jaggery powder with zero artificial bleaches or additives.'
  },
  {
    id: 'PALM-006',
    name: 'Palmyra Fruit',
    category: 'Palmyra Products',
    variety: 'Ripe Aromatic Panampazham',
    unit: 'Piece',
    baseCost: 25,
    supplierPrice: 25,
    salesPrice: 35,
    mrp: 45,
    description: 'Naturally ripened fibrous palmyra fruits rich in carotenoids and traditional flavor.'
  },
  {
    id: 'PALM-007',
    name: 'Palmyra Sprout',
    category: 'Palmyra Products',
    variety: 'Fresh Tender Panankizhangu',
    unit: 'KG',
    baseCost: 90,
    supplierPrice: 90,
    salesPrice: 130,
    mrp: 160,
    description: 'High-fiber seasonal palmyra tuber sprouts harvested directly from sandy groves.'
  },
  {
    id: 'PALM-008',
    name: 'Palmyra Seed',
    category: 'Palmyra Products',
    variety: 'Mature Dried Panangkottai',
    unit: 'KG',
    baseCost: 120,
    supplierPrice: 120,
    salesPrice: 170,
    mrp: 210,
    description: 'Selected mature palmyra seeds suitable for sprouting, Nursery cultivation, and wellness use.'
  },
  {
    id: 'PALM-009',
    name: 'Palmyra Leaf (Kozhukattai)',
    category: 'Palmyra Products',
    variety: 'Fresh Steaming Leaf Wraps',
    unit: 'Set',
    baseCost: 45,
    supplierPrice: 45,
    salesPrice: 70,
    mrp: 90,
    description: 'Clean trimmed tender palmyra leaf strips crafted for traditional steamed Kozhukattai.'
  },
  {
    id: 'PALM-010',
    name: 'Ice Apple',
    category: 'Palmyra Products',
    variety: 'Tender 3-Eye Translucent Nungu',
    unit: 'Piece',
    baseCost: 12,
    supplierPrice: 12,
    salesPrice: 20,
    mrp: 25,
    description: 'Farm-fresh translucent nungu pods harvested at dawn for instant natural hydration.'
  }
];

export const buildDefaultPalmCatalogProducts = () =>
  PALM_PRODUCTS_MASTER.map((item) => ({
    ...item,
    scenario: 'Scenario A',
    sellerName: 'Velaan Bay FPO',
    supplierId: 'SUP-001',
    commissionOrMargin: item.salesPrice - item.baseCost,
    availableQuantity: 100,
    totalStock: 100,
    lockedQuantity: 0,
    soldQuantity: 0,
    fpoTag: true,
    giTag: true,
    giCertificate: 'GI-AUTH-TN-2026',
    status: 'Published',
    pickupAddress: 'Udangudi Palmyra Hub, Thoothukudi',
    rating: 4.9,
    reviewsCount: 18
  }));

export const CATEGORY_EXTRA_PRODUCTS = {
  'Natural Sweeteners': [
    { name: 'Palm Candy', category: 'Natural Sweeteners', variety: 'Sun-Crystallized Panangarkandu', unit: 'KG', baseCost: 360, salesPrice: 450, mrp: 520, description: 'Natural unrefined palm crystal sweetener.' },
    { name: 'Palm Jaggery Powder', category: 'Natural Sweeteners', variety: 'Fine Granulated', unit: 'KG', baseCost: 260, salesPrice: 340, mrp: 400, description: 'Granulated natural palm jaggery powder.' },
    { name: 'Wild Forest Multiflora Honey', category: 'Natural Sweeteners', variety: 'Raw Western Ghats', unit: 'KG', baseCost: 360, salesPrice: 460, mrp: 540, description: 'Unheated raw forest honey.' }
  ],
  'Fresh Fruits': [
    { name: 'Ice Apple', category: 'Fresh Fruits', variety: 'Tender 3-Eye Nungu', unit: 'Piece', baseCost: 12, salesPrice: 20, mrp: 25, description: 'Fresh farm-harvested tender nungu.' },
    { name: 'Palmyra Fruit', category: 'Fresh Fruits', variety: 'Ripe Panampazham', unit: 'Piece', baseCost: 25, salesPrice: 35, mrp: 45, description: 'Aromatic sun-ripened palmyra fruit.' },
    { name: 'Theni Red Banana (Sevvazhai)', category: 'Fresh Fruits', variety: 'Orchard Ripened', unit: 'KG', baseCost: 65, salesPrice: 85, mrp: 105, description: 'Traditional nutrient-dense red bananas.' }
  ],
  'Coconut': [
    { name: 'Pollachi GI Sweet Tender Coconut', category: 'Coconut', variety: 'Chowghat Orange Dwarf', unit: 'Piece', baseCost: 40, salesPrice: 50, mrp: 65, description: 'Sweet Pollachi tender coconut.' },
    { name: 'Cold-Pressed Virgin Coconut Oil', category: 'Coconut', variety: 'Marachekku Wood-Pressed', unit: 'Litre', baseCost: 240, salesPrice: 310, mrp: 370, description: 'Virgin cold-pressed coconut oil.' }
  ],
  'Coconut & Cold Pressed Oils': [
    { name: 'Pollachi GI Sweet Tender Coconut', category: 'Coconut & Cold Pressed Oils', variety: 'Chowghat Orange Dwarf', unit: 'Piece', baseCost: 40, salesPrice: 50, mrp: 65, description: 'Sweet Pollachi tender coconut.' },
    { name: 'Cold-Pressed Virgin Coconut Oil', category: 'Coconut & Cold Pressed Oils', variety: 'Marachekku Wood-Pressed', unit: 'Litre', baseCost: 240, salesPrice: 310, mrp: 370, description: 'Virgin cold-pressed coconut oil.' }
  ],
  'Spices': [
    { name: 'Erode GI Cured Turmeric Finger', category: 'Spices', variety: 'High Curcumin 4.8%+', unit: 'KG', baseCost: 145, salesPrice: 185, mrp: 220, description: 'GI certified Erode cured turmeric fingers.' }
  ],
  'Organic Spices & Herbs': [
    { name: 'Erode GI Cured Turmeric Finger', category: 'Organic Spices & Herbs', variety: 'High Curcumin 4.8%+', unit: 'KG', baseCost: 145, salesPrice: 185, mrp: 220, description: 'GI certified Erode cured turmeric fingers.' }
  ],
  'Millets': [
    { name: 'Heritage Kambu (Pearl Millet)', category: 'Millets', variety: 'Desi Chettinad Country', unit: 'KG', baseCost: 45, salesPrice: 65, mrp: 80, description: 'Unpolished dryland pearl millet.' }
  ],
  'Processed Agriculture': [
    { name: 'Palm Jaggery Syrup', category: 'Processed Agriculture', variety: 'Concentrated Karupatti', unit: 'Litre', baseCost: 190, salesPrice: 260, mrp: 310, description: 'Pure clarified palm jaggery syrup.' },
    { name: 'Cold-Pressed Virgin Coconut Oil', category: 'Processed Agriculture', variety: 'Wood-Pressed', unit: 'Litre', baseCost: 240, salesPrice: 310, mrp: 370, description: 'Traditional virgin coconut oil.' }
  ]
};

export const getProductsForCategory = (category, existingProducts = []) => {
  const cat = (category || 'Palmyra Products').trim();
  const isPalmCat = cat === 'Palmyra Products' || cat === 'Palm Products';
  const baseList = isPalmCat
    ? PALM_PRODUCTS_MASTER
    : (CATEGORY_EXTRA_PRODUCTS[cat] || PALM_PRODUCTS_MASTER);

  const fromExisting = (existingProducts || []).filter(
    p => p?.name && (!cat || p.category === cat)
  );

  const seen = new Set();
  const combined = [];
  [...baseList, ...fromExisting].forEach(item => {
    if (!seen.has(item.name)) {
      seen.add(item.name);
      combined.push(item);
    }
  });
  return combined;
};

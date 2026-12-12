// Product Catalogue Master — the single source of truth for products.
//
// Rules:
//  * Products are created, renamed, re-priced and removed ONLY from the
//    Product Catalogue page (/agent/product-details).
//  * Every other page (Supply Proposal, Inventory, Pricing, Orders, Buyer Portal …)
//    only *selects* products from this catalogue and reads its Selling Price / MRP.
//  * A product name can exist only once (case / spacing insensitive).

import { AUTHENTIC_PRODUCE_IMAGES } from '../utils/produceImageResolver';

export const PRODUCT_CATEGORY_DETAILS = [
  { id: 'cat-palmyra', name: 'Palmyra Products', icon: '🌴', desc: 'Udangudi karupatti, palm candy & fresh nungu' },
  { id: 'cat-sweeteners', name: 'Natural Sweeteners', icon: '🍯', desc: 'Neera syrup and unrefined natural sweeteners' },
  { id: 'cat-coconut', name: 'Coconut & Cold Pressed Oils', icon: '🥥', desc: 'Pollachi tender coconut & wood-pressed oils' },
  { id: 'cat-spices', name: 'Organic Spices & Herbs', icon: '🌿', desc: 'Erode turmeric, hill garlic & native spices' },
  { id: 'cat-millets', name: 'Millets & Grains', icon: '🌾', desc: 'Unpolished dryland millets and heritage grains' },
  { id: 'cat-fruits', name: 'Fresh Fruits & Produce', icon: '🍌', desc: 'Naturally ripened native fruits' },
  { id: 'cat-crafts', name: 'Handicrafts & Eco-Pack', icon: '🧺', desc: 'Handwoven palm-leaf baskets & eco packaging' }
];

export const PRODUCT_CATEGORIES = PRODUCT_CATEGORY_DETAILS.map(c => c.name);

export const PRODUCT_UNITS = ['KG', 'Piece', 'Litre', 'Box', 'Set', 'Dozen'];

// ---------------------------------------------------------------------------
// Name helpers & duplicate protection
// ---------------------------------------------------------------------------

export const normalizeProductName = (name = '') =>
  String(name).trim().replace(/\s+/g, ' ').toLowerCase();

export const cleanProductName = (name = '') => String(name).trim().replace(/\s+/g, ' ');

/** Returns the existing catalogue product with the same name (ignoring `excludeId`), or null. */
export const findDuplicateProduct = (products = [], name = '', excludeId = null) => {
  const key = normalizeProductName(name);
  if (!key) return null;
  return (products || []).find(
    p => p && p.id !== excludeId && normalizeProductName(p.name) === key
  ) || null;
};

/** MRP is only meaningful when it is above the selling price. */
export const getEffectiveMrp = (product = {}) => {
  const price = Number(product.salesPrice ?? product.price ?? 0);
  const mrp = Number(product.mrp) || 0;
  return mrp > price ? mrp : 0;
};

// ---------------------------------------------------------------------------
// Demo seed — catalogue + supplier offers + inventory, all linked by product id
// ---------------------------------------------------------------------------

const FPO_SELLER = 'Velaan Bay FPO';
const FPO_WAREHOUSE = 'Velaan Bay Central Warehouse, Udumalpet';

// Supplier ids refer to initialSuppliers in shared/data/initialData.js
const SUPPLIER_DIRECTORY = {
  'SUP-001': { name: 'C. Shanmugasundaram', location: 'Survey No. 44/2A, Alangulam, Tenkasi', gi: true },
  'SUP-002': { name: 'V. Thangavel', location: 'SF 112/1B, Negamam, Pollachi Taluk', gi: true },
  'SUP-003': { name: 'P. Chellammal', location: 'SF 89/3, Anaicut, Vellore', gi: false },
  'SUP-004': { name: 'S. Arumugam', location: 'SF 204/1A, Chinnamanur, Theni', gi: false }
};

const SEED = [
  {
    id: 'CAT-001', name: 'Udangudi Palm Jaggery (Karupatti)', category: 'Palmyra Products', unit: 'KG',
    salesPrice: 380, mrp: 450, image: AUTHENTIC_PRODUCE_IMAGES.KARUPATTI, giTag: true,
    description: 'GI-tagged Udangudi karupatti boiled in wood-fired pans from fresh neera. No chemicals or sugar added.',
    supply: { supplierId: 'SUP-001', scenario: 'Scenario A', variety: 'Traditional Block', cost: 320, qty: 500, locked: 50, harvestDate: '2026-11-18' }
  },
  {
    id: 'CAT-002', name: 'Palm Sugar Candy (Panangarkandu)', category: 'Palmyra Products', unit: 'KG',
    salesPrice: 480, mrp: 560, image: AUTHENTIC_PRODUCE_IMAGES.PANANGARKANDU, giTag: true,
    description: 'Slow sun-crystallised palm sugar candy, valued in Siddha remedies for cough and sore throat.',
    supply: { supplierId: 'SUP-001', scenario: 'Scenario A', variety: 'Crystal Grade', cost: 410, qty: 300, locked: 0, harvestDate: '2026-11-12' }
  },
  {
    id: 'CAT-003', name: 'Palmyra Ice Apple (Nungu)', category: 'Palmyra Products', unit: 'Piece', shippingWeightKg: 0.25,
    salesPrice: 15, mrp: 20, image: AUTHENTIC_PRODUCE_IMAGES.NUNGU, giTag: false,
    description: 'Tender 3-eye nungu harvested at dawn and delivered in insulated crates.',
    supply: { supplierId: 'SUP-001', scenario: 'Scenario A', variety: 'Tender 3-Eye', cost: 11, qty: 400, locked: 0, harvestDate: '2026-12-05' }
  },
  {
    id: 'CAT-004', name: 'Palm Neera Syrup', category: 'Natural Sweeteners', unit: 'Litre', shippingWeightKg: 1.3,
    salesPrice: 260, mrp: 310, image: AUTHENTIC_PRODUCE_IMAGES.NEERA_SYRUP, giTag: false,
    description: 'Clarified, slow-reduced palm neera syrup for beverages, sweets and health mixes.',
    supply: { supplierId: 'SUP-001', scenario: 'Scenario B', variety: 'Concentrated', cost: 200, qty: 150, locked: 0, harvestDate: '2026-11-25' }
  },
  {
    id: 'CAT-005', name: 'Pollachi Tender Coconut', category: 'Coconut & Cold Pressed Oils', unit: 'Piece', shippingWeightKg: 1.5,
    salesPrice: 50, mrp: 65, image: AUTHENTIC_PRODUCE_IMAGES.TENDER_COCONUT, giTag: true,
    description: 'Pollachi GI tender coconut with 450–550 ml of naturally sweet water.',
    supply: { supplierId: 'SUP-002', scenario: 'Scenario B', variety: 'Chowghat Orange Dwarf', cost: 40, qty: 700, locked: 0, harvestDate: '2026-12-02' }
  },
  {
    id: 'CAT-006', name: 'Cold-Pressed Virgin Coconut Oil', category: 'Coconut & Cold Pressed Oils', unit: 'Litre', shippingWeightKg: 1,
    salesPrice: 320, mrp: 380, image: AUTHENTIC_PRODUCE_IMAGES.COCONUT_OIL, giTag: false,
    description: 'Marachekku wood-pressed virgin coconut oil, unrefined and unbleached.',
    supply: { supplierId: 'SUP-002', scenario: 'Scenario B', variety: 'Wood-Pressed', cost: 250, qty: 200, locked: 0, harvestDate: '2026-11-20' }
  },
  {
    id: 'CAT-007', name: 'Erode Finger Turmeric', category: 'Organic Spices & Herbs', unit: 'KG',
    salesPrice: 195, mrp: 240, image: AUTHENTIC_PRODUCE_IMAGES.TURMERIC, giTag: false,
    description: 'Sun-dried, unpolished finger turmeric with curcumin above 4.8%.',
    supply: { supplierId: 'SUP-003', scenario: 'Scenario B', variety: 'High Curcumin', cost: 160, qty: 800, locked: 0, harvestDate: '2026-10-28' }
  },
  {
    id: 'CAT-008', name: 'Kodaikanal Hill Garlic', category: 'Organic Spices & Herbs', unit: 'KG',
    salesPrice: 280, mrp: 340, image: AUTHENTIC_PRODUCE_IMAGES.GARLIC, giTag: false,
    description: 'Pungent hill garlic (Malai Poondu) with high allicin content.',
    supply: { supplierId: 'SUP-003', scenario: 'Scenario A', variety: 'Single Clove Grade', cost: 230, qty: 250, locked: 0, harvestDate: '2026-11-15' }
  },
  {
    id: 'CAT-009', name: 'Theni Red Banana (Sevvazhai)', category: 'Fresh Fruits & Produce', unit: 'KG',
    salesPrice: 85, mrp: 100, image: AUTHENTIC_PRODUCE_IMAGES.RED_BANANA, giTag: false,
    description: 'Naturally ripened native red bananas rich in potassium and beta-carotene.',
    supply: { supplierId: 'SUP-004', scenario: 'Scenario A', variety: 'Orchard Ripened', cost: 65, qty: 600, locked: 0, harvestDate: '2026-12-04' }
  },
  {
    id: 'CAT-010', name: 'Pearl Millet (Kambu)', category: 'Millets & Grains', unit: 'KG',
    salesPrice: 70, mrp: 85, image: AUTHENTIC_PRODUCE_IMAGES.MILLETS, giTag: false,
    description: 'Unpolished dryland pearl millet, cleaned and stone-sorted.',
    supply: { supplierId: 'SUP-004', scenario: 'Scenario B', variety: 'Desi Country', cost: 52, qty: 900, locked: 0, harvestDate: '2026-10-30' }
  },
  {
    id: 'CAT-011', name: 'Palm Leaf Storage Basket (Set of 3)', category: 'Handicrafts & Eco-Pack', unit: 'Set', shippingWeightKg: 0.8,
    salesPrice: 350, mrp: 440, image: AUTHENTIC_PRODUCE_IMAGES.PALM_BASKET, giTag: false,
    description: 'Handwoven sun-cured palmyra frond baskets made by rural artisan groups.',
    supply: { supplierId: 'SUP-001', scenario: 'Scenario B', variety: 'Handwoven', cost: 280, qty: 120, locked: 0, harvestDate: '2026-11-08' }
  }
];

const supplyOf = (item) => {
  const s = item.supply;
  const sup = SUPPLIER_DIRECTORY[s.supplierId];
  const isA = s.scenario === 'Scenario A';
  return { s, sup, isA, available: s.qty - s.locked };
};

export const buildSeedCatalogueProducts = () =>
  SEED.map((item) => {
    const { s, sup, isA, available } = supplyOf(item);
    return {
      id: item.id,
      name: item.name,
      category: item.category,
      variety: s.variety,
      unit: item.unit,
      shippingWeightKg: item.shippingWeightKg ?? null,
      salesPrice: item.salesPrice,
      price: item.salesPrice,
      mrp: item.mrp,
      image: item.image,
      images: [item.image],
      isCustomImage: true,
      description: item.description,
      scenario: s.scenario,
      supplierId: s.supplierId,
      supplierName: sup.name,
      sellerName: isA ? sup.name : FPO_SELLER,
      supplierPrice: isA ? s.cost : undefined,
      agreedSupplierPrice: isA ? s.cost : undefined,
      purchasePrice: isA ? undefined : s.cost,
      commissionOrMargin: item.salesPrice - s.cost,
      availableQuantity: available,
      lockedQuantity: s.locked,
      soldQuantity: 0,
      totalStock: s.qty,
      totalQuantity: s.qty,
      minOrderQty: 1,
      pickupAddress: isA ? sup.location : FPO_WAREHOUSE,
      fpoTag: true,
      giTag: item.giTag,
      giCertificate: item.giTag ? 'GI-AUTH-TN-2026' : '',
      giDetails: item.giTag ? 'Registered Tamil Nadu GI Produce' : '',
      status: 'Published',
      qcGrade: 'Grade A',
      harvestDate: s.harvestDate,
      rating: 4.8,
      reviewsCount: 12,
      createdAt: '2026-11-01T09:00:00.000Z'
    };
  });

export const buildSeedOffers = () =>
  SEED.map((item, i) => {
    const { s, sup } = supplyOf(item);
    return {
      id: `OFF-2026-${String(101 + i)}`,
      productId: item.id,
      supplierId: s.supplierId,
      supplierName: sup.name,
      productName: item.name,
      category: item.category,
      variety: s.variety,
      scenario: s.scenario,
      quantity: s.qty,
      unit: item.unit,
      supplierExpectedPrice: s.cost,
      negotiatedPrice: s.cost,
      agreedPrice: s.cost,
      salesPrice: item.salesPrice,
      commissionOrMargin: item.salesPrice - s.cost,
      expectedQuality: 'Grade A',
      harvestDate: s.harvestDate,
      farmLocation: sup.location,
      giEligible: sup.gi && item.giTag,
      status: 'Added to Inventory',
      qcStatus: 'Bypassed (Direct to Inventory)',
      createdAt: `${s.harvestDate}T10:00:00.000Z`
    };
  });

export const buildSeedInventory = () =>
  SEED.map((item, i) => {
    const { s, sup, isA, available } = supplyOf(item);
    const base = {
      id: `${isA ? 'INV-SUP' : 'INV-FPO'}-${String(i + 1).padStart(3, '0')}`,
      productId: item.id,
      productName: item.name,
      offerId: `OFF-2026-${String(101 + i)}`,
      scenario: s.scenario,
      supplierId: s.supplierId,
      supplierName: sup.name,
      totalStock: s.qty,
      availableQuantity: available,
      lockedQuantity: s.locked,
      soldQuantity: 0,
      unit: item.unit,
      stockStatus: 'In Stock',
      lastUpdated: s.harvestDate
    };
    return isA
      ? { ...base, location: sup.location, agreedSupplierPrice: s.cost, qcAcceptedQuantity: s.qty, ownership: 'Supplier', supplierLockStatus: 'Confirmed Locked (F05)' }
      : { ...base, fpoWarehouse: FPO_WAREHOUSE, purchasePrice: s.cost, acceptedQuantity: s.qty, rejectedQuantity: 0, ownership: 'FPO' };
  });

// Inventory lots are the single source of truth for stock.
//
// One catalogue product can hold several supply lots:
//   - Scenario A lots: stock stays at the supplier's site (commission model).
//   - Scenario B lots: stock is owned by the FPO and sits in the FPO warehouse.
//
// The product's own stock figures and its buyer-facing scenario are derived from
// its lots, so the Agent Inventory Matrix and the Buyer Portal always agree.
//
// Buyer Portal listing rules:
//   - Scenario B (FPO warehouse) products are ALWAYS listed. At zero stock they show
//     "Out of Stock" with ordering blocked and a "Notify Me" button (B-P3 / C12).
//   - Scenario A (supplier site) products are listed only while stock is available
//     (A-P3 / D09).

export const SCENARIO_A = 'Scenario A';
export const SCENARIO_B = 'Scenario B';

const num = (v) => Math.max(0, Number(v) || 0);

export const isScenarioB = (scenario) => scenario === SCENARIO_B || scenario === 'B';

export const lotStockStatus = (lot) => {
  if (num(lot.availableQuantity) > 0) return 'In Stock';
  if (num(lot.lockedQuantity) > 0) return 'Stock Locked';
  return 'Out of Stock';
};

const withStatus = (lot) => ({
  ...lot,
  stockStatus: lotStockStatus(lot),
  lastUpdated: new Date().toISOString().split('T')[0]
});

const sameScenario = (a, b) => isScenarioB(a) === isScenarioB(b);

// ---------------------------------------------------------------------------
// Buyer listing ids
//   Scenario B (FPO warehouse), per selling price -> "<catalogueId>--B--<priceKey>"
//       priceKey = "std" for batches selling at the catalogue price, else the price.
//   Scenario B, every batch sold out               -> "<catalogueId>" (Notify Me card)
//   Scenario A (per supplier site)                 -> "<catalogueId>--A--<supplierKey>"
// ---------------------------------------------------------------------------
export const SCENARIO_A_LISTING_SUFFIX = '--A';
export const SCENARIO_B_LISTING_SUFFIX = '--B';
export const STANDARD_PRICE_KEY = 'std';

// A Scenario B batch may carry its own selling price (lot.salesPrice). Batches
// without one sell at the catalogue Selling Price.
export const lotSellingPrice = (lot, catalogueSalesPrice) =>
  Number(lot?.salesPrice) > 0 ? Number(lot.salesPrice) : Number(catalogueSalesPrice) || 0;

export const lotPriceKey = (lot, catalogueSalesPrice) => {
  const own = Number(lot?.salesPrice);
  if (!(own > 0)) return STANDARD_PRICE_KEY;
  if (catalogueSalesPrice !== undefined && own === Number(catalogueSalesPrice)) return STANDARD_PRICE_KEY;
  return String(own);
};

export const supplierKeyOf = (lot) =>
  String(lot?.supplierId || lot?.supplierName || 'supplier').replace(/[^A-Za-z0-9_]/g, '_');

export const parseListingId = (listingId) => {
  const id = String(listingId ?? '');
  const bIdx = id.indexOf(`${SCENARIO_B_LISTING_SUFFIX}--`);
  if (bIdx !== -1) {
    return {
      catalogueId: id.slice(0, bIdx),
      scenario: SCENARIO_B,
      supplierKey: null,
      priceKey: id.slice(bIdx + SCENARIO_B_LISTING_SUFFIX.length + 2) || null
    };
  }
  const idx = id.indexOf(SCENARIO_A_LISTING_SUFFIX);
  if (idx === -1) return { catalogueId: listingId, scenario: null, supplierKey: null, priceKey: null };
  const rest = id.slice(idx + SCENARIO_A_LISTING_SUFFIX.length);
  return {
    catalogueId: id.slice(0, idx),
    scenario: SCENARIO_A,
    supplierKey: rest.startsWith('--') ? rest.slice(2) : null,
    priceKey: null
  };
};

export const catalogueIdOf = (listingId) => parseListingId(listingId).catalogueId;

// Lot preference for an order line: `pref` is a scenario string, or
// { scenario, listingId } — the listing the buyer ordered from (a specific
// Scenario A supplier, or the Scenario B warehouse card). Matching lots are used
// first; other lots are only touched if those cannot cover the quantity (buyer
// orders are validated against their listing's own stock, so they stay within it).
// Manually locked lots (toggle lock) go last when releasing/consuming so an order
// never eats into a deliberate warehouse hold.
const orderLots = (lots, pref, deprioritiseManualLock = false) => {
  const p = typeof pref === 'string' ? { scenario: pref } : (pref || {});
  const parsed = p.listingId ? parseListingId(p.listingId) : {};
  const scenario = p.scenario || parsed.scenario;
  const supplierKey = parsed.supplierKey;
  const priceKey = parsed.priceKey;
  const rank = (lot) => {
    if (scenario && !sameScenario(lot.scenario, scenario)) return 2;
    if (supplierKey && supplierKeyOf(lot) !== supplierKey) return 1;
    if (priceKey && lotPriceKey(lot, p.catalogueSalesPrice) !== priceKey) return 1;
    return 0;
  };
  return [...lots].sort((a, b) => {
    const r = rank(a) - rank(b);
    if (r !== 0) return r;
    if (deprioritiseManualLock && Boolean(a.isLocked) !== Boolean(b.isLocked)) return a.isLocked ? 1 : -1;
    return 0;
  });
};

// Applies `fn(lot, remaining) => takenQty` across a product's lots in priority order.
const distribute = (inventory, productId, qty, order, fn) => {
  let remaining = num(qty);
  const targets = order(inventory.filter(l => l.productId === productId));
  const updates = new Map();
  for (const lot of targets) {
    if (remaining <= 0) break;
    const { taken, next } = fn(lot, remaining);
    if (taken > 0) {
      remaining -= taken;
      updates.set(lot.id, withStatus(next));
    }
  }
  return inventory.map(l => updates.get(l.id) || l);
};

// Order placed: move available -> locked.
export const lockLotStock = (inventory, productId, qty, preferScenario) =>
  distribute(inventory, productId, qty, lots => orderLots(lots, preferScenario), (lot, remaining) => {
    const taken = Math.min(num(lot.availableQuantity), remaining);
    return {
      taken,
      next: {
        ...lot,
        availableQuantity: num(lot.availableQuantity) - taken,
        lockedQuantity: num(lot.lockedQuantity) + taken
      }
    };
  });

// Order cancelled: move locked -> available.
export const releaseLotStock = (inventory, productId, qty, preferScenario) =>
  distribute(inventory, productId, qty, lots => orderLots(lots, preferScenario, true), (lot, remaining) => {
    const taken = Math.min(num(lot.lockedQuantity), remaining);
    const locked = num(lot.lockedQuantity) - taken;
    return {
      taken,
      next: {
        ...lot,
        lockedQuantity: locked,
        availableQuantity: num(lot.availableQuantity) + taken,
        isLocked: lot.isLocked && locked > 0
      }
    };
  });

// Order fulfilled: locked stock leaves the warehouse / supplier site as sold.
export const consumeLotStock = (inventory, productId, qty, preferScenario) =>
  distribute(inventory, productId, qty, lots => orderLots(lots, preferScenario, true), (lot, remaining) => {
    const taken = Math.min(num(lot.lockedQuantity), remaining);
    const locked = num(lot.lockedQuantity) - taken;
    return {
      taken,
      next: {
        ...lot,
        lockedQuantity: locked,
        soldQuantity: num(lot.soldQuantity) + taken,
        totalStock: Math.max(0, num(lot.totalStock) - taken),
        isLocked: lot.isLocked && locked > 0
      }
    };
  });

// Restock into the product's latest FPO warehouse lot (Scenario B).
// Returns { inventory, lot, created } — creates a new warehouse lot when none exists.
export const restockWarehouseLot = (inventory, product, qty, { fpoWarehouse, notes = '' } = {}) => {
  const addQty = num(qty);
  const existing = inventory.find(l => l.productId === product.id && isScenarioB(l.scenario));
  const now = new Date().toISOString();

  if (existing) {
    const next = withStatus({
      ...existing,
      availableQuantity: num(existing.availableQuantity) + addQty,
      totalStock: num(existing.totalStock) + addQty,
      acceptedQuantity: num(existing.acceptedQuantity) + addQty,
      restockHistory: [{ quantity: addQty, notes, time: now }, ...(existing.restockHistory || [])]
    });
    return { inventory: inventory.map(l => (l.id === existing.id ? next : l)), lot: next, created: false };
  }

  const lot = withStatus({
    id: `INV-FPO-${Date.now()}`,
    productId: product.id,
    productName: product.name,
    scenario: SCENARIO_B,
    supplierId: product.supplierId || '',
    supplierName: product.supplierName || '',
    fpoWarehouse: fpoWarehouse || product.pickupAddress || 'Velaan Bay Central Hub, Udumalpet',
    purchasePrice: Number(product.purchasePrice ?? product.supplierPrice ?? 0),
    acceptedQuantity: addQty,
    rejectedQuantity: 0,
    totalStock: addQty,
    availableQuantity: addQty,
    lockedQuantity: 0,
    soldQuantity: 0,
    unit: product.unit || 'KG',
    ownership: 'FPO',
    restockHistory: [{ quantity: addQty, notes, time: now }],
    createdAt: now
  });
  return { inventory: [lot, ...inventory], lot, created: true };
};

// Which scenario the buyer sees for a product, based on its lots.
//  - FPO warehouse stock available            -> Scenario B
//  - only supplier-site stock available       -> Scenario A
//  - no stock, but product has a warehouse lot -> Scenario B (stays listed, Notify Me)
//  - no stock, supplier-site lots only         -> Scenario A (hidden from listings)
export const deriveListingScenario = (product, lots) => {
  if (!lots || lots.length === 0) return product.scenario || SCENARIO_A;
  const inStock = lots.filter(l => num(l.availableQuantity) > 0);
  if (inStock.some(l => isScenarioB(l.scenario))) return SCENARIO_B;
  if (inStock.length > 0) return SCENARIO_A;
  return lots.some(l => isScenarioB(l.scenario)) ? SCENARIO_B : SCENARIO_A;
};

// Product stock figures + listing identity derived from its lots.
// Products with no lots keep their catalogue values untouched.
export const deriveProductFromLots = (product, lots, fpoName = 'Velaan Bay FPO') => {
  if (!product || !lots || lots.length === 0) return product;
  const scenario = deriveListingScenario(product, lots);
  const sum = (key) => lots.reduce((acc, l) => acc + num(l[key]), 0);
  const supplierLot =
    lots.find(l => !isScenarioB(l.scenario) && num(l.availableQuantity) > 0) ||
    lots.find(l => !isScenarioB(l.scenario));
  const total = sum('totalStock');

  return {
    ...product,
    scenario,
    sellerName: isScenarioB(scenario)
      ? fpoName
      : (supplierLot?.supplierName || product.sellerName || product.supplierName),
    availableQuantity: sum('availableQuantity'),
    lockedQuantity: sum('lockedQuantity'),
    soldQuantity: sum('soldQuantity'),
    totalStock: total,
    totalQuantity: total,
    hasWarehouseLot: lots.some(l => isScenarioB(l.scenario))
  };
};

// ---------------------------------------------------------------------------
// Buyer Portal listings:
//   - Scenario B (FPO warehouse): one listing PER SELLING PRICE. The product is ALWAYS
//     listed — when every batch is sold out one Out of Stock + Notify Me card remains.
//   - Scenario A: one listing PER SUPPLIER ("<catalogueId>--A--<supplierKey>"), each
//     listed only while that supplier's site has available stock.
// Every listing carries `catalogueId` so orders / Notify Me map back to the product.
// ---------------------------------------------------------------------------

const listingFromLots = (product, lots, scenario, id, fpoName) => {
  const sum = (key) => lots.reduce((acc, l) => acc + num(l[key]), 0);
  const b = isScenarioB(scenario);
  const sourceLot = lots.find(l => num(l.availableQuantity) > 0) || lots[0];
  const total = sum('totalStock');
  // Cost basis of this listing comes from its own lot (supplier price vs FPO purchase price).
  const cost = Number(b ? sourceLot?.purchasePrice : sourceLot?.agreedSupplierPrice);
  const catalogueSalesPrice = Number(product.salesPrice ?? product.price ?? 0);
  // Scenario B batches can sell at their own price; the card shows that price.
  const salesPrice = b ? lotSellingPrice(sourceLot, catalogueSalesPrice) : catalogueSalesPrice;
  const costFields = cost > 0
    ? {
        agreedSupplierPrice: b ? undefined : cost,
        supplierPrice: b ? undefined : cost,
        purchasePrice: b ? cost : undefined,
        commissionOrMargin: salesPrice - cost
      }
    : {};
  return {
    ...product,
    ...costFields,
    salesPrice,
    price: salesPrice,
    catalogueSalesPrice,
    id,
    catalogueId: product.id,
    scenario,
    sellerName: b ? (fpoName || 'Velaan Bay FPO') : (sourceLot?.supplierName || product.sellerName || product.supplierName),
    supplierId: b ? product.supplierId : (sourceLot?.supplierId || product.supplierId),
    supplierName: b ? product.supplierName : (sourceLot?.supplierName || product.supplierName),
    pickupAddress: b
      ? (sourceLot?.fpoWarehouse || product.pickupAddress)
      : (sourceLot?.location || product.pickupAddress),
    availableQuantity: sum('availableQuantity'),
    lockedQuantity: sum('lockedQuantity'),
    soldQuantity: sum('soldQuantity'),
    totalStock: total,
    totalQuantity: total
  };
};

// GI on the Buyer Portal: FPO warehouse (Scenario B) produce is GI Certified by
// default — in stock or out of stock. A tag suspended after a valid complaint
// (F15 / C11, `tagRemovedReason`) is respected until the tags are restored.
export const isGiCertifiedListing = (product) =>
  Boolean(product?.giTag) || (!product?.tagRemovedReason && isScenarioB(product?.scenario));

export const buildBuyerListings = (products, inventory, fpoName) =>
  buildRawBuyerListings(products, inventory, fpoName).map(l => ({ ...l, giTag: isGiCertifiedListing(l) }));

const buildRawBuyerListings = (products, inventory, fpoName) => {
  if (!Array.isArray(products)) return [];
  const byProduct = new Map();
  (Array.isArray(inventory) ? inventory : []).forEach(l => {
    if (!l?.productId) return;
    if (!byProduct.has(l.productId)) byProduct.set(l.productId, []);
    byProduct.get(l.productId).push(l);
  });
  const listings = [];
  products.forEach(p => {
    if (!p) return;
    const lots = byProduct.get(p.id) || [];
    if (lots.length === 0) {
      // Catalogue-only product: its own scenario & stock decide visibility.
      listings.push({ ...p, catalogueId: p.id });
      return;
    }
    const bLots = lots.filter(l => isScenarioB(l.scenario));
    const aLots = lots.filter(l => !isScenarioB(l.scenario));
    if (bLots.length) {
      // Scenario B: one card per selling price. Sold-out price groups stay resolvable
      // (cart / detail) but are hidden while another batch is live; when every batch
      // is sold out a single Out of Stock + Notify Me card remains (catalogue id).
      const catalogueSalesPrice = Number(p.salesPrice ?? p.price ?? 0);
      const byPrice = new Map();
      bLots.forEach(l => {
        const key = lotPriceKey(l, catalogueSalesPrice);
        if (!byPrice.has(key)) byPrice.set(key, []);
        byPrice.get(key).push(l);
      });
      const groups = [...byPrice.entries()].map(([key, groupLots]) =>
        listingFromLots(p, groupLots, SCENARIO_B, `${p.id}${SCENARIO_B_LISTING_SUFFIX}--${key}`, fpoName)
      );
      const anyLive = groups.some(g => num(g.availableQuantity) > 0);
      groups.forEach(g => listings.push(num(g.availableQuantity) > 0 ? g : { ...g, hiddenFromListing: true }));
      if (!anyLive) {
        listings.push({ ...listingFromLots(p, bLots, SCENARIO_B, p.id, fpoName), salesPrice: catalogueSalesPrice, price: catalogueSalesPrice });
      }
    }
    // Scenario A: one card per supplier — each supplier's site stock is separate.
    const bySupplier = new Map();
    aLots.forEach(l => {
      const key = supplierKeyOf(l);
      if (!bySupplier.has(key)) bySupplier.set(key, []);
      bySupplier.get(key).push(l);
    });
    bySupplier.forEach((supplierLots, key) => {
      listings.push(listingFromLots(p, supplierLots, SCENARIO_A, `${p.id}${SCENARIO_A_LISTING_SUFFIX}--${key}`, fpoName));
    });
  });
  return listings;
};

// The listing id a lot feeds on the Buyer Portal (used by the Inventory Matrix).
export const listingIdForLot = (lot, product) => {
  if (!lot) return null;
  if (isScenarioB(lot.scenario)) {
    const catPrice = Number(product?.salesPrice ?? product?.price ?? 0);
    return `${lot.productId}${SCENARIO_B_LISTING_SUFFIX}--${lotPriceKey(lot, catPrice)}`;
  }
  return `${lot.productId}${SCENARIO_A_LISTING_SUFFIX}--${supplierKeyOf(lot)}`;
};

// Re-derives every product that has lots (read-time; nothing is persisted).
export const applyLotsToProducts = (products, inventory, fpoName) => {
  if (!Array.isArray(products)) return [];
  if (!Array.isArray(inventory) || inventory.length === 0) return products;
  const byProduct = new Map();
  inventory.forEach(l => {
    if (!l?.productId) return;
    if (!byProduct.has(l.productId)) byProduct.set(l.productId, []);
    byProduct.get(l.productId).push(l);
  });
  return products.map(p => (byProduct.has(p.id) ? deriveProductFromLots(p, byProduct.get(p.id), fpoName) : p));
};

// Catalogue listing status (set in Pricing & Margins / Product Catalogue).
//   Published — live on the Buyer Portal (stock rules below still apply).
//   Hidden    — paused: was or can be live, temporarily off the Buyer Portal.
//   Draft     — not ready yet: never shown to buyers.
export const LISTING_STATUSES = ['Published', 'Hidden', 'Draft'];
export const LISTING_STATUS_INFO = {
  Published: { label: 'Published', hint: 'Live on the Buyer Portal', badge: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  Hidden: { label: 'Hidden', hint: 'Paused — not shown to buyers', badge: 'bg-amber-50 text-amber-800 border border-amber-200' },
  Draft: { label: 'Draft', hint: 'Not ready — not shown to buyers', badge: 'bg-slate-100 text-slate-600 border border-slate-200' }
};
// Older records used "Archived"; it behaves as Hidden.
export const normalizeListingStatus = (status) =>
  status === 'Archived' ? 'Hidden' : (LISTING_STATUSES.includes(status) ? status : 'Draft');
export const isPublished = (product) => normalizeListingStatus(product?.status) === 'Published';

// Buyer Portal visibility rule (shared by Shop, Home, cards, search).
export const isBuyerListable = (product) => {
  if (!product || product.hiddenFromListing) return false;
  if (product.status && !isPublished(product)) return false;
  if (isScenarioB(product.scenario)) return true;
  return num(product.availableQuantity) > 0;
};

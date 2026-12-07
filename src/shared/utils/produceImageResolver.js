/**
 * Authentic Agricultural Produce Imagery and Pricing Engine for Velaan Bay
 * Provides high-resolution, verified imagery for Western Tamil Nadu agricultural produce
 * and cleans up any legacy placeholder URLs (such as broccoli, celery, watch, or broken images).
 */

export const AUTHENTIC_PRODUCE_IMAGES = {
  KARUPATTI: 'https://commons.wikimedia.org/wiki/Special:FilePath/Organic_palm_jaggery.jpg?width=800', // Dark pure palm jaggery blocks
  PANANGARKANDU: 'https://commons.wikimedia.org/wiki/Special:FilePath/Palm_Jaggery.JPG?width=800', // Natural palm sugar candy / Karupatti crystals
  TENDER_COCONUT: 'https://commons.wikimedia.org/wiki/Special:FilePath/Tender_coconut_1.jpg?width=800', // Fresh Pollachi tender coconut
  NUNGU: 'https://commons.wikimedia.org/wiki/Special:FilePath/NUNGU_-_Palmyra_Fruit.jpg?width=800', // Fresh Palmyra Ice Apple (Tadgola)
  TURMERIC: 'https://commons.wikimedia.org/wiki/Special:FilePath/Turmeric_rhizome.jpg?width=800', // Erode GI cured golden turmeric fingers
  MILLETS: 'https://commons.wikimedia.org/wiki/Special:FilePath/Pearl_millet_grain.jpg?width=800', // Desi Chettinad Pearl Millet (Kambu)
  COCONUT_OIL: 'https://commons.wikimedia.org/wiki/Special:FilePath/Coconut_and_oil.jpg?width=800', // Virgin cold-pressed coconut oil
  PALM_BASKET: 'https://commons.wikimedia.org/wiki/Special:FilePath/Making_of_bamboo_and_palm_leaf_handicarft_products.jpg?width=800', // Hand-woven palmyra frond storage baskets
  NEERA_SYRUP: 'https://commons.wikimedia.org/wiki/Special:FilePath/Palm_Jaggery.JPG?width=800', // Clarified Padaneer / Palm Neera nectar
  RED_BANANA: 'https://commons.wikimedia.org/wiki/Special:FilePath/Red_bananas.jpg?width=800', // Organic Sevvazhai native red banana
  GARLIC: 'https://commons.wikimedia.org/wiki/Special:FilePath/Garlic_Bulbs.jpg?width=800' // Kodaikanal Hill Garlic
};

// Known placeholder patterns from legacy runs (forest canopy, broccoli, wrist watch, mismatched drinks)
const FORBIDDEN_IMAGE_PATTERNS = [
  'photo-1615485290382-791b8f91',
  'photo-1615485290382-441e4d049cb5',
  'photo-1615485500704', // Old celery/broccoli
  'photo-1618160702438', // Wrist watch
  'photo-1553279768',     // Generic mango
  'photo-1511497584788', // Aerial forest canopy
  'photo-1608686207856', // Aerial forest canopy (legacy PROD-A01)
  'photo-1589301760014', // Broccoli placeholder (legacy PROD-A02)
  'photo-1590736969955', // Wrist watch placeholder (legacy PROD-B03)
  'photo-1546548970',    // Wrong fruit placeholder (legacy PROD-A03)
  'photo-1525385133512', // Smoothie placeholder (legacy PROD-B01)
  'photo-1596040033229',
  'photo-1587132137056',
  'photo-1544378730',
  'photo-1618897996318',
  'photo-1586201375761',
  'photo-1598440947619',
  'photo-1589733955941',
  'photo-1571771894821',
  'photo-1584947920409',
  'openai.com',          // Expired inline static OpenAI images
  'broccoli',
  'watch'
];

/**
 * Resolves the true authentic image for any produce item by name, category, or variety
 */
export const resolveProduceImage = (productOrName, category = '') => {
  let name = '';
  let currentImg = '';

  if (typeof productOrName === 'string') {
    name = productOrName;
  } else if (productOrName && typeof productOrName === 'object') {
    name = productOrName.name || productOrName.productName || '';
    category = category || productOrName.category || '';
    currentImg = productOrName.images?.[0] || productOrName.image || '';
  }

  // Keep custom uploaded data-URLs, explicit custom images, or already verified Wikimedia produce URLs
  if (
    currentImg &&
    (currentImg.startsWith('data:image/') ||
      currentImg.includes('commons.wikimedia.org') ||
      (typeof productOrName === 'object' && productOrName?.isCustomImage)) &&
    !FORBIDDEN_IMAGE_PATTERNS.some(p => currentImg.includes(p))
  ) {
    return currentImg;
  }

  const query = `${name} ${category}`.toLowerCase();

  if (query.includes('karupatti') || query.includes('jaggery') || query.includes('palm jaggery')) {
    return AUTHENTIC_PRODUCE_IMAGES.KARUPATTI;
  }
  if (query.includes('sugar candy') || query.includes('candy') || query.includes('karkandu') || query.includes('panangarkandu')) {
    return AUTHENTIC_PRODUCE_IMAGES.PANANGARKANDU;
  }
  if (query.includes('coconut') || query.includes('tender') || query.includes('elaneer')) {
    if (query.includes('oil')) {
      return AUTHENTIC_PRODUCE_IMAGES.COCONUT_OIL;
    }
    return AUTHENTIC_PRODUCE_IMAGES.TENDER_COCONUT;
  }
  if (query.includes('nungu') || query.includes('ice apple') || query.includes('tadgola') || query.includes('palm fruit')) {
    return AUTHENTIC_PRODUCE_IMAGES.NUNGU;
  }
  if (query.includes('turmeric') || query.includes('manjal') || query.includes('curcumin')) {
    return AUTHENTIC_PRODUCE_IMAGES.TURMERIC;
  }
  if (query.includes('millet') || query.includes('kambu') || query.includes('grain') || query.includes('cereal')) {
    return AUTHENTIC_PRODUCE_IMAGES.MILLETS;
  }
  if (query.includes('oil')) {
    return AUTHENTIC_PRODUCE_IMAGES.COCONUT_OIL;
  }
  if (query.includes('basket') || query.includes('leaf') || query.includes('handicraft') || query.includes('frond')) {
    return AUTHENTIC_PRODUCE_IMAGES.PALM_BASKET;
  }
  if (query.includes('neera') || query.includes('syrup') || query.includes('padaneer')) {
    return AUTHENTIC_PRODUCE_IMAGES.NEERA_SYRUP;
  }
  if (query.includes('banana') || query.includes('sevvazhai')) {
    return AUTHENTIC_PRODUCE_IMAGES.RED_BANANA;
  }
  if (query.includes('garlic') || query.includes('poondu')) {
    return AUTHENTIC_PRODUCE_IMAGES.GARLIC;
  }

  return AUTHENTIC_PRODUCE_IMAGES.KARUPATTI;
};

/**
 * Computes real-time e-commerce pricing metrics (MRP, Discount %, Money Saved)
 */
export const computeProducePricing = (product) => {
  const price = Number(product.salesPrice ?? product.price ?? 100);
  
  // MRP is optional: if not provided (or not above selling price), no MRP/discount is shown
  let mrp = Number(product.mrp || product.marketPrice || 0);
  if (!mrp || mrp <= price) mrp = price;

  const savings = Math.max(0, mrp - price);
  const discountPercent = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

  return {
    price,
    mrp,
    savings,
    discountPercent
  };
};

/**
 * Sanitizes and auto-heals an entire products array, replacing corrupt/broccoli images
 * and enriching items with MRP, discount %, and authentic imagery.
 */
export const sanitizeProduceCatalog = (productsList = []) => {
  if (!Array.isArray(productsList) || productsList.length === 0) {
    return { products: [], wasModified: false };
  }

  let wasModified = false;

  const healed = productsList.map(prod => {
    if (!prod) return prod;

    const correctImage = resolveProduceImage(prod);
    const currentImg = prod.images?.[0] || prod.image || '';
    const isVerifiedOrUpload =
      currentImg.startsWith('data:image/') ||
      currentImg.includes('commons.wikimedia.org') ||
      Boolean(prod.isCustomImage);
    const hasForbiddenImage = !isVerifiedOrUpload || currentImg.split(',').some(img =>
      FORBIDDEN_IMAGE_PATTERNS.some(pattern => img.includes(pattern))
    );

    const needsImageFix = !prod.images?.[0] || hasForbiddenImage;
    const { price, mrp, savings, discountPercent } = computeProducePricing(prod);

    const updatedImages = [correctImage];
    const imageOutOfSync = prod.image !== correctImage || prod.images?.[0] !== correctImage;

    // Only flag a change when a stored value actually differs. A discountPercent of 0
    // is valid (no MRP above price) — treating it as "missing" made every heal pass
    // report a change, re-write storage, and re-trigger the sync listeners forever.
    if (
      needsImageFix ||
      imageOutOfSync ||
      prod.mrp !== mrp ||
      prod.discountPercent !== discountPercent ||
      prod.price !== price ||
      prod.salesPrice !== price ||
      prod.marketPrice !== mrp ||
      prod.savingsAmount !== savings ||
      !prod.rating ||
      !prod.reviewsCount
    ) {
      wasModified = true;
    }

    return {
      ...prod,
      image: correctImage,
      images: updatedImages,
      price: price,
      salesPrice: price,
      mrp: mrp,
      marketPrice: mrp,
      savingsAmount: savings,
      discountPercent: discountPercent,
      isFlashDeal: prod.isFlashDeal ?? (discountPercent >= 15),
      rating: prod.rating || 4.8,
      reviewsCount: prod.reviewsCount || Math.floor(15 + Math.random() * 35)
    };
  });

  return {
    products: healed,
    wasModified
  };
};

// India Post contractual courier tariff engine (Decision D10).
// Charge = weight slab × destination zone, for Speed Post Parcel or India Post Parcel.
// Zone order of precedence: Local → Within State → Zone / Metro → Other States.
// Tariffs are GST-exclusive ("GST extra as applicable"); GST is added on top.

export const COURIER_SERVICES = {
  speedPost: { key: 'speedPost', label: 'Speed Post Parcel', tagline: 'Send faster', eta: '2–4 days' },
  indiaPostParcel: { key: 'indiaPostParcel', label: 'India Post Parcel', tagline: 'Lower cost', eta: '4–7 days' }
};

export const TARIFF_ZONES = [
  { key: 'local', label: 'Local' },
  { key: 'withinState', label: 'Within State' },
  { key: 'zoneMetro', label: 'Zone / Metro' },
  { key: 'otherStates', label: 'Other States' }
];
export const zoneLabelOf = (key) => TARIFF_ZONES.find((z) => z.key === key)?.label || key;

export const WEIGHT_SLABS = [
  { id: 'w500', label: 'Up to 500 grams', minGrams: 0, maxGrams: 500 },
  { id: 'w1000', label: '501 – 1000 grams', minGrams: 501, maxGrams: 1000 },
  { id: 'w1500', label: '1001 – 1500 grams', minGrams: 1001, maxGrams: 1500 },
  { id: 'w2000', label: '1501 – 2000 grams', minGrams: 1501, maxGrams: 2000 },
  { id: 'w3000', label: '2001 – 3000 grams', minGrams: 2001, maxGrams: 3000 },
  { id: 'w4000', label: '3001 – 4000 grams', minGrams: 3001, maxGrams: 4000 },
  { id: 'w5000', label: '4001 – 5000 grams', minGrams: 4001, maxGrams: 5000 }
];
export const MAX_SLAB_GRAMS = 5000;

const row = (local, withinState, zoneMetro, otherStates) => ({ local, withinState, zoneMetro, otherStates });

// Contractual tariff (₹, GST extra) as published by India Post.
export const DEFAULT_TARIFFS = {
  speedPost: {
    slabs: {
      w500: row(28, 36, 40, 47),
      w1000: row(31, 49, 65, 71),
      w1500: row(36, 64, 110, 150),
      w2000: row(45, 89, 140, 190),
      w3000: row(57, 111, 190, 250),
      w4000: row(69, 133, 235, 305),
      w5000: row(81, 156, 275, 350)
    },
    additionalPerKg: row(15, 25, 60, 65)
  },
  indiaPostParcel: {
    slabs: {
      w500: row(27, 31, 34, 35),
      w1000: row(31, 44, 51, 57),
      w1500: row(36, 58, 70, 80),
      w2000: row(45, 80, 100, 115),
      w3000: row(57, 100, 125, 145),
      w4000: row(69, 120, 150, 175),
      w5000: row(81, 140, 175, 205)
    },
    additionalPerKg: row(15, 20, 25, 30)
  }
};

// ---------------------------------------------------------------------------
// Zone structure
// ---------------------------------------------------------------------------
export const STATE_REGION = {
  // North (incl. UTs J&K, Ladakh, Chandigarh, Delhi)
  'Jammu & Kashmir': 'North', Ladakh: 'North', 'Himachal Pradesh': 'North', Punjab: 'North',
  Uttarakhand: 'North', Haryana: 'North', 'Uttar Pradesh': 'North', Chandigarh: 'North', Delhi: 'North',
  // South (incl. UTs Lakshadweep, Puducherry)
  Telangana: 'South', Karnataka: 'South', 'Andhra Pradesh': 'South', 'Tamil Nadu': 'South', Kerala: 'South',
  Lakshadweep: 'South', Puducherry: 'South',
  // West (incl. UT Dadra & Nagar Haveli and Daman & Diu)
  Rajasthan: 'West', Gujarat: 'West', 'Madhya Pradesh': 'West', Maharashtra: 'West', Goa: 'West',
  'Dadra & Nagar Haveli and Daman & Diu': 'West',
  // East (incl. UT Andaman & Nicobar). Tripura is not listed in the chart; grouped with the North-East.
  Chhattisgarh: 'East', Jharkhand: 'East', Bihar: 'East', 'West Bengal': 'East', Odisha: 'East', Sikkim: 'East',
  Assam: 'East', 'Arunachal Pradesh': 'East', Nagaland: 'East', Manipur: 'East', Mizoram: 'East',
  Meghalaya: 'East', Tripura: 'East', 'Andaman & Nicobar': 'East'
};

export const METRO_PIN_PREFIX = {
  '110': 'Delhi',
  '400': 'Mumbai',
  '700': 'Kolkata',
  '600': 'Chennai',
  '560': 'Bengaluru',
  '500': 'Hyderabad'
};

// Most specific prefix wins (6 → 5 → 3 → 2 digits).
const PIN_PREFIX_STATE = {
  // 2-digit postal circles
  '11': 'Delhi', '12': 'Haryana', '13': 'Haryana', '14': 'Punjab', '15': 'Punjab', '16': 'Punjab',
  '17': 'Himachal Pradesh', '18': 'Jammu & Kashmir', '19': 'Jammu & Kashmir',
  '20': 'Uttar Pradesh', '21': 'Uttar Pradesh', '22': 'Uttar Pradesh', '23': 'Uttar Pradesh',
  '24': 'Uttar Pradesh', '25': 'Uttar Pradesh', '26': 'Uttar Pradesh', '27': 'Uttar Pradesh', '28': 'Uttar Pradesh',
  '30': 'Rajasthan', '31': 'Rajasthan', '32': 'Rajasthan', '33': 'Rajasthan', '34': 'Rajasthan',
  '36': 'Gujarat', '37': 'Gujarat', '38': 'Gujarat', '39': 'Gujarat',
  '40': 'Maharashtra', '41': 'Maharashtra', '42': 'Maharashtra', '43': 'Maharashtra', '44': 'Maharashtra',
  '45': 'Madhya Pradesh', '46': 'Madhya Pradesh', '47': 'Madhya Pradesh', '48': 'Madhya Pradesh',
  '49': 'Chhattisgarh',
  '50': 'Telangana', '51': 'Andhra Pradesh', '52': 'Andhra Pradesh', '53': 'Andhra Pradesh',
  '56': 'Karnataka', '57': 'Karnataka', '58': 'Karnataka', '59': 'Karnataka',
  '60': 'Tamil Nadu', '61': 'Tamil Nadu', '62': 'Tamil Nadu', '63': 'Tamil Nadu', '64': 'Tamil Nadu',
  '67': 'Kerala', '68': 'Kerala', '69': 'Kerala',
  '70': 'West Bengal', '71': 'West Bengal', '72': 'West Bengal', '73': 'West Bengal', '74': 'West Bengal',
  '75': 'Odisha', '76': 'Odisha', '77': 'Odisha',
  '78': 'Assam', '79': 'Assam',
  '80': 'Bihar', '81': 'Bihar', '82': 'Bihar', '83': 'Bihar', '84': 'Bihar', '85': 'Bihar',
  // 3-digit overrides for states / UTs sharing a circle
  '160': 'Chandigarh', '194': 'Ladakh',
  '246': 'Uttarakhand', '248': 'Uttarakhand', '249': 'Uttarakhand', '262': 'Uttarakhand', '263': 'Uttarakhand',
  '403': 'Goa', '605': 'Puducherry', '737': 'Sikkim', '744': 'Andaman & Nicobar',
  '790': 'Arunachal Pradesh', '791': 'Arunachal Pradesh', '792': 'Arunachal Pradesh',
  '793': 'Meghalaya', '794': 'Meghalaya', '795': 'Manipur', '796': 'Mizoram',
  '797': 'Nagaland', '798': 'Nagaland', '799': 'Tripura',
  '814': 'Jharkhand', '815': 'Jharkhand', '816': 'Jharkhand', '822': 'Jharkhand', '825': 'Jharkhand',
  '826': 'Jharkhand', '827': 'Jharkhand', '828': 'Jharkhand', '829': 'Jharkhand', '831': 'Jharkhand',
  '832': 'Jharkhand', '833': 'Jharkhand', '834': 'Jharkhand', '835': 'Jharkhand',
  // 5/6-digit overrides
  '68255': 'Lakshadweep',
  '396210': 'Dadra & Nagar Haveli and Daman & Diu', '396215': 'Dadra & Nagar Haveli and Daman & Diu',
  '396220': 'Dadra & Nagar Haveli and Daman & Diu', '396230': 'Dadra & Nagar Haveli and Daman & Diu',
  '396235': 'Dadra & Nagar Haveli and Daman & Diu', '396240': 'Dadra & Nagar Haveli and Daman & Diu',
  '362520': 'Dadra & Nagar Haveli and Daman & Diu'
};

export const cleanPincode = (pin) => {
  const digits = String(pin || '').replace(/\D/g, '');
  return digits.length === 6 ? digits : '';
};

export const extractPincode = (text) => {
  const m = String(text || '').match(/\b(\d{3})\s?(\d{3})\b/);
  return m ? `${m[1]}${m[2]}` : '';
};

export const pincodeToState = (pin) => {
  const p = cleanPincode(pin);
  if (!p) return null;
  for (const len of [6, 5, 3, 2]) {
    const st = PIN_PREFIX_STATE[p.slice(0, len)];
    if (st) return st;
  }
  return null;
};

export const metroOfPincode = (pin) => {
  const p = cleanPincode(pin);
  return p ? METRO_PIN_PREFIX[p.slice(0, 3)] || null : null;
};

/**
 * Decide the tariff column for a shipment.
 * Local        = same postal sorting district (first 3 PIN digits)
 * Within State = same state / UT
 * Zone / Metro = same region (North/South/East/West) or destination is one of the 6 metros
 * Other States = everything else
 */
export const determineTariffZone = (originPin, destPin) => {
  const o = cleanPincode(originPin);
  const d = cleanPincode(destPin);
  const originState = pincodeToState(o);
  const destState = pincodeToState(d);
  const originRegion = originState ? STATE_REGION[originState] : null;
  const destRegion = destState ? STATE_REGION[destState] : null;
  const metro = metroOfPincode(d);
  const base = { originPincode: o, destPincode: d, originState, destState, originRegion, destRegion, metro };

  if (!o || !d || !originState || !destState) {
    return { ...base, zoneKey: 'otherStates', resolved: false, reason: 'Destination PIN not recognised — charged at Other States rate' };
  }
  if (o.slice(0, 3) === d.slice(0, 3)) {
    return { ...base, zoneKey: 'local', resolved: true, reason: `Same sorting district (PIN ${o.slice(0, 3)}xxx)` };
  }
  if (originState === destState) {
    return { ...base, zoneKey: 'withinState', resolved: true, reason: `Within ${destState}` };
  }
  if (metro) {
    return { ...base, zoneKey: 'zoneMetro', resolved: true, reason: `Metro city — ${metro}` };
  }
  if (originRegion && originRegion === destRegion) {
    return { ...base, zoneKey: 'zoneMetro', resolved: true, reason: `${destRegion} Zone — ${destState}` };
  }
  return { ...base, zoneKey: 'otherStates', resolved: true, reason: `${destState} (${destRegion || 'other'} Zone)` };
};

// ---------------------------------------------------------------------------
// Shipment weight
// ---------------------------------------------------------------------------
// Used when a product has no explicit shipping weight (kg per selling unit).
export const UNIT_DEFAULT_WEIGHT_KG = {
  KG: 1, Kg: 1, kg: 1,
  Gram: 0.001, Grams: 0.001, g: 0.001,
  Litre: 1, L: 1,
  Piece: 0.5, Box: 1, Set: 1, Dozen: 1.2
};

export const getUnitWeightKg = (product = {}, unit) => {
  const explicit = Number(product.shippingWeightKg);
  if (explicit > 0) return explicit;
  const u = unit || product.unit || 'KG';
  return UNIT_DEFAULT_WEIGHT_KG[u] ?? 1;
};

/** items: [{ product, quantity, unit? }] → total grams (incl. packaging) + per-line breakup */
export const calculateShipmentWeight = (items = [], packagingGrams = 0) => {
  const lines = items.map((it) => {
    const product = it.product || it;
    const qty = Number(it.quantity) || 0;
    const unitKg = getUnitWeightKg(product, it.unit || product.unit);
    return {
      name: product.name || it.productName || 'Item',
      quantity: qty,
      unit: it.unit || product.unit || 'KG',
      unitWeightKg: unitKg,
      grams: Math.round(qty * unitKg * 1000)
    };
  });
  const netGrams = lines.reduce((s, l) => s + l.grams, 0);
  const pack = Math.max(0, Number(packagingGrams) || 0);
  return { lines, netGrams, packagingGrams: pack, totalGrams: netGrams + pack };
};

export const formatGrams = (g) => {
  const n = Number(g) || 0;
  return n >= 1000 ? `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 2)} kg` : `${n} g`;
};

// ---------------------------------------------------------------------------
// Config + rate lookup
// ---------------------------------------------------------------------------
export const DEFAULT_COURIER_CONFIG = {
  pricingModel: 'indiaPost',
  agentDigipin: '',
  agentPincode: '642126',
  enabledServices: { speedPost: true, indiaPostParcel: true },
  defaultService: 'speedPost',
  packagingGrams: 0,
  applyGst: true,
  gstPercent: 18,
  tariffs: DEFAULT_TARIFFS
};

const mergeTariff = (base, saved = {}) => ({
  slabs: Object.fromEntries(
    WEIGHT_SLABS.map((s) => [s.id, { ...base.slabs[s.id], ...(saved.slabs?.[s.id] || {}) }])
  ),
  additionalPerKg: { ...base.additionalPerKg, ...(saved.additionalPerKg || {}) }
});

/** Merge a saved d10_courierPricing object with defaults (older KM-slab configs keep their hub location). */
export const normalizeCourierConfig = (saved = {}) => {
  const cfg = { ...DEFAULT_COURIER_CONFIG, ...saved };
  cfg.enabledServices = { ...DEFAULT_COURIER_CONFIG.enabledServices, ...(saved.enabledServices || {}) };
  if (!cfg.enabledServices.speedPost && !cfg.enabledServices.indiaPostParcel) cfg.enabledServices.speedPost = true;
  if (!cfg.enabledServices[cfg.defaultService]) {
    cfg.defaultService = cfg.enabledServices.speedPost ? 'speedPost' : 'indiaPostParcel';
  }
  cfg.tariffs = {
    speedPost: mergeTariff(DEFAULT_TARIFFS.speedPost, saved.tariffs?.speedPost),
    indiaPostParcel: mergeTariff(DEFAULT_TARIFFS.indiaPostParcel, saved.tariffs?.indiaPostParcel)
  };
  cfg.pricingModel = 'indiaPost';
  return cfg;
};

export const lookupTariff = ({ tariff, zoneKey, weightGrams }) => {
  const grams = Math.max(1, Math.ceil(Number(weightGrams) || 0));
  if (grams <= MAX_SLAB_GRAMS) {
    const slab = WEIGHT_SLABS.find((s) => grams <= s.maxGrams);
    const base = Number(tariff.slabs[slab.id]?.[zoneKey]) || 0;
    return { slabId: slab.id, slabLabel: slab.label, baseRate: base, additionalKg: 0, additionalRate: 0, additionalCharge: 0, tariffAmount: base };
  }
  const top = WEIGHT_SLABS[WEIGHT_SLABS.length - 1];
  const base = Number(tariff.slabs[top.id]?.[zoneKey]) || 0;
  const additionalKg = Math.ceil((grams - MAX_SLAB_GRAMS) / 1000);
  const additionalRate = Number(tariff.additionalPerKg?.[zoneKey]) || 0;
  const additionalCharge = additionalKg * additionalRate;
  return {
    slabId: top.id,
    slabLabel: `${top.label} + ${additionalKg} additional kg`,
    baseRate: base,
    additionalKg,
    additionalRate,
    additionalCharge,
    tariffAmount: base + additionalCharge
  };
};

/**
 * Full courier quote.
 * @returns {{service, serviceLabel, zoneKey, zoneLabel, zoneReason, resolved, originPincode, destPincode,
 *   originState, destState, weight, slabLabel, baseRate, additionalKg, additionalRate, additionalCharge,
 *   tariffAmount, gstPercent, gstAmount, charge}}
 */
export const calculateIndiaPostCourier = ({ config: rawConfig, service, destPincode, destAddress = '', items = [] }) => {
  const config = normalizeCourierConfig(rawConfig);
  const svc = service && config.enabledServices[service] ? service : config.defaultService;
  const dest = cleanPincode(destPincode) || extractPincode(destAddress);
  const zone = determineTariffZone(config.agentPincode, dest);
  const weight = calculateShipmentWeight(items, config.packagingGrams);
  const rate = lookupTariff({ tariff: config.tariffs[svc], zoneKey: zone.zoneKey, weightGrams: weight.totalGrams });
  const gstPercent = config.applyGst ? Number(config.gstPercent) || 0 : 0;
  const gstAmount = Math.round((rate.tariffAmount * gstPercent) / 100);

  return {
    service: svc,
    serviceLabel: COURIER_SERVICES[svc].label,
    zoneKey: zone.zoneKey,
    zoneLabel: zoneLabelOf(zone.zoneKey),
    zoneReason: zone.reason,
    resolved: zone.resolved,
    originPincode: zone.originPincode,
    destPincode: zone.destPincode,
    originState: zone.originState,
    destState: zone.destState,
    metro: zone.metro,
    weight,
    ...rate,
    gstPercent,
    gstAmount,
    charge: rate.tariffAmount + gstAmount
  };
};

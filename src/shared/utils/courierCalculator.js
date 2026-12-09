// India Post DIGIPIN decoder + Pincode/District fallback Haversine distance calculator

const DIGIPIN_GRID = [
  ['F', 'C', '9', '8'],
  ['J', '3', '2', '7'],
  ['K', '4', '5', '6'],
  ['L', 'M', 'P', 'T']
];

const BOUNDS = {
  minLat: 2.5,
  maxLat: 38.5,
  minLon: 63.5,
  maxLon: 99.5
};

/**
 * Decode an India Post 10-character DIGIPIN (e.g. "39J-49L-L8T4" or "39J49LL8T4") to { lat, lng }.
 * Returns null if invalid.
 */
export const decodeDigipin = (raw) => {
  if (!raw || typeof raw !== 'string') return null;
  const clean = raw.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (clean.length !== 10) return null;

  let minLat = BOUNDS.minLat;
  let maxLat = BOUNDS.maxLat;
  let minLon = BOUNDS.minLon;
  let maxLon = BOUNDS.maxLon;

  for (let i = 0; i < 10; i++) {
    const ch = clean[i];
    let row = -1;
    let col = -1;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (DIGIPIN_GRID[r][c] === ch) {
          row = r;
          col = c;
          break;
        }
      }
      if (row !== -1) break;
    }
    if (row === -1 || col === -1) return null;

    const latDiv = (maxLat - minLat) / 4;
    const lonDiv = (maxLon - minLon) / 4;

    // Row 0 is top (maxLat), Row 3 is bottom (minLat)
    const newMaxLat = maxLat - row * latDiv;
    const newMinLat = newMaxLat - latDiv;
    const newMinLon = minLon + col * lonDiv;
    const newMaxLon = newMinLon + lonDiv;

    minLat = newMinLat;
    maxLat = newMaxLat;
    minLon = newMinLon;
    maxLon = newMaxLon;
  }

  return {
    lat: (minLat + maxLat) / 2,
    lng: (minLon + maxLon) / 2
  };
};

/**
 * Encode { lat, lng } into an India Post 10-character DIGIPIN (formatted XXX-XXX-XXXX).
 */
export const encodeDigipin = (lat, lng) => {
  if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) return '';
  if (lat < BOUNDS.minLat || lat > BOUNDS.maxLat || lng < BOUNDS.minLon || lng > BOUNDS.maxLon) return '';

  let minLat = BOUNDS.minLat;
  let maxLat = BOUNDS.maxLat;
  let minLon = BOUNDS.minLon;
  let maxLon = BOUNDS.maxLon;
  let code = '';

  for (let i = 0; i < 10; i++) {
    const latDiv = (maxLat - minLat) / 4;
    const lonDiv = (maxLon - minLon) / 4;

    let row = Math.floor((maxLat - lat) / latDiv);
    let col = Math.floor((lng - minLon) / lonDiv);
    row = Math.max(0, Math.min(3, row));
    col = Math.max(0, Math.min(3, col));

    code += DIGIPIN_GRID[row][col];

    const newMaxLat = maxLat - row * latDiv;
    const newMinLat = newMaxLat - latDiv;
    const newMinLon = minLon + col * lonDiv;
    const newMaxLon = newMinLon + lonDiv;

    minLat = newMinLat;
    maxLat = newMaxLat;
    minLon = newMinLon;
    maxLon = newMaxLon;
  }

  return `${code.slice(0, 3)}-${code.slice(3, 6)}-${code.slice(6, 10)}`;
};

// Fallback coordinates for major TN & Indian districts/cities
const DISTRICT_COORDS = {
  udumalpet: { lat: 10.5881, lng: 77.2478 },
  tiruppur: { lat: 11.1085, lng: 77.3411 },
  coimbatore: { lat: 11.0168, lng: 76.9558 },
  pollachi: { lat: 10.6583, lng: 77.0082 },
  madurai: { lat: 9.9252, lng: 78.1198 },
  chennai: { lat: 13.0827, lng: 80.2707 },
  trichy: { lat: 10.7905, lng: 78.7047 },
  tiruchirappalli: { lat: 10.7905, lng: 78.7047 },
  salem: { lat: 11.6643, lng: 78.1460 },
  erode: { lat: 11.3410, lng: 77.7172 },
  tenkasi: { lat: 8.9594, lng: 77.3152 },
  thoothukudi: { lat: 8.7642, lng: 78.1348 },
  tirunelveli: { lat: 8.7139, lng: 77.7567 },
  theni: { lat: 10.0104, lng: 77.4768 },
  vellore: { lat: 12.9165, lng: 79.1325 },
  dindigul: { lat: 10.3673, lng: 77.9803 },
  karur: { lat: 10.9601, lng: 78.0766 },
  thanjavur: { lat: 10.7870, lng: 79.1378 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  bangalore: { lat: 12.9716, lng: 77.5946 },
  kochi: { lat: 9.9312, lng: 76.2673 },
  hyderabad: { lat: 17.3850, lng: 78.4867 },
  mumbai: { lat: 19.0760, lng: 72.8777 },
  delhi: { lat: 28.6139, lng: 77.2090 }
};

// Approximate coordinates by 3-digit Indian pincode prefix
const PINCODE_PREFIX_COORDS = {
  '641': { lat: 11.0168, lng: 76.9558 }, // Coimbatore
  '642': { lat: 10.5881, lng: 77.2478 }, // Udumalpet / Pollachi
  '625': { lat: 9.9252, lng: 78.1198 },  // Madurai / Theni
  '627': { lat: 8.7139, lng: 77.7567 },  // Tirunelveli / Tenkasi
  '628': { lat: 8.7642, lng: 78.1348 },  // Thoothukudi
  '600': { lat: 13.0827, lng: 80.2707 }, // Chennai
  '620': { lat: 10.7905, lng: 78.7047 }, // Trichy
  '636': { lat: 11.6643, lng: 78.1460 }, // Salem
  '638': { lat: 11.3410, lng: 77.7172 }, // Erode
  '632': { lat: 12.9165, lng: 79.1325 }, // Vellore
  '560': { lat: 12.9716, lng: 77.5946 }, // Bengaluru
  '682': { lat: 9.9312, lng: 76.2673 },  // Kochi
  '500': { lat: 17.3850, lng: 78.4867 }, // Hyderabad
  '400': { lat: 19.0760, lng: 72.8777 }, // Mumbai
  '110': { lat: 28.6139, lng: 77.2090 }  // Delhi
};

export const resolveLocationCoords = ({ digipin, pincode, district, address } = {}) => {
  const fromDigipin = decodeDigipin(digipin);
  if (fromDigipin) return { ...fromDigipin, source: 'DIGIPIN' };

  const cleanPin = String(pincode || '').replace(/\D/g, '');
  if (cleanPin.length >= 3 && PINCODE_PREFIX_COORDS[cleanPin.slice(0, 3)]) {
    return { ...PINCODE_PREFIX_COORDS[cleanPin.slice(0, 3)], source: 'Pincode' };
  }

  const distKey = String(district || '').trim().toLowerCase();
  if (distKey && DISTRICT_COORDS[distKey]) {
    return { ...DISTRICT_COORDS[distKey], source: 'District' };
  }

  const addrLower = String(address || '').toLowerCase();
  for (const [k, coords] of Object.entries(DISTRICT_COORDS)) {
    if (addrLower.includes(k)) {
      return { ...coords, source: 'Address' };
    }
  }

  return null;
};

export const haversineKm = (c1, c2) => {
  if (!c1 || !c2) return null;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(c2.lat - c1.lat);
  const dLon = toRad(c2.lng - c1.lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(c1.lat)) * Math.cos(toRad(c2.lat)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
};

export const DEFAULT_COURIER_SLABS = [
  { id: 'slab-1', minKm: 0, maxKm: 100, price: 40, label: 'Local / Short (0 - 100 km)' },
  { id: 'slab-2', minKm: 100, maxKm: 400, price: 52, label: 'Regional (100 - 400 km)' },
  { id: 'slab-3', minKm: 400, maxKm: 1000, price: 100, label: 'State / Inter-State (400 - 1000 km)' },
  { id: 'slab-4', minKm: 1000, maxKm: 99999, price: 150, label: 'National (1000+ km)' }
];

export const calculateCourierCharge = ({
  agentLocation,
  buyerLocation,
  slabs = DEFAULT_COURIER_SLABS
}) => {
  const agentCoords = resolveLocationCoords(agentLocation) || DISTRICT_COORDS.udumalpet;
  const buyerCoords = resolveLocationCoords(buyerLocation);

  if (!buyerCoords) {
    return {
      distanceKm: null,
      charge: slabs?.[0]?.price ?? 52,
      matchedSlab: slabs?.[0] || null,
      source: 'Default'
    };
  }

  const distanceKm = haversineKm(agentCoords, buyerCoords);
  const sorted = [...(slabs?.length ? slabs : DEFAULT_COURIER_SLABS)].sort((a, b) => a.minKm - b.minKm);
  const matched =
    sorted.find((s) => distanceKm >= Number(s.minKm) && distanceKm <= Number(s.maxKm)) ||
    sorted[sorted.length - 1];

  return {
    distanceKm,
    charge: Number(matched?.price ?? 52),
    matchedSlab: matched,
    source: `${agentCoords.source || 'Hub'} → ${buyerCoords.source}`
  };
};

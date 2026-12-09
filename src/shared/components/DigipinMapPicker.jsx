import React, { useState } from 'react';
import { MapPin, Navigation, Crosshair, Search, ExternalLink } from 'lucide-react';
import { encodeDigipin, resolveLocationCoords } from '../utils/courierCalculator';

export const DigipinMapPicker = ({
  digipin = '',
  pincode = '',
  district = '',
  address = '',
  onDigipinChange,
  title = 'DIGIPIN Location Map'
}) => {
  const [locating, setLocating] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [geoError, setGeoError] = useState('');
  const [customCoords, setCustomCoords] = useState(null);

  const resolved = customCoords || resolveLocationCoords({ digipin, pincode, district, address }) || {
    lat: 10.5881,
    lng: 77.2478,
    source: 'Default Hub'
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const generated = encodeDigipin(latitude, longitude);
        if (generated && onDigipinChange) {
          setCustomCoords({ lat: latitude, lng: longitude, source: 'GPS' });
          onDigipinChange(generated, { lat: latitude, lng: longitude });
        } else {
          setGeoError('Location is outside India Post DIGIPIN bounds.');
        }
        setLocating(false);
      },
      (err) => {
        setGeoError(err.message || 'Unable to fetch GPS location.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleGenerateFromAddress = () => {
    const coords = resolveLocationCoords({ pincode, district, address });
    if (coords) {
      const generated = encodeDigipin(coords.lat, coords.lng);
      if (generated && onDigipinChange) {
        setCustomCoords(coords);
        onDigipinChange(generated, coords);
        setGeoError('');
      }
    } else {
      setGeoError('Enter a valid Pincode or District first.');
    }
  };

  const handleSearchLocation = async () => {
    const query = (searchText || [address, district, pincode].filter(Boolean).join(', ')).trim();
    if (!query) {
      setGeoError('Enter a place name, street, or pincode to search.');
      return;
    }
    setSearching(true);
    setGeoError('');
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(query)}`
      );
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lng = parseFloat(data[0].lon);
        const generated = encodeDigipin(lat, lng);
        if (generated && onDigipinChange) {
          setCustomCoords({ lat, lng, source: 'Map Search' });
          onDigipinChange(generated, { lat, lng });
        } else {
          setGeoError('Found location is outside India Post DIGIPIN bounds.');
        }
      } else {
        setGeoError('Location not found. Try a nearby town or pincode.');
      }
    } catch {
      setGeoError('Unable to reach map search service.');
    } finally {
      setSearching(false);
    }
  };

  const delta = 0.02;
  const bbox = `${resolved.lng - delta},${resolved.lat - delta},${resolved.lng + delta},${resolved.lat + delta}`;
  const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${resolved.lat},${resolved.lng}`;

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-700">
          <MapPin size={14} className="text-emerald-700" />
          <span>{title}</span>
          {digipin && (
            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-mono text-[11px]">
              {digipin}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleGenerateFromAddress}
            className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold flex items-center space-x-1 transition"
          >
            <Crosshair size={12} className="text-emerald-700" />
            <span>From Pincode/District</span>
          </button>
          <button
            type="button"
            onClick={handleUseGps}
            disabled={locating}
            className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-[11px] font-semibold flex items-center space-x-1 transition disabled:opacity-60"
          >
            <Navigation size={12} />
            <span>{locating ? 'Locating...' : 'Use My GPS'}</span>
          </button>
        </div>
      </div>

      {/* Search Location Bar + Know Your DIGIPIN link */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search place / street / pincode to get DIGIPIN..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSearchLocation();
              }
            }}
            className="w-full pl-7 pr-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-[11px] focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <button
          type="button"
          onClick={handleSearchLocation}
          disabled={searching}
          className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-[11px] font-semibold transition disabled:opacity-60"
        >
          {searching ? 'Searching...' : 'Search'}
        </button>
        <a
          href="https://dac.indiapost.gov.in/mydigipin/home"
          target="_blank"
          rel="noopener noreferrer"
          className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-[11px] font-bold flex items-center space-x-1 transition"
        >
          <span>India Post DIGIPIN</span>
          <ExternalLink size={11} />
        </a>
      </div>

      {geoError && <p className="text-[11px] text-rose-600 font-semibold">{geoError}</p>}

      <div className="rounded-xl overflow-hidden border border-slate-200 bg-white">
        <iframe
          title={title}
          src={mapUrl}
          className="w-full h-44 border-0"
          loading="lazy"
        />
      </div>

      <p className="text-[10px] text-slate-500 flex items-center justify-between">
        <span>Pin Source: {resolved.source}</span>
        <span className="font-mono">{resolved.lat.toFixed(4)}, {resolved.lng.toFixed(4)}</span>
      </p>
    </div>
  );
};

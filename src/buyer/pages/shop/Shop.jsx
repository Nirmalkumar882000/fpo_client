import React, { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  Flame,
  Award,
  Sparkles,
  Tag,
  DollarSign,
  TrendingDown
} from 'lucide-react';
import { useBuyer } from '../../context/BuyerContext';
import { ProductCard } from '../../components/products/ProductCard';
import { EcommerceTicker } from '../../components/common/EcommerceTicker';
import { QuickViewModal } from '../../components/products/QuickViewModal';
import { computeProducePricing } from '../../../shared/utils/produceImageResolver';
import { isBuyerListable } from '../../../shared/utils/inventoryStock';

export const Shop = () => {
  const [searchParams] = useSearchParams();
  const queryParam = searchParams.get('q') || '';
  const categoryParam = searchParams.get('category') || 'ALL';
  const giParam = searchParams.get('gi') === 'true';

  const { products, categories } = useBuyer();

  const [search, setSearch] = useState(queryParam);
  const [selectedCategory, setSelectedCategory] = useState(categoryParam);
  const [selectedScenario, setSelectedScenario] = useState('ALL');
  const [giOnly, setGiOnly] = useState(giParam);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState(1000);
  const [minDiscount, setMinDiscount] = useState(0);
  const [sortBy, setSortBy] = useState('popularity');
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      // Rule A-P3: Scenario A items with zero quantity are hidden.
      // Rule B-P3: Scenario B (FPO warehouse) items always stay listed (Out of Stock + Notify Me).
      if (!isBuyerListable(p)) {
        return false;
      }

      const { price, discountPercent } = computeProducePricing(p);

      // Search
      const matchesSearch =
        search === '' ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.category.toLowerCase().includes(search.toLowerCase()) ||
        p.sellerName?.toLowerCase().includes(search.toLowerCase());

      // Category
      const matchesCat = selectedCategory === 'ALL' || p.category === selectedCategory;

      // Scenario
      const matchesScenario = selectedScenario === 'ALL' || p.scenario === selectedScenario;

      // GI Tag
      const matchesGi = !giOnly || p.giTag === true;

      // In stock only
      const matchesStock = !inStockOnly || p.availableQuantity > 0;

      // Price slider
      const matchesPrice = price <= maxPrice;

      // Discount filter
      const matchesDiscount = minDiscount === 0 || discountPercent >= minDiscount;

      return matchesSearch && matchesCat && matchesScenario && matchesGi && matchesStock && matchesPrice && matchesDiscount;
    }).sort((a, b) => {
      const aPricing = computeProducePricing(a);
      const bPricing = computeProducePricing(b);

      if (sortBy === 'discount-high') return bPricing.discountPercent - aPricing.discountPercent;
      if (sortBy === 'price-low') return aPricing.price - bPricing.price;
      if (sortBy === 'price-high') return bPricing.price - aPricing.price;
      if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
      return (b.reviewsCount || 0) - (a.reviewsCount || 0);
    });
  }, [products, search, selectedCategory, selectedScenario, giOnly, inStockOnly, maxPrice, minDiscount, sortBy]);

  const resetAllFilters = () => {
    setSearch('');
    setSelectedCategory('ALL');
    setSelectedScenario('ALL');
    setGiOnly(false);
    setInStockOnly(false);
    setMaxPrice(1000);
    setMinDiscount(0);
    setSortBy('popularity');
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Real-time Ticker Feed */}
      <EcommerceTicker />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Title, Savings Banner & Sorting Controls */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Marketplace Agriculture Produce</h1>
              <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-0.5 rounded-full">
                Live Wholesale & Retail
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Showing {filteredProducts.length} certified farm products from member farmers and FPO central inventory
            </p>
          </div>

          {/* Sort By Dropdown + Mobile Filter Toggle */}
          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              className="lg:hidden px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-700 shadow-sm flex items-center space-x-1.5"
            >
              <SlidersHorizontal size={14} className="text-emerald-700" />
              <span>{showMobileFilters ? 'Hide Filters' : 'Filters'}</span>
            </button>
            <span className="text-xs text-slate-400 font-medium hidden sm:inline">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="flex-1 sm:flex-none px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="popularity">Popularity & Best Sellers</option>
              <option value="discount-high">🔥 Highest Discount (% Savings)</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Customer Rating (Highest)</option>
            </select>
          </div>
        </div>

        {/* Main Grid with Sidebar Filters */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {/* Left Filter Sidebar */}
          <aside className={`${showMobileFilters ? 'block' : 'hidden'} lg:block bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-6 lg:sticky lg:top-24`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center space-x-1.5">
                <SlidersHorizontal size={14} className="text-emerald-700" />
                <span>Filter Produce</span>
              </span>
              <button
                onClick={resetAllFilters}
                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 hover:underline"
              >
                Reset All
              </button>
            </div>

            {/* Search Box */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Search Produce</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                <input
                  type="text"
                  placeholder="Produce name, grower..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            {/* Price Range Slider (Real-time E-Commerce Feature) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label className="font-semibold text-slate-700">Max Budget Price:</label>
                <span className="font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  Up to ₹{maxPrice}/unit
                </span>
              </div>
              <input
                type="range"
                min="50"
                max="1000"
                step="25"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>₹50</span>
                <span>₹500</span>
                <span>₹1,000+</span>
              </div>
            </div>

            {/* Minimum Discount Filter Pills */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">Minimum Discount Savings</label>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { label: 'All Deals', value: 0 },
                  { label: '10%+ OFF', value: 10 },
                  { label: '15%+ OFF', value: 15 },
                  { label: '20%+ OFF', value: 20 }
                ].map((d) => (
                  <button
                    key={d.value}
                    onClick={() => setMinDiscount(d.value)}
                    className={`py-1.5 px-2 rounded-xl text-xs font-semibold text-center transition ${
                      minDiscount === d.value
                        ? 'bg-rose-600 text-white font-bold shadow-xs'
                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Categories Filter */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Crop Categories</label>
              <div className="space-y-1 max-h-48 overflow-y-auto pr-1 text-xs">
                <button
                  onClick={() => setSelectedCategory('ALL')}
                  className={`w-full text-left px-2.5 py-1.5 rounded-xl transition ${
                    selectedCategory === 'ALL' ? 'bg-emerald-50 text-emerald-900 font-bold border border-emerald-200' : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  All Farm Produce
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.name)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-xl transition flex items-center justify-between ${
                      selectedCategory === cat.name ? 'bg-emerald-50 text-emerald-900 font-bold border border-emerald-200' : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span>{cat.icon} {cat.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Business Scenario Filter */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Procurement Model</label>
              <div className="space-y-1.5 text-xs">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="radio"
                    name="scenarioFilter"
                    checked={selectedScenario === 'ALL'}
                    onChange={() => setSelectedScenario('ALL')}
                    className="text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="text-slate-700 font-medium">Both Models</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="radio"
                    name="scenarioFilter"
                    checked={selectedScenario === 'Scenario A'}
                    onChange={() => setSelectedScenario('Scenario A')}
                    className="text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="text-slate-700">Scenario A (Direct Farmer Site)</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="radio"
                    name="scenarioFilter"
                    checked={selectedScenario === 'Scenario B'}
                    onChange={() => setSelectedScenario('Scenario B')}
                    className="text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="text-slate-700">Scenario B (FPO Central Procurement)</span>
                </label>
              </div>
            </div>

            {/* Checkboxes: GI Tag & In Stock */}
            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={giOnly}
                  onChange={(e) => setGiOnly(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="font-bold text-slate-800 flex items-center space-x-1">
                  <Award size={13} className="text-amber-500" />
                  <span>Only GI Tag Certified Produce</span>
                </span>
              </label>
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="text-slate-700 font-medium">In Stock Only</span>
              </label>
            </div>
          </aside>

          {/* Right Product Grid */}
          <div className="lg:col-span-3 space-y-4">
            {filteredProducts.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-3">
                <p className="text-base font-bold text-slate-800">No agricultural produce found matching your filters</p>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Try widening your price range slider or clearing the minimum discount filter.
                </p>
                <button
                  onClick={resetAllFilters}
                  className="px-4 py-2 bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onQuickView={(prod) => setQuickViewProduct(prod)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick View Interactive Modal */}
      <QuickViewModal
        product={quickViewProduct}
        isOpen={!!quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
};

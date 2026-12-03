import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  ShieldCheck,
  Truck,
  CheckCircle2,
  Sparkles,
  MapPin,
  ChevronRight,
  TrendingUp,
  Flame,
  Clock,
  Star,
  Users,
  Percent,
  Tag,
  Store
} from 'lucide-react';
import { useBuyer } from '../../context/BuyerContext';
import { useCart } from '../../context/CartContext';
import { ProductCard } from '../../components/products/ProductCard';
import { EcommerceHeroSlideshow } from '../../components/common/EcommerceHeroSlideshow';
import { EcommerceTicker } from '../../components/common/EcommerceTicker';
import { QuickViewModal } from '../../components/products/QuickViewModal';
import { resolveProduceImage, computeProducePricing } from '../../../shared/utils/produceImageResolver';

export const Home = () => {
  const navigate = useNavigate();
  const { products, categories, activeClient } = useBuyer();
  const { addToCart } = useCart();

  const [quickViewProduct, setQuickViewProduct] = useState(null);

  // Live countdown timer for Flash Deal of the Day (e.g. 4 hours remaining)
  const [timeLeft, setTimeLeft] = useState({
    hours: 4,
    minutes: 18,
    seconds: 42
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        } else if (prev.minutes > 0) {
          return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        } else if (prev.hours > 0) {
          return { hours: prev.hours - 1, minutes: 59, seconds: 59 };
        }
        return { hours: 4, minutes: 0, seconds: 0 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Filtered product collections
  const palmyraProducts = products.filter(
    p => p.category === 'Palmyra Products' || p.category === 'Natural Sweeteners' || p.category === 'Palm Products'
  );

  const giProducts = products.filter(p => p.giTag);

  // Spotlight Deal Item (Udangudi Karupatti or first product)
  const flashDealItem = products.find(p => p.name?.toLowerCase().includes('karupatti') || p.name?.toLowerCase().includes('jaggery')) || products[0];
  const dealPricing = flashDealItem ? computeProducePricing(flashDealItem) : null;
  const dealImage = flashDealItem ? resolveProduceImage(flashDealItem) : '';

  return (
    <div className="space-y-10 pb-12">
      {/* Real-time Ticker Feed */}
      <EcommerceTicker />

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
        {/* Dynamic E-Commerce Hero Slideshow */}
        <EcommerceHeroSlideshow />

        {/* Real-Time Flash Deal of the Day Banner */}
        {flashDealItem && dealPricing && (
          <section className="bg-gradient-to-r from-[#EAF6F0] via-[#DFF1E8] to-[#D2ECE0] text-[#081E24] rounded-3xl p-6 sm:p-8 border border-[#C8E4D6] shadow-sm overflow-hidden relative">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Left Details */}
              <div className="lg:col-span-8 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-rose-600 text-white text-xs font-black uppercase px-2.5 py-0.5 rounded-full flex items-center space-x-1 shadow-sm">
                    <Flame size={13} className="fill-white" />
                    <span>DEAL OF THE DAY</span>
                  </span>

                  {dealPricing.discountPercent > 0 && (
                    <span className="bg-[#F5AE39] text-[#081E24] text-xs font-black px-2.5 py-0.5 rounded-full">
                      {dealPricing.discountPercent}% INSTANT DISCOUNT
                    </span>
                  )}

                  <span className="text-[#007D6B] text-xs font-semibold">
                    Harvested Fresh from Thoothukudi
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#00353E]">
                  {flashDealItem.name}
                </h2>

                <p className="text-xs sm:text-sm text-[#081E24]/80 leading-relaxed max-w-2xl">
                  {flashDealItem.description}
                </p>

                {/* Price Difference & Live Countdown */}
                <div className="flex flex-wrap items-center gap-6 pt-2">
                  {/* Price Box */}
                  <div className="flex items-baseline space-x-2.5">
                    <span className="text-3xl font-black text-amber-400 font-mono">
                      ₹{dealPricing.price.toLocaleString()}
                    </span>
                    <span className="text-xs text-slate-400 font-semibold">/{flashDealItem.unit || 'KG'}</span>
                    {dealPricing.mrp > dealPricing.price && (
                      <span className="text-base text-slate-500 line-through font-mono">
                        ₹{dealPricing.mrp.toLocaleString()}
                      </span>
                    )}
                  </div>

                  {dealPricing.savings > 0 && (
                    <span className="bg-emerald-900/80 text-emerald-300 border border-emerald-600/50 text-xs font-bold px-3 py-1 rounded-xl">
                      Save ₹{dealPricing.savings.toLocaleString()}/{flashDealItem.unit || 'KG'} directly
                    </span>
                  )}

                  {/* Countdown Clock */}
                  <div className="flex items-center space-x-2 bg-black/50 px-3.5 py-1.5 rounded-xl border border-white/10">
                    <Clock size={14} className="text-amber-400" />
                    <span className="text-[11px] font-bold uppercase text-slate-400">Offer Ends In:</span>
                    <div className="font-mono text-xs font-black text-white tracking-widest">
                      {String(timeLeft.hours).padStart(2, '0')}:
                      {String(timeLeft.minutes).padStart(2, '0')}:
                      {String(timeLeft.seconds).padStart(2, '0')}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-3 pt-3">
                  <button
                    onClick={() => addToCart({ ...flashDealItem, availableQuantity: 100, price: dealPricing.price }, 1)}
                    className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm rounded-xl shadow-lg transition flex items-center space-x-2"
                  >
                    <span>Claim Deal & Add to Cart</span>
                    <ArrowRight size={15} />
                  </button>

                  <button
                    onClick={() => setQuickViewProduct(flashDealItem)}
                    className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs rounded-xl border border-white/20 transition"
                  >
                    Quick View Details
                  </button>
                </div>
              </div>

              {/* Right Produce Spotlight Photo */}
              <div className="lg:col-span-4 flex justify-center">
                <div className="relative w-full max-w-xs aspect-square rounded-2xl overflow-hidden border-2 border-amber-400/40 shadow-2xl bg-black/40">
                  <img
                    src={dealImage}
                    alt={flashDealItem.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-2 left-2 right-2 p-2 bg-slate-950/80 backdrop-blur-xs rounded-xl text-center text-[10px] font-bold text-amber-300">
                    100% Chemical-Free • Pure Neera Extraction
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Agricultural Categories Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Agricultural Crop Categories</h2>
              <p className="text-xs text-slate-500 mt-0.5">Explore authentic unadulterated farm produce harvested this season</p>
            </div>
            <Link to="/buyer/categories" className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center space-x-1">
              <span>View All 12 Categories</span>
              <ChevronRight size={15} />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
            {categories.slice(0, 6).map((cat) => (
              <Link
                key={cat.id}
                to={`/buyer/category/${encodeURIComponent(cat.name)}`}
                className="p-4 bg-white rounded-2xl border border-slate-200 hover:border-emerald-500 hover:shadow-md transition text-center space-y-2 group"
              >
                <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-800 mx-auto flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                  {cat.icon}
                </div>
                <h3 className="font-bold text-slate-800 text-xs group-hover:text-emerald-800">{cat.name}</h3>
                <p className="text-[10px] text-slate-400 line-clamp-1">{cat.desc}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* Palmyra Special Showcase with QuickView Support */}
        <section className="space-y-4">
          <div className="p-6 bg-gradient-to-r from-[#EAF6F0] via-[#DFF1E8] to-[#D2ECE0] border border-[#C8E4D6] rounded-3xl text-[#081E24] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="max-w-2xl space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#007D6B]">
                Heritage Tree of Life
              </span>
              <h2 className="text-2xl font-extrabold tracking-tight text-[#00353E]">
                Palmyra Heritage Products Showcase
              </h2>
              <p className="text-[#081E24]/80 text-xs leading-relaxed">
                Traditional products created by climber artisans in Udangudi and Thoothukudi: dark iron-rich Karupatti, sun-crystallized Panangarkandu, refreshing Nungu, and hand-woven leaf baskets.
              </p>
            </div>
            <Link
              to="/buyer/shop?category=Palmyra+Products"
              className="px-5 py-2.5 bg-[#007D6B] hover:bg-[#006657] text-white font-bold text-xs rounded-xl shrink-0 transition"
            >
              Browse All Palmyra (GI)
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {palmyraProducts.slice(0, 4).map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={(prod) => setQuickViewProduct(prod)}
              />
            ))}
          </div>
        </section>

        {/* GI Tagged Produce Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Geographical Indication (GI) Certified</h2>
                <span className="bg-amber-100 text-amber-900 text-xs px-2.5 py-0.5 rounded-full font-bold">
                  Authentic GI Origin
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">Statutory certified regional produce preserving traditional heritage taste</p>
            </div>
            <Link to="/buyer/shop?gi=true" className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center space-x-1">
              <span>Browse All GI Produce</span>
              <ChevronRight size={15} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {giProducts.slice(0, 4).map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={(prod) => setQuickViewProduct(prod)}
              />
            ))}
          </div>
        </section>

        {/* Value Guarantees / Why Buy From Velaan Bay FPO */}
        <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
              <CheckCircle2 size={20} />
            </div>
            <h3 className="text-sm font-bold text-slate-900">100% On-Farm Tested</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Every batch undergoes strict sensory, moisture, and chemical-free quality checks before dispatch.
            </p>
          </div>

          <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-2">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
              <Award size={20} />
            </div>
            <h3 className="text-sm font-bold text-slate-900">Verified GI Tag Origin</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Traceable directly to authentic geographic regions: Udangudi Panangkarupatti & Erode Manjal.
            </p>
          </div>

          <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-2">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center font-bold">
              <Percent size={20} />
            </div>
            <h3 className="text-sm font-bold text-slate-900">Zero Middlemen Markup</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Wholesale pricing direct from 1,200+ smallholder farmers with transparent margin accounting.
            </p>
          </div>

          <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-2">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
              <Truck size={20} />
            </div>
            <h3 className="text-sm font-bold text-slate-900">Farm-to-Door Logistics</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Standard FPO fleet delivery or direct pickup options from registered farm sites with zero delivery charge.
            </p>
          </div>
        </section>

        {/* B2B Institutional Client Assurance */}
        <section className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 border border-slate-800">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 p-6 bg-[#EAF6F0] border border-[#C8E4D6] rounded-3xl text-[#081E24]">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center space-x-2 bg-white border border-[#C8E4D6] px-3 py-1 rounded-full text-xs font-semibold text-[#007D6B]">
                <Store size={13} />
                <span>Trusted by Institutional Buyers Across Tamil Nadu</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#00353E]">
                Wholesale Procurement for Organic Stores, Co-operatives & Food Processors
              </h2>
              <p className="text-xs text-[#081E24]/80 leading-relaxed">
                Supporting commercial contracts with credit terms, bulk GST invoices, and delivery challan vehicle tracking. Active wholesale client: <strong className="text-[#007D6B]">{activeClient?.businessName || 'Aarogya Natural Stores'}</strong>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href="tel:+919443182740"
                className="px-4 py-2.5 bg-[#F5AE39] hover:bg-[#e59e28] text-[#081E24] font-bold text-xs rounded-xl transition shadow-xs"
              >
                Contact FPO Admin
              </a>
              <Link
                to="/buyer/wholesale"
                className="px-4 py-2.5 bg-[#007D6B] hover:bg-[#006657] text-white font-bold text-xs rounded-xl transition shadow-xs"
              >
                Wholesale B2B & RFQs
              </Link>
              <Link
                to="/buyer/profile"
                className="px-4 py-2.5 bg-white hover:bg-[#DFF1E8] text-[#00353E] font-semibold text-xs rounded-xl border border-[#C8E4D6] transition"
              >
                Manage B2B Account
              </Link>
            </div>
          </div>
        </section>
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

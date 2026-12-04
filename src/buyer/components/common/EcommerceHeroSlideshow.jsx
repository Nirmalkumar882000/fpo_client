import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ArrowRight,
  Flame,
  Award,
  ShieldCheck,
  CheckCircle2,
  Tag
} from 'lucide-react';
import { AUTHENTIC_PRODUCE_IMAGES } from '../../../shared/utils/produceImageResolver';

export const EcommerceHeroSlideshow = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const slides = [
    {
      id: 1,
      badge: 'GI Tag Certified (GI-438)',
      badgeColor: 'bg-amber-500',
      discountTag: '15% OFF Flash Harvest',
      title: 'Traditional Udangudi Karupatti (Palmyra Palm Jaggery)',
      subtitle: '100% Pure Neera • Traditional Firewood Boiling • Zero Sulphur & Chemical-Free',
      description: 'Handcrafted by hereditary climber artisans in Udangudi, Thoothukudi. Loaded with natural bioavailable iron, potassium, and magnesium.',
      fpoPrice: 380,
      mrp: 450,
      savings: 70,
      unit: 'KG',
      image: AUTHENTIC_PRODUCE_IMAGES.KARUPATTI,
      linkTo: '/buyer/shop?category=Palmyra+Products',
      ctaText: 'Shop Karupatti Now',
      producer: 'Arumugam Nadar & Sons, Udangudi',
      tagline: 'Direct Farmer Procurement'
    },
    {
      id: 2,
      badge: 'Pollachi Certified Origin',
      badgeColor: 'bg-emerald-600',
      discountTag: '23% OFF Farm Direct',
      title: 'Pollachi GI Sweet Tender Coconuts (Chowghat Orange)',
      subtitle: 'Harvested at Dawn from Kaveri River Basin • 450ml+ Naturally Sweet Electrolyte Water',
      description: 'Sourced directly from riverfront coconut plantations in Pollachi and Anaimalai. Rich in potassium, natural enzymes, and refreshing soft jelly kernel.',
      fpoPrice: 50,
      mrp: 65,
      savings: 15,
      unit: 'Piece',
      image: AUTHENTIC_PRODUCE_IMAGES.TENDER_COCONUT,
      linkTo: '/buyer/shop?category=Coconut',
      ctaText: 'Order Fresh Coconuts',
      producer: 'Velaan Bay Central Hub, Pollachi',
      tagline: 'Same-Day Farm Dispatch'
    },
    {
      id: 3,
      badge: 'Heritage 90-Day Crystallization',
      badgeColor: 'bg-amber-600',
      discountTag: '14% OFF Natural Sweetener',
      title: 'Pure Sun-Crystallized Panangarkandu (Palm Sugar Candy)',
      subtitle: 'Slow Crystallization in Earthen Pots • Low GI Ancient Therapeutic Sweetener',
      description: 'Traditional unrefined therapeutic palm candy crystals valued for cooling the body, soothing sore throats, and supporting child nutrition.',
      fpoPrice: 480,
      mrp: 560,
      savings: 80,
      unit: 'KG',
      image: AUTHENTIC_PRODUCE_IMAGES.PANANGARKANDU,
      linkTo: '/buyer/shop?category=Natural+Sweeteners',
      ctaText: 'Explore Palm Candy',
      producer: 'Member Palmyra Farmers Collective',
      tagline: '100% Natural Raw Crystals'
    },
    {
      id: 4,
      badge: 'Erode Manjal (GI-284)',
      badgeColor: 'bg-yellow-600',
      discountTag: '23% OFF Golden Spice',
      title: 'Curcumin-Rich Erode Cured Turmeric & Heritage Millets',
      subtitle: 'Guaranteed Curcumin > 3.8% • Unpolished Chettinad Desi Kambu Millets',
      description: 'Naturally steam-cured golden finger turmeric along with drought-hardy heritage pearl millets sourced from dryland organic farmer groups.',
      fpoPrice: 185,
      mrp: 240,
      savings: 55,
      unit: 'KG',
      image: AUTHENTIC_PRODUCE_IMAGES.TURMERIC,
      linkTo: '/buyer/shop?category=Spices',
      ctaText: 'Shop Spices & Millets',
      producer: 'Green Valley Organic Collective, Erode',
      tagline: 'Chemical-Free Laboratory Verified'
    }
  ];

  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => clearInterval(interval);
  }, [isPaused, slides.length]);

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % slides.length);
  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);

  const active = slides[currentSlide];

  return (
    <div
      className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-emerald-950 via-teal-900 to-slate-900 text-white shadow-xl border border-emerald-800/40"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Background with Ambient Gradient */}
      <div className="absolute inset-0 z-0">
        <img
          src={active.image}
          alt={active.title}
          className="w-full h-full object-cover opacity-25 scale-105 transition-all duration-1000 ease-out"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#042428]/95 via-[#05282d]/80 to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-emerald-600/20 via-transparent to-transparent" />
      </div>

      {/* Slide Content Grid */}
      <div className="relative z-10 max-w-7xl mx-auto px-10 sm:px-14 py-8 sm:py-14 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center min-h-[340px] sm:min-h-[420px]">
        {/* Left Text & Direct Price Difference */}
        <div className="lg:col-span-7 space-y-4">
          {/* Badges Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-extrabold text-white bg-rose-600 shadow-md">
              <Flame size={13} className="fill-white" />
              <span>{active.discountTag}</span>
            </span>

            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold text-white shadow-xs ${active.badgeColor}`}>
              {active.badge}
            </span>

            <span className="text-[11px] font-semibold text-emerald-300 bg-emerald-950/80 px-2.5 py-0.5 rounded-full border border-emerald-700/50">
              {active.tagline}
            </span>
          </div>

          {/* Slide Title */}
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight leading-tight text-white">
              {active.title}
            </h2>

              <p className="text-xs sm:text-sm text-emerald-200 font-semibold leading-relaxed">
                {active.subtitle}
              </p>

                <p className="text-xs text-slate-300 leading-relaxed line-clamp-2 max-w-xl">
                  {active.description}
                </p>

                {/* Real-time E-Commerce Price Difference Box */}
                  <div className="inline-flex flex-wrap items-center gap-4 p-3.5 bg-white/10 backdrop-blur-md rounded-2xl border border-white/15 shadow-sm">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-emerald-200/80 block">FPO Direct Sale Price</span>
                      <div className="flex items-baseline space-x-2">
                          <span className="text-2xl font-black text-[#f59e0b] font-mono tabular-nums">
                            ₹{active.fpoPrice.toLocaleString()}
                          </span>
                            <span className="text-xs text-slate-300">/{active.unit}</span>
                            <span className="text-sm text-slate-400 line-through font-mono tabular-nums">
                              ₹{active.mrp.toLocaleString()}
                            </span>
                          </div>
                      </div>

                      <div className="h-9 w-px bg-white/15 hidden sm:block" />

                      <div>
                          <span className="text-[10px] uppercase font-bold text-[#f59e0b] block">Instant Savings</span>
                          <span className="text-xs font-bold text-white flex items-center space-x-1">
                            <Sparkles size={13} className="text-[#f59e0b]" />
                            <span>You Save ₹{active.savings}/{active.unit}</span>
                          </span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <Link
                        to={active.linkTo}
                        className="px-6 py-3 bg-[#f59e0b] hover:bg-[#d97706] text-slate-950 font-bold text-xs sm:text-sm rounded-xl shadow-sm transition flex items-center space-x-2"
                      >
                        <span>{active.ctaText}</span>
                        <ArrowRight size={15} />
                      </Link>

                        <span className="text-xs text-emerald-100/80 hidden sm:inline">
                          Producer: <strong className="text-white">{active.producer}</strong>
                        </span>
                    </div>
                  </div>

                  {/* Right High-Impact Produce Visual */}
                  <div className="lg:col-span-5 flex justify-center">
                    <div className="relative group/visual w-full max-w-sm aspect-[4/3] rounded-3xl overflow-hidden border-2 border-emerald-500/40 shadow-2xl bg-slate-900/80">
                      <img
                        src={active.image}
                        alt={active.title}
                        className="w-full h-full object-cover group-hover/visual:scale-105 transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-4">
                        <div className="flex items-center justify-between w-full text-xs">
                          <div>
                            <span className="text-[10px] font-bold uppercase text-emerald-400 block">100% Authentic Produce</span>
                            <p className="font-bold text-white">{active.producer}</p>
                          </div>
                          <span className="bg-emerald-900/90 text-emerald-200 text-[10px] px-2.5 py-1 rounded-full font-bold border border-emerald-500/40">
                            QC Verified
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Manual Slide Controls */}
                <button
                  onClick={prevSlide}
                  className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 p-1.5 sm:p-2.5 rounded-full bg-black/50 hover:bg-black/80 text-white backdrop-blur-md border border-white/10 transition z-20"
                  title="Previous Slide"
                >
                  <ChevronLeft size={18} />
                </button>

                <button
                  onClick={nextSlide}
                  className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 p-1.5 sm:p-2.5 rounded-full bg-black/50 hover:bg-black/80 text-white backdrop-blur-md border border-white/10 transition z-20"
                  title="Next Slide"
                >
                  <ChevronRight size={18} />
                </button>

                {/* Slide Navigation Dots */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center space-x-2">
                  {slides.map((s, idx) => (
                    <button
                      key={s.id}
                      onClick={() => setCurrentSlide(idx)}
                      className={`h-2 rounded-full transition-all duration-300 ${currentSlide === idx ? 'w-8 bg-emerald-400' : 'w-2 bg-white/40 hover:bg-white/70'
                        }`}
                      title={`Slide ${idx + 1}: ${s.title}`}
                    />
                  ))}
                </div>
              </div>
              );
};

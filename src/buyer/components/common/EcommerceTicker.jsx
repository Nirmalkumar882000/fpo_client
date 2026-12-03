import React, { useState, useEffect } from 'react';
import { Sparkles, Tag, Truck, ShieldCheck, Flame, Bell } from 'lucide-react';

export const EcommerceTicker = () => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const announcements = [
    {
      icon: '🌾',
      tag: 'HARVEST DISPATCH',
      text: 'Fresh Udangudi Karupatti blocks harvested & cured today — 100% chemical-free neera.',
      highlight: 'Save ₹70/KG'
    },
    {
      icon: '🏷️',
      tag: 'DISCOUNT COUPON',
      text: 'Apply coupon code "FARMDIRECT10" at checkout for 10% instant wholesale discount.',
      highlight: 'Code: FARMDIRECT10'
    },
    {
      icon: '🥥',
      tag: 'MORNING BATCH',
      text: 'Pollachi Sweet Tender Coconuts: 450ml+ naturally sweet electrolyte water.',
      highlight: 'Only ₹50/Piece'
    },
    {
      icon: '🚚',
      tag: 'FREE LOGISTICS',
      text: 'Free farm-to-hub delivery across Western Tamil Nadu for orders above ₹1,500.',
      highlight: 'Zero Freight Fee'
    },
    {
      icon: '🛡️',
      tag: 'GI TAG AUTHENTICITY',
      text: 'Government certified GI tags: Udangudi Panangkarupatti (GI-438) & Erode Manjal (GI-284).',
      highlight: '100% Traceable'
    }
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % announcements.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [announcements.length]);

  const current = announcements[currentIndex];

  return (
    <div className="bg-[#DFF1E8] text-[#081E24] border-y border-[#C8E4D6] py-2 px-4 overflow-hidden">
      <div className="max-w-7xl mx-auto flex items-center justify-between text-xs">
        {/* Left Live Badge */}
        <div className="flex items-center space-x-2 shrink-0 pr-4 border-r border-[#C8E4D6] hidden sm:flex">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#007D6B] opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#007D6B]"></span>
          </span>
          <span className="text-[10px] font-black uppercase tracking-widest text-[#007D6B] font-mono">
            LIVE MARKETPLACE FEED
          </span>
        </div>

        {/* Sliding Announcement Content */}
        <div className="flex-1 px-2 sm:px-4 flex items-center justify-center sm:justify-start space-x-2 overflow-hidden">
          <span className="text-base shrink-0">{current.icon}</span>
          <span className="bg-[#007D6B] text-white text-[9.5px] font-extrabold uppercase px-2 py-0.5 rounded-md shrink-0">
            {current.tag}
          </span>
          <p className="text-[#081E24] font-medium text-xs truncate max-w-xl">
            {current.text}
          </p>
          <span className="bg-[#F5AE39]/25 text-[#081E24] border border-[#F5AE39]/50 text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0 hidden md:inline-flex items-center space-x-1">
            <Flame size={10} className="fill-[#b45309] text-[#b45309]" />
            <span>{current.highlight}</span>
          </span>
        </div>

        {/* Right Switch / Navigation Pills */}
        <div className="flex items-center space-x-1 shrink-0 pl-3">
          {announcements.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentIndex(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                currentIndex === idx ? 'w-5 bg-emerald-400' : 'w-1.5 bg-emerald-800 hover:bg-emerald-600'
              }`}
              title={`Notice ${idx + 1}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

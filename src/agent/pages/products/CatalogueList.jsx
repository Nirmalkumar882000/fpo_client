import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Award,
  ShieldCheck,
  Eye,
  CheckCircle,
  XCircle,
  ExternalLink,
  Plus
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { resolveProduceImage } from '../../../shared/utils/produceImageResolver';

const getProduceThumbnail = (name = '', cat = '', existingImg = '') => {
  return resolveProduceImage({ name, category: cat, images: existingImg ? [existingImg] : [] }, cat);
};

export const CatalogueList = () => {
  const { products, updateProductPricing, fpo } = useApp();
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Product Catalogue Master</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Live Catalogue View
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Catalogued agriculture produce prepared for B2B/B2C Buyer Portal sync. Includes GI badges and scenario attributes.
          </p>
        </div>

        <button
          onClick={() => navigate('/agent/pricing')}
          className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-xl shadow-sm transition"
        >
          Manage Prices & Margins (F06/F20)
        </button>
      </div>

      {/* Grid of Product Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {products.map((prod) => (
          <div
            key={prod.id}
            className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between"
          >
            <div>
              {/* Product Image & Badges */}
              <div className="relative h-44 bg-slate-100 overflow-hidden">
                <img
                  src={getProduceThumbnail(prod.name, prod.category, prod.images?.[0] || prod.image)}
                  alt={prod.name}
                  onError={(e) => {
                    e.currentTarget.src = getProduceThumbnail(prod.name, prod.category, '');
                  }}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />

                {/* Scenario Badge */}
                <div className="absolute top-2.5 left-2.5">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold shadow-sm ${
                    prod.scenario === 'Scenario A'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-sky-700 text-white'
                  }`}>
                    {prod.scenario}
                  </span>
                </div>

                {/* GI and FPO Badges */}
                <div className="absolute top-2.5 right-2.5 flex flex-col items-end space-y-1">
                  {prod.giTag && (
                    <span className="bg-amber-500 text-white text-[10px] px-2 py-0.5 rounded-full font-bold shadow-sm flex items-center space-x-1">
                      <Award size={10} />
                      <span>GI Certified</span>
                    </span>
                  )}
                  {prod.fpoTag && (
                    <span className="bg-emerald-900/80 backdrop-blur-sm text-emerald-200 text-[10px] px-2 py-0.5 rounded-full font-semibold">
                      FPO Assured
                    </span>
                  )}
                </div>

                {/* Zero Stock Alert */}
                {prod.availableQuantity === 0 && (
                  <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-3 text-center">
                    <span className="bg-rose-600 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                      {prod.scenario === 'Scenario A' ? 'Zero Qty (Hidden)' : 'Out of Stock'}
                    </span>
                  </div>
                )}
              </div>

              {/* Body */}
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>{prod.category}</span>
                  <span className="font-semibold text-slate-700">{prod.availableQuantity} {prod.unit} left</span>
                </div>

                <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-1">{prod.name}</h3>

                <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                  {prod.description}
                </p>

                {/* Display Identity (A-I6 / B-I6) */}
                <div className="pt-2 border-t border-slate-100 text-[11px]">
                  <span className="text-slate-400">Sold Under: </span>
                  <strong className="text-slate-800">{prod.sellerName}</strong>
                </div>
              </div>
            </div>

            {/* Price Footer */}
            <div className="p-4 pt-2 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 block">Buyer Price</span>
                <span className="text-base font-bold text-emerald-900">
                  ₹{prod.salesPrice}/{prod.unit}
                </span>
              </div>

              <button
                onClick={() => navigate('/agent/pricing')}
                className="px-2.5 py-1.5 bg-white border border-slate-200 text-slate-700 hover:text-emerald-700 text-xs font-semibold rounded-lg shadow-2xs transition"
              >
                Edit Price
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

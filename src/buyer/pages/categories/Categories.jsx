import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useBuyer } from '../../context/BuyerContext';
import { ProductCard } from '../../components/products/ProductCard';
import { isBuyerListable } from '../../../shared/utils/inventoryStock';

export const Categories = () => {
  const { categories, products } = useBuyer();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Agricultural Crop Categories</h1>
        <p className="text-xs text-slate-500 mt-1">
          Explore produce categorized by crop family, GI origin, and processing methods.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {categories.map((cat) => {
          const count = products.filter(p => p.category === cat.name && isBuyerListable(p)).length;
          return (
            <Link
              key={cat.id}
              to={`/buyer/category/${encodeURIComponent(cat.name)}`}
              className="bg-white p-6 rounded-2xl border border-slate-200 hover:border-emerald-500 hover:shadow-md transition flex flex-col justify-between group"
            >
              <div className="space-y-3">
                <span className="text-4xl block group-hover:scale-110 transition-transform">
                  {cat.icon}
                </span>
                <h3 className="font-bold text-slate-900 text-base group-hover:text-emerald-800">
                  {cat.name}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {cat.desc}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs mt-4">
                <span className="font-semibold text-emerald-800">{count} Produce Items</span>
                <span className="text-slate-400 font-bold group-hover:text-emerald-700">Browse →</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export const CategoryDetail = () => {
  const { id } = useParams();
  const { categories, products } = useBuyer();

  const categoryName = decodeURIComponent(id || '');
  const categoryInfo = categories.find(c => c.name.toLowerCase() === categoryName.toLowerCase());
  const categoryProducts = products.filter(
    p => p.category.toLowerCase() === categoryName.toLowerCase() && isBuyerListable(p)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
      <Link
        to="/buyer/categories"
        className="text-xs font-semibold text-slate-500 hover:text-emerald-700 flex items-center space-x-1.5 transition"
      >
        <ArrowLeft size={14} />
        <span>Back to All Categories</span>
      </Link>

      <div className="p-6 bg-emerald-950 text-white rounded-3xl space-y-2">
        <span className="text-3xl block">{categoryInfo?.icon || '🌾'}</span>
        <h1 className="text-2xl font-bold tracking-tight">{categoryName}</h1>
        <p className="text-slate-300 text-xs max-w-xl">
          {categoryInfo?.desc || 'Farm fresh produce directly supplied by member farmers.'}
        </p>
      </div>

      {categoryProducts.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
          <p className="font-semibold text-slate-600">No active produce listed under {categoryName}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categoryProducts.map(prod => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>
      )}
    </div>
  );
};

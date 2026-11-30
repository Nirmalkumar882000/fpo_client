import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, ArrowRight } from 'lucide-react';
import { useBuyer } from '../../context/BuyerContext';
import { ProductCard } from '../../components/products/ProductCard';

export const Wishlist = () => {
  const { wishlist } = useBuyer();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Saved Produce Wishlist</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          {wishlist.length} item(s) saved for upcoming farm harvest orders
        </p>
      </div>

      {wishlist.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200 space-y-3">
          <Heart className="w-12 h-12 text-slate-300 mx-auto" />
          <h2 className="text-base font-bold text-slate-800">Your Wishlist is Empty</h2>
          <p className="text-xs text-slate-400">Save your favorite seasonal palmyra products and heritage spices.</p>
          <Link
            to="/buyer/shop"
            className="inline-flex items-center space-x-1.5 px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition mt-2"
          >
            <ShoppingBag size={14} />
            <span>Discover Farm Produce</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {wishlist.map((prod) => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>
      )}
    </div>
  );
};

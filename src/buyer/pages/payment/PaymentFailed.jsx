import React from 'react';
import { Link } from 'react-router-dom';
import { XCircle, ArrowLeft, RotateCcw } from 'lucide-react';

export const PaymentFailed = () => {
  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center space-y-6">
      <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-700 mx-auto flex items-center justify-center animate-in zoom-in duration-300">
        <XCircle size={36} />
      </div>

      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Payment Cancelled</h1>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          As defined in <strong>Flow F10 & Decision D12</strong>, cancelling the payment automatically releases the reserved stock back to the available inventory.
        </p>
      </div>

      <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-800 space-y-1">
        <p className="font-bold">No Charge Incurred</p>
        <p className="text-[11px] text-rose-700">
          Your card or UPI account was not debited. Locked produce stock has been restored to the farmers collective pool.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
        <Link
          to="/buyer/cart"
          className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center justify-center space-x-1.5"
        >
          <RotateCcw size={14} />
          <span>Return to Cart & Retry</span>
        </Link>
        <Link
          to="/buyer/shop"
          className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition flex items-center justify-center"
        >
          Browse Marketplace
        </Link>
      </div>
    </div>
  );
};

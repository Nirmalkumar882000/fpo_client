import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Award, Heart, ArrowRightLeft } from 'lucide-react';
import { useBuyer } from '../../context/BuyerContext';

export const Footer = () => {
  const { fpo } = useBuyer();

  return (
    <footer className="bg-slate-900 text-slate-300 font-sans border-t border-slate-800">
      {/* Upper features */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 border-b border-slate-800 text-xs">
        <div className="space-y-3">
          <div className="flex items-center space-x-2">
            <span className="text-3xl">{fpo?.logo || '🌾'}</span>
            <span className="font-bold text-white text-base">{fpo?.shortTitle || fpo?.name || 'Velaan Bay'}</span>
          </div>
          <p className="text-slate-400 leading-relaxed">
            {fpo?.description || 'Direct B2B marketplace powered by verified Farmers Producer Organisation. Connecting marginal palmyra, coconut, and spice farmers directly with buyers across India.'}
          </p>
          <div className="pt-1">
            <span className="text-[10px] text-emerald-400 font-mono bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
              GST: {fpo?.gstNumber || '33AABCV1234F1Z8'}
            </span>
          </div>
        </div>

        <div>
          <h3 className="font-bold text-white uppercase tracking-wider mb-3">Popular Categories</h3>
          <ul className="space-y-2 text-slate-400">
            <li><Link to="/buyer/category/Palmyra Products" className="hover:text-emerald-400">Udangudi Karupatti (Palm Jaggery)</Link></li>
            <li><Link to="/buyer/category/Natural Sweeteners" className="hover:text-emerald-400">Panangarkandu (Palm Candy)</Link></li>
            <li><Link to="/buyer/category/Coconut & Cold Pressed Oils" className="hover:text-emerald-400">Pollachi Tender Coconuts</Link></li>
            <li><Link to="/buyer/category/Palmyra Products" className="hover:text-emerald-400">Nungu (Ice Apple Fruit)</Link></li>
            <li><Link to="/buyer/category/Organic Spices & Herbs" className="hover:text-emerald-400">GI Erode Manjal (Turmeric)</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-bold text-white uppercase tracking-wider mb-3">Buyer Assistance</h3>
          <ul className="space-y-2 text-slate-400">
            <li><Link to="/buyer/shop" className="hover:text-emerald-400">Marketplace Catalogue</Link></li>
            <li><Link to="/buyer/orders" className="hover:text-emerald-400">Track My Orders</Link></li>
            <li><Link to="/buyer/invoices" className="hover:text-emerald-400">Download Tax Invoices</Link></li>
            <li><Link to="/buyer/complaints" className="hover:text-emerald-400">Lodge Quality Complaint</Link></li>
            <li><Link to="/buyer/sync" className="hover:text-emerald-400">Agent Portal Sync Tool</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-bold text-white uppercase tracking-wider mb-3">FPO Hub Contact</h3>
          <p className="text-slate-400 leading-relaxed">
            {fpo?.address || 'SF No. 248/2, Pollachi Main Road, Udumalpet, Tiruppur, Tamil Nadu - 642126'}
          </p>
          <p className="text-emerald-400 font-semibold mt-2">Phone: {fpo?.contactNumber || '+91 94431 82740'}</p>
          <p className="text-slate-400">Email: {fpo?.email || 'admin@velaanbay.com'}</p>
          {fpo?.bankDetails && (
            <p className="text-[10px] text-slate-500 mt-1">
              Bank: {fpo.bankDetails.bankName} • {fpo.bankDetails.branch}
            </p>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-2">
        <p>© 2026 {fpo?.name || 'Velaan Bay Farmers Producer Organisation'}. All Rights Reserved.</p>
        <p className="flex items-center space-x-1">
          <span>Compliant with statutory FPO guidelines</span>
          <span>•</span>
          <span className="text-emerald-400">LocalStorage Connected</span>
        </p>
      </div>
    </footer>
  );
};

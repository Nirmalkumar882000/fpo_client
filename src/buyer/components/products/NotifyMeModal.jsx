import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, BellRing, CheckCircle2, MessageSquare, Smartphone, PackagePlus } from 'lucide-react';
import { useBuyer } from '../../context/BuyerContext';
import { resolveProduceImage } from '../../../shared/utils/produceImageResolver';

export const NotifyMeModal = ({ product, isOpen, onClose, onSubmitted }) => {
  const { activeClient, requestStockNotification } = useBuyer();

  const [buyerName, setBuyerName] = useState('');
  const [buyerBusinessName, setBuyerBusinessName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [requestedQuantity, setRequestedQuantity] = useState(25);
  const [neededByDate, setNeededByDate] = useState('');
  const [preferredChannel, setPreferredChannel] = useState('WhatsApp Web');
  const [notes, setNotes] = useState('');
  const [submittedReq, setSubmittedReq] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setSubmittedReq(null);
      setBuyerName(activeClient?.name || '');
      setBuyerBusinessName(activeClient?.businessName || '');
      setBuyerPhone(activeClient?.phone || '+91 98432 55410');
      setBuyerEmail(activeClient?.email || '');
      setRequestedQuantity(Math.max(Number(product?.minOrderQty) || 1, 25));
      setNotes('');
    }
  }, [isOpen, activeClient, product]);

  if (!isOpen || !product) return null;

  const displayImage = resolveProduceImage(product);

  const handleSubmit = (e) => {
    e.preventDefault();
    const created = requestStockNotification({
      product,
      buyerName,
      buyerBusinessName,
      buyerPhone,
      buyerEmail,
      requestedQuantity,
      neededByDate,
      preferredChannel,
      notes
    });
    setSubmittedReq(created);
    if (onSubmitted) onSubmitted(created);
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-slate-950/70 backdrop-blur-sm">
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full max-h-[92vh] sm:max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="px-4 py-3 sm:px-6 sm:py-4 bg-gradient-to-r from-amber-50 to-emerald-50 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
              <BellRing size={18} />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Notify Me When Back in Stock (C12)</h3>
              <p className="text-[11px] text-slate-600">Submit restock request directly to Velaan Bay FPO Inventory Desk</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-white/80"
          >
            <X size={18} />
          </button>
        </div>

        {submittedReq ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
              <CheckCircle2 size={28} />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-full">
                Request Logged: {submittedReq.id}
              </span>
              <h4 className="text-base font-extrabold text-slate-900 mt-2">
                We'll Alert You as Soon as Stock Arrives!
              </h4>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                FPO Inventory Agents have received your request for{' '}
                <strong>{submittedReq.requestedQuantity} {submittedReq.unit}</strong> of{' '}
                <strong>{submittedReq.productName}</strong> via <strong>{submittedReq.preferredChannel}</strong> ({submittedReq.buyerPhone}).
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-xs"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
            {/* Produce Preview */}
            <div className="flex items-center space-x-3 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
              <img
                src={displayImage}
                alt={product.name}
                onError={(e) => {
                  e.currentTarget.src = resolveProduceImage(product.name, product.category);
                }}
                className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
              />
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase text-rose-700 bg-rose-50 px-2 py-0.5 rounded">
                  Currently Out of Stock
                </span>
                <p className="text-xs font-bold text-slate-900 truncate mt-1">{product.name}</p>
                <p className="text-[11px] text-slate-500 font-mono">
                  ₹{Number(product.salesPrice || product.price || 0).toLocaleString('en-IN')}/{product.unit || 'KG'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Buyer Contact Name *</label>
                <input
                  type="text"
                  required
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Enterprise / Store Name</label>
                <input
                  type="text"
                  value={buyerBusinessName}
                  onChange={(e) => setBuyerBusinessName(e.target.value)}
                  placeholder="Optional (B2B Wholesale)"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mobile / WhatsApp Number *</label>
                <input
                  type="text"
                  required
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Needed Quantity ({product.unit || 'KG'}) *
                </label>
                <div className="relative">
                  <PackagePlus size={14} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="number"
                    min="1"
                    required
                    value={requestedQuantity}
                    onChange={(e) => setRequestedQuantity(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notify Me Via *</label>
                <select
                  value={preferredChannel}
                  onChange={(e) => setPreferredChannel(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  <option value="WhatsApp Web">WhatsApp Web + Portal Alert</option>
                  <option value="SMS">SMS Alert + Portal Alert</option>
                  <option value="In-App Alert">In-App Portal Alert Only</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Required By Date (Optional)</label>
                <input
                  type="date"
                  value={neededByDate}
                  onChange={(e) => setNeededByDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-semibold text-slate-700 mb-1">Special Grading / Packaging Request</label>
              <textarea
                rows="2"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Need bulk 50KG jute sacks or export-grade Grade A lot for wholesale dispatch..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl text-center"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs rounded-xl shadow-sm flex items-center justify-center space-x-1.5"
              >
                <BellRing size={14} />
                <span>Send Restock Request to Agent</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
};

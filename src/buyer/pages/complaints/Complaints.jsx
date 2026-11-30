import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Upload,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import { useBuyer } from '../../context/BuyerContext';

export const Complaints = () => {
  const [searchParams] = useSearchParams();
  const preselectedOrderId = searchParams.get('orderId') || '';
  const navigate = useNavigate();

  const { orders, complaints, submitComplaint } = useBuyer();

  const [orderId, setOrderId] = useState(preselectedOrderId || (orders[0]?.id || ''));
  const selectedOrder = orders.find(o => o.id === orderId) || orders[0];

  const [category, setCategory] = useState('Poor Quality / Moisture Damage');
  const [description, setDescription] = useState('');
  const [photoUrl, setPhotoUrl] = useState('https://images.unsplash.com/photo-1584473457406-6240486418e9?auto=format&fit=crop&w=600&q=80');
  const [submittedMessage, setSubmittedMessage] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedOrder) return;

    submitComplaint({
      orderId: selectedOrder.id,
      productId: selectedOrder.items?.[0]?.productId || 'PROD-001',
      productName: selectedOrder.items?.[0]?.productName || 'Agricultural Produce',
      supplierName: selectedOrder.items?.[0]?.sellerName || 'FPO Supplier',
      scenario: selectedOrder.scenario || 'Scenario A',
      category,
      description,
      photos: [photoUrl]
    });

    setSubmittedMessage(true);
    setDescription('');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Quality Complaints & Dispute Center</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Report produce defects, moisture issues, or transit damage under FPO Governance Flows F15 & F25
        </p>
      </div>

      {submittedMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start space-x-3 text-xs">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-emerald-950">Complaint Registered Successfully!</p>
            <p className="text-emerald-800 mt-0.5">
              The FPO Quality Assurance team has been notified. For Scenario A produce, verified defects will trigger supplier listing tag suspensions (Flow F15).
            </p>
          </div>
        </div>
      )}

      {/* Lodging Form */}
      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
          <AlertTriangle size={16} className="text-amber-600" />
          <span>Lodge Quality Complaint on Delivered Order</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Select Delivered Order</label>
            <select
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {orders.map(o => (
                <option key={o.id} value={o.id}>
                  {o.id} - {o.items?.[0]?.productName} [{o.scenario}]
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Defect Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="Poor Quality / Moisture Damage">Poor Quality / Moisture Damage</option>
              <option value="Damaged Produce in Transit">Damaged Produce in Transit</option>
              <option value="Incorrect Weight / Quantity Count">Incorrect Weight / Quantity Count</option>
              <option value="Wrong Variety Delivered">Wrong Variety Delivered</option>
              <option value="Adulteration / Foreign Impurities">Adulteration / Foreign Impurities</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Detailed Description of Issue</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
              placeholder="e.g. Surface dampness and broken pieces in palm jaggery batch..."
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Defect Photo URL / Upload Evidence</label>
            <input
              type="text"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>

        <button
          type="submit"
          className="px-6 py-2.5 bg-rose-700 hover:bg-rose-800 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center space-x-1.5"
        >
          <AlertTriangle size={15} />
          <span>Submit Quality Complaint (F15 / F25)</span>
        </button>
      </form>

      {/* Complaint History */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900">Your Lodged Complaints ({complaints.length})</h3>
        {complaints.length === 0 ? (
          <p className="text-xs text-slate-400 bg-white p-6 rounded-2xl border border-slate-200 text-center">
            No complaints filed. All produce delivered successfully.
          </p>
        ) : (
          <div className="space-y-3">
            {complaints.map(comp => (
              <div key={comp.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs text-xs space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-mono font-bold text-slate-900">{comp.id} • Order {comp.orderId}</span>
                  <span className="px-2 py-0.5 rounded-full font-bold bg-amber-50 text-amber-800 text-[10px]">
                    {comp.status}
                  </span>
                </div>
                <p className="font-semibold text-rose-800">{comp.category}</p>
                <p className="text-slate-600">"{comp.description}"</p>
                <div className="pt-2 border-t border-slate-100 flex justify-between text-[11px] text-slate-500">
                  <span>Scenario: {comp.scenario}</span>
                  <span className="font-semibold text-emerald-800">Outcome: {comp.outcome || 'Investigation Pending'}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

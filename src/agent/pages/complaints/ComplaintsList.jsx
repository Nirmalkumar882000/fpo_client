import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Eye,
  Camera,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';

export const ComplaintsList = () => {
  const { complaints, resolveComplaint } = useApp();

  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [isValid, setIsValid] = useState(true);
  const [outcome, setOutcome] = useState('Replacement'); // Replacement, Credit Note, Refund
  const [notes, setNotes] = useState('');

  const handleOpenResolve = (comp) => {
    setSelectedComplaint(comp);
    setIsValid(true);
    setOutcome('Replacement');
    setNotes(comp.investigationNotes || '');
    setIsResolveModalOpen(true);
  };

  const handleSaveResolution = (e) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    resolveComplaint(selectedComplaint.id, isValid, outcome, notes);
    setIsResolveModalOpen(false);
  };

  const columns = [
    {
      header: 'Complaint ID & Date',
      accessor: 'id',
      render: (row) => (
        <div>
          <span className="font-mono font-bold text-slate-900">{row.id}</span>
          <p className="text-[11px] text-slate-400 mt-0.5">{row.complaintDate}</p>
        </div>
      )
    },
    {
      header: 'Order & Buyer',
      accessor: 'orderId',
      render: (row) => (
        <div className="text-xs">
          <p className="font-mono font-bold text-slate-800">{row.orderId}</p>
          <p className="text-slate-500">{row.buyerName}</p>
        </div>
      )
    },
    {
      header: 'Crop & Scenario',
      accessor: 'productName',
      render: (row) => (
        <div className="text-xs">
          <span className="font-bold text-slate-900">{row.productName}</span>
          <p className="text-[10px] text-slate-500">{row.supplierName}</p>
          <span className={`inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold ${
            row.scenario === 'Scenario A' ? 'bg-emerald-50 text-emerald-800' : 'bg-sky-50 text-sky-800'
          }`}>
            {row.scenario}
          </span>
        </div>
      )
    },
    {
      header: 'Category & Defect Issue',
      accessor: 'category',
      render: (row) => (
        <div className="text-xs max-w-xs">
          <span className="font-semibold text-rose-800">{row.category}</span>
          <p className="text-[11px] text-slate-600 line-clamp-1">{row.description}</p>
        </div>
      )
    },
    {
      header: 'Tag Action (F15 / F25)',
      accessor: 'tagActionTaken',
      render: (row) => (
        <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
          row.tagActionTaken?.includes('Removed')
            ? 'bg-rose-50 text-rose-800 border border-rose-200'
            : 'bg-slate-100 text-slate-600'
        }`}>
          {row.tagActionTaken || 'Pending'}
        </span>
      )
    },
    {
      header: 'Status & Outcome',
      accessor: 'status',
      render: (row) => (
        <div className="text-xs">
          <span className="font-semibold text-slate-800">{row.status}</span>
          {row.outcome && <p className="text-[10px] text-emerald-700 font-bold">Outcome: {row.outcome}</p>}
        </div>
      )
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <button
          onClick={() => handleOpenResolve(row)}
          className="px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-xs rounded-lg transition"
        >
          Investigate & Decide
        </button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Quality Complaints & Tag Governance</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Flows F15 & F25
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Scenario A: Valid complaints immediately remove the supplier's FPO and GI tags (Flow F15). Scenario B: Formal investigation without automatic tag penalty (Flow F25).
          </p>
        </div>
      </div>

      {/* Complaints Table */}
      <DataTable
        columns={columns}
        data={complaints}
        searchPlaceholder="Search complaint ID, order, crop, buyer..."
      />

      {/* Resolve Complaint Modal */}
      <Modal
        isOpen={isResolveModalOpen}
        onClose={() => setIsResolveModalOpen(false)}
        title={`Investigate Complaint: ${selectedComplaint?.id}`}
        subtitle={`Scenario: ${selectedComplaint?.scenario} • Produce: ${selectedComplaint?.productName}`}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveResolution} className="space-y-4">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Buyer Issue:</span>
              <span className="font-bold text-rose-800">{selectedComplaint?.category}</span>
            </div>
            <p className="text-slate-600 leading-relaxed bg-white p-2 rounded border border-slate-200">
              "{selectedComplaint?.description}"
            </p>
            {selectedComplaint?.photos?.[0] && (
              <div className="pt-2">
                <span className="text-[10px] text-slate-400 block mb-1">Attached Photo Evidence:</span>
                <img
                  src={selectedComplaint.photos[0]}
                  alt="Defect photo"
                  className="rounded-lg max-h-36 object-cover border border-slate-200"
                />
              </div>
            )}
          </div>

          {/* Validation decision */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
              Investigation Verdict (Decision D18 / D29)
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIsValid(true)}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                  isValid
                    ? 'bg-rose-700 text-white border-rose-700 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Complaint Valid (Defect Found)
              </button>
              <button
                type="button"
                onClick={() => setIsValid(false)}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                  !isValid
                    ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Complaint Rejected (Normal Transit)
              </button>
            </div>

            {isValid && selectedComplaint?.scenario === 'Scenario A' && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-950 flex items-start space-x-2">
                <ShieldAlert size={16} className="text-rose-600 shrink-0 mt-0.5" />
                <p>
                  <strong>Flow F15 Automatic Rule:</strong> Marking this Scenario A complaint as Valid will immediately <strong>remove FPO and GI tags</strong> from this supplier's catalogue listing to safeguard marketplace credibility.
                </p>
              </div>
            )}
          </div>

          {isValid && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Buyer Remediation Outcome</label>
              <select
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold"
              >
                <option value="Replacement Batch">Replacement Produce Batch Dispatched</option>
                <option value="Credit Note">Credit Note Issued to Buyer Ledger</option>
                <option value="Full Refund">Full Payment Refund Processed</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Investigation Notes & Action Plan</label>
            <textarea
              rows={2}
              required
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="e.g. Batch inspected. Moisture ingress occurred during transit. Agreed on replacement."
            />
          </div>

          <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsResolveModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-semibold rounded-xl hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-sm transition"
            >
              Finalize Investigation Decision
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

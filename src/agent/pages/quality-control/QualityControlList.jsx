import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Camera,
  ClipboardCheck,
  Plus,
  ShieldCheck,
  Award
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';

export const QualityControlList = () => {
  const [searchParams] = useSearchParams();
  const preselectedOfferId = searchParams.get('offerId');

  const { qcRecords, offers, submitQcInspection } = useApp();

  const [isModalOpen, setIsModalOpen] = useState(!!preselectedOfferId);
  const [selectedOfferId, setSelectedOfferId] = useState(preselectedOfferId || (offers[0]?.id || ''));

  const activeOffer = offers.find(o => o.id === selectedOfferId) || offers[0];

  const [formData, setFormData] = useState({
    decision: 'Full Pass', // Full Pass (D06 Yes), Partial Acceptance (D06 No), Rejected (D05 No)
    goodQuantity: activeOffer ? activeOffer.quantity : 100,
    rejectedQuantity: 0,
    grade: 'Grade A+ (Premium Export Quality)',
    qcStaff: 'M. Thangavel (QC Officer)',
    qcNotes: 'All physical inspection parameters verified within standard tolerances.',
    parameter1_val: '7.8%',
    parameter2_val: 'Sweet, natural earthy palmyra aroma',
    parameter3_val: '0.2% (Well below 1% limit)',
    photoUrl: activeOffer?.images?.[0] || activeOffer?.image || 'https://images.unsplash.com/photo-1608686207856-001b95cf60ca?auto=format&fit=crop&w=600&q=80'
  });

  const handleOpenInspection = (offerId) => {
    setSelectedOfferId(offerId);
    const off = offers.find(o => o.id === offerId);
    if (off) {
      setFormData({
        decision: 'Full Pass',
        goodQuantity: off.quantity,
        rejectedQuantity: 0,
        grade: 'Grade A+ (Premium Export Quality)',
        qcStaff: 'M. Thangavel (QC Officer)',
        qcNotes: 'Inspected on site. Complies with APMC & FPO specifications.',
        parameter1_val: '8.1%',
        parameter2_val: 'Characteristic natural aroma',
        parameter3_val: '0.3%',
        photoUrl: off.images?.[0] || ''
      });
    }
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (preselectedOfferId) {
      handleOpenInspection(preselectedOfferId);
    }
  }, [preselectedOfferId]);

  const handleDecisionChange = (decision) => {
    const totalQty = activeOffer ? activeOffer.quantity : 100;
    if (decision === 'Full Pass') {
      setFormData(prev => ({
        ...prev,
        decision,
        goodQuantity: totalQty,
        rejectedQuantity: 0
      }));
    } else if (decision === 'Partial Acceptance') {
      const good = Math.round(totalQty * 0.9);
      setFormData(prev => ({
        ...prev,
        decision,
        goodQuantity: good,
        rejectedQuantity: totalQty - good
      }));
    } else if (decision === 'Rejected') {
      setFormData(prev => ({
        ...prev,
        decision,
        goodQuantity: 0,
        rejectedQuantity: totalQty
      }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitQcInspection({
      offerId: selectedOfferId,
      scenario: activeOffer?.scenario,
      decision: formData.decision,
      goodQuantity: Number(formData.goodQuantity),
      rejectedQuantity: Number(formData.rejectedQuantity),
      grade: formData.grade,
      qcStaff: formData.qcStaff,
      qcNotes: formData.qcNotes,
      photos: [formData.photoUrl],
      parameters: [
        { name: 'Moisture / Water Content', value: formData.parameter1_val, standard: '< 10%', pass: true },
        { name: 'Aroma & Taste', value: formData.parameter2_val, standard: 'Natural & Pure', pass: true },
        { name: 'Foreign Matter / Dust', value: formData.parameter3_val, standard: '< 1%', pass: true }
      ]
    });
    setIsModalOpen(false);
  };

  const columns = [
    {
      header: 'QC Batch ID',
      accessor: 'id',
      render: (row) => (
        <div>
          <span className="font-mono font-bold text-slate-800">{row.id}</span>
          <p className="text-[10px] text-slate-400">Offer: {row.offerId}</p>
        </div>
      )
    },
    {
      header: 'Produce & Supplier',
      accessor: 'productName',
      render: (row) => (
        <div>
          <span className="font-semibold text-slate-900">{row.productName}</span>
          <p className="text-[11px] text-slate-500">{row.supplierName}</p>
        </div>
      )
    },
    {
      header: 'Scenario & QC Mode',
      accessor: 'scenario',
      render: (row) => (
        <div>
          <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold ${
            row.scenario === 'Scenario A'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-sky-50 text-sky-800 border border-sky-200'
          }`}>
            {row.scenario}
          </span>
          <p className="text-[10px] text-slate-400 mt-0.5">
            {row.scenario === 'Scenario A' ? 'F04 (Supplier Site QC)' : 'F17/F18 (Mobile / Warehouse QC)'}
          </p>
        </div>
      )
    },
    {
      header: 'Accepted vs Rejected',
      accessor: 'goodQuantity',
      render: (row) => (
        <div className="text-xs">
          <div className="flex items-center space-x-2">
            <span className="text-emerald-700 font-bold">Good: {row.goodQuantity} {row.unit}</span>
            {row.rejectedQuantity > 0 && (
              <span className="text-rose-600 font-bold bg-rose-50 px-1.5 py-0.2 rounded">
                Rej: {row.rejectedQuantity} {row.unit}
              </span>
            )}
          </div>
          <span className="text-[10px] text-slate-400 font-medium">{row.grade}</span>
        </div>
      )
    },
    {
      header: 'Inspection Outcome',
      accessor: 'decision',
      render: (row) => (
        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
          row.decision === 'Rejected'
            ? 'bg-rose-50 text-rose-700 border border-rose-200'
            : row.decision === 'Partial Acceptance'
            ? 'bg-amber-50 text-amber-800 border border-amber-200'
            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
        }`}>
          {row.decision}
        </span>
      )
    },
    {
      header: 'QC Officer & Date',
      accessor: 'qcStaff',
      render: (row) => (
        <div className="text-xs text-slate-600">
          <p className="font-medium text-slate-800">{row.qcStaff}</p>
          <p className="text-[10px] text-slate-400">{row.inspectionDate}</p>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Quality Control Inspection Center</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Flows F04, F17 & F18
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Conduct on-farm or warehouse QC. Rejections never enter FPO inventory (Decisions D05, D06, D20, D21, D22).
          </p>
        </div>

        <button
          onClick={() => handleOpenInspection(offers[0]?.id)}
          className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center space-x-1.5"
        >
          <ClipboardCheck size={16} />
          <span>New QC Inspection (F04 / F17)</span>
        </button>
      </div>

      {/* Pending Offers Prompt */}
      {offers.filter(o => o.status === 'Price Agreed').length > 0 && (
        <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="text-amber-700 shrink-0" size={20} />
            <div>
              <p className="text-xs font-bold text-amber-950">
                {offers.filter(o => o.status === 'Price Agreed').length} Produce Offer(s) Awaiting QC Inspection
              </p>
              <p className="text-[11px] text-amber-800">
                Produce cannot be listed or added to inventory until QC is completed.
              </p>
            </div>
          </div>
          <button
            onClick={() => handleOpenInspection(offers.find(o => o.status === 'Price Agreed')?.id)}
            className="px-3.5 py-1.5 bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold rounded-xl transition"
          >
            Inspect Next Batch
          </button>
        </div>
      )}

      {/* QC History Table */}
      <DataTable
        columns={columns}
        data={qcRecords}
        searchPlaceholder="Search QC ID, crop, supplier, inspector..."
        filterKey="decision"
        filterOptions={['Full Pass', 'Partial Acceptance', 'Rejected']}
      />

      {/* Conduct QC Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Conduct Produce Quality Inspection (F04 / F17)"
        subtitle={`Verifying: ${activeOffer?.productName} • Supplier: ${activeOffer?.supplierName}`}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Select Offer to Inspect</label>
            <select
              value={selectedOfferId}
              onChange={(e) => handleOpenInspection(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold"
            >
              {offers.map(off => (
                <option key={off.id} value={off.id}>
                  {off.id} - {off.productName} ({off.quantity} {off.unit}) - {off.supplierName} [{off.scenario}]
                </option>
              ))}
            </select>
          </div>

          {/* Decision Selector (Decisions D05 & D06) */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
              Inspection Decision (Decisions D05 & D06)
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleDecisionChange('Full Pass')}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                  formData.decision === 'Full Pass'
                    ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Full Pass (100%)
              </button>
              <button
                type="button"
                onClick={() => handleDecisionChange('Partial Acceptance')}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                  formData.decision === 'Partial Acceptance'
                    ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Partial Acceptance
              </button>
              <button
                type="button"
                onClick={() => handleDecisionChange('Rejected')}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                  formData.decision === 'Rejected'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Full Rejection
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {formData.decision === 'Full Pass' && 'All goods pass standards. Full batch proceeds to inventory.'}
              {formData.decision === 'Partial Acceptance' && 'Only accepted quantity enters inventory. Rejects remain with supplier.'}
              {formData.decision === 'Rejected' && 'Produce completely fails QC. Do not list; reason recorded.'}
            </p>
          </div>

          {/* Quantities */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Accepted Good Quantity ({activeOffer?.unit})
              </label>
              <input
                type="number"
                required
                value={formData.goodQuantity}
                onChange={(e) => setFormData({ ...formData, goodQuantity: Number(e.target.value) })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Rejected Quantity ({activeOffer?.unit})
              </label>
              <input
                type="number"
                required
                value={formData.rejectedQuantity}
                onChange={(e) => setFormData({ ...formData, rejectedQuantity: Number(e.target.value) })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-rose-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Parameters checklist */}
          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Quality Parameters Measured</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-slate-500 block text-[10px] mb-1">Moisture / Water Content</span>
                <input
                  type="text"
                  value={formData.parameter1_val}
                  onChange={(e) => setFormData({ ...formData, parameter1_val: e.target.value })}
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] mb-1">Aroma & Taste</span>
                <input
                  type="text"
                  value={formData.parameter2_val}
                  onChange={(e) => setFormData({ ...formData, parameter2_val: e.target.value })}
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] mb-1">Foreign Matter %</span>
                <input
                  type="text"
                  value={formData.parameter3_val}
                  onChange={(e) => setFormData({ ...formData, parameter3_val: e.target.value })}
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Quality Grade Awarded</label>
            <select
              value={formData.grade}
              onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold"
            >
              <option value="Grade A+ (Premium Export Quality)">Grade A+ (Premium Export Quality)</option>
              <option value="Grade A (Standard Market Quality)">Grade A (Standard Market Quality)</option>
              <option value="Grade B (Processing Grade)">Grade B (Processing Grade)</option>
              <option value="Sub-standard (Rejected)">Sub-standard (Rejected)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">QC Officer Notes</label>
            <textarea
              rows={2}
              value={formData.qcNotes}
              onChange={(e) => setFormData({ ...formData, qcNotes: e.target.value })}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-semibold rounded-xl hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-sm"
            >
              Submit QC Report & Update Stock
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

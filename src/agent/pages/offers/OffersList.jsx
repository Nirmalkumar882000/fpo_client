import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileSpreadsheet,
  Plus,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  IndianRupee,
  ShieldAlert,
  Percent
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';

export const OffersList = () => {
  const { offers, negotiateOfferPrice } = useApp();
  const navigate = useNavigate();

  const [selectedOffer, setSelectedOffer] = useState(null);
  const [isNegotiateModalOpen, setIsNegotiateModalOpen] = useState(false);
  const [negotiatedPrice, setNegotiatedPrice] = useState(0);
  const [salesPrice, setSalesPrice] = useState(0);
  const [notes, setNotes] = useState('');

  const handleOpenNegotiate = (offer) => {
    setSelectedOffer(offer);
    setNegotiatedPrice(offer.agreedPrice || offer.supplierExpectedPrice);
    setSalesPrice(offer.salesPrice || Math.round((offer.agreedPrice || offer.supplierExpectedPrice) * 1.25));
    setNotes(offer.negotiationNotes || '');
    setIsNegotiateModalOpen(true);
  };

  const handleSaveNegotiation = (isAgreed) => {
    if (!selectedOffer) return;
    negotiateOfferPrice(selectedOffer.id, negotiatedPrice, salesPrice, notes, isAgreed);
    setIsNegotiateModalOpen(false);
  };

  const columns = [
    {
      header: 'Offer ID & Date',
      accessor: 'id',
      render: (row) => (
        <div>
          <span className="font-mono font-bold text-slate-900">{row.id}</span>
          <p className="text-[11px] text-slate-400 mt-0.5">Harvest: {row.harvestDate || 'Fresh'}</p>
        </div>
      )
    },
    {
      header: 'Supplier & Farm',
      accessor: 'supplierName',
      render: (row) => (
        <div>
          <span className="font-semibold text-slate-800">{row.supplierName}</span>
          <p className="text-[11px] text-slate-500">{row.farmLocation}</p>
        </div>
      )
    },
    {
      header: 'Produce & Variety',
      accessor: 'productName',
      render: (row) => (
        <div>
          <span className="font-bold text-emerald-950">{row.productName || row.product || 'Produce Item'}</span>
          <p className="text-[11px] text-slate-500">{row.variety || 'Standard Quality'} • {row.quantity} {row.unit}</p>
        </div>
      )
    },
    {
      header: 'Business Scenario',
      accessor: 'scenario',
      render: (row) => {
        const isScenarioA = row.scenario === 'Scenario A' || row.scenario === 'A';
        return (
          <div>
            <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold ${
              isScenarioA
                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                : 'bg-sky-100 text-sky-900 border border-sky-300'
            }`}>
              {isScenarioA ? 'Scenario A' : 'Scenario B'}
            </span>
            <p className="text-[10px] text-slate-400 mt-0.5">
              {isScenarioA ? 'Commission (Supplier Site)' : 'Procurement (FPO Site)'}
            </p>
          </div>
        );
      }
    },
    {
      header: 'Price Negotiation (F03)',
      accessor: 'agreedPrice',
      render: (row) => {
        const askVal = row.supplierExpectedPrice || row.expectedPrice || row.askPrice || (row.agreedPrice ? Number(row.agreedPrice) + 10 : 350);
        return (
          <div className="text-xs">
            <div className="flex items-center space-x-1">
              <span className="text-slate-400">Ask:</span>
              <span className="font-semibold text-slate-700">
                ₹{askVal}
              </span>
            </div>
            <div className="flex items-center space-x-1">
              <span className="text-emerald-700 font-bold">Agreed:</span>
              <span className="font-bold text-emerald-900 text-sm">
                {row.agreedPrice ? `₹${row.agreedPrice}/${row.unit}` : 'Pending'}
              </span>
            </div>
          </div>
        );
      }
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => {
        let badgeColor = 'bg-slate-100 text-slate-700';
        if (row.status === 'Price Agreed') badgeColor = 'bg-blue-50 text-blue-800 border border-blue-200';
        if (row.status === 'Accepted') badgeColor = 'bg-emerald-50 text-emerald-800 border border-emerald-200';
        if (row.status === 'QC Failed') badgeColor = 'bg-rose-50 text-rose-800 border border-rose-200';

        return (
          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${badgeColor}`}>
            {row.status}
          </span>
        );
      }
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end space-x-1.5">
          {row.status !== 'Accepted' && row.status !== 'QC Failed' && (
            <button
              onClick={() => handleOpenNegotiate(row)}
              className="px-2.5 py-1 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-semibold text-xs rounded-lg transition"
              title="Negotiate Price (F03)"
            >
              Negotiate Price
            </button>
          )}

          {row.status === 'Price Agreed' && (
            <button
              onClick={() => navigate(`/agent/quality-control?offerId=${row.id}`)}
              className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs rounded-lg transition"
              title="Proceed to QC (F04/F17)"
            >
              Start QC
            </button>
          )}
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
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Supplier Offers & Price Negotiation</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Flows F02 & F03
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Review incoming supplier produce offers, select Scenario A or B, and negotiate agreed supplier purchase price before QC inspection.
          </p>
        </div>

        <button
          onClick={() => navigate('/agent/offers/create')}
          className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center space-x-1.5"
        >
          <Plus size={16} />
          <span>New Supplier Offer (F02)</span>
        </button>
      </div>

      {/* Offers Table */}
      <DataTable
        columns={columns}
        data={offers}
        searchPlaceholder="Search offer ID, supplier, crop name..."
        filterKey="scenario"
        filterOptions={['Scenario A', 'Scenario B']}
      />

      {/* Negotiation Modal (Flow F03) */}
      <Modal
        isOpen={isNegotiateModalOpen}
        onClose={() => setIsNegotiateModalOpen(false)}
        title={`Price Negotiation (F03) - ${selectedOffer?.productName}`}
        subtitle={`Supplier: ${selectedOffer?.supplierName} • Scenario: ${selectedOffer?.scenario}`}
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">Produce Volume:</span>
              <span className="font-bold text-slate-800">{selectedOffer?.quantity} {selectedOffer?.unit}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Supplier Expected Price:</span>
              <span className="font-bold text-slate-800">₹{selectedOffer?.supplierExpectedPrice}/{selectedOffer?.unit}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Business Model:</span>
              <span className="font-bold text-emerald-800">
                {selectedOffer?.scenario === 'Scenario A'
                  ? 'Scenario A (Commission Model - Goods stay at supplier site)'
                  : 'Scenario B (Procurement Model - FPO takes ownership)'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Agreed Supplier Price (₹/{selectedOffer?.unit})
              </label>
              <input
                type="number"
                value={negotiatedPrice}
                onChange={(e) => setNegotiatedPrice(Number(e.target.value))}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Amount payable to supplier per {selectedOffer?.unit} upon delivery.
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Proposed Buyer Sales Price (₹/{selectedOffer?.unit})
              </label>
              <input
                type="number"
                value={salesPrice}
                onChange={(e) => setSalesPrice(Number(e.target.value))}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                FPO Commission / Margin: ₹{salesPrice - negotiatedPrice}/{selectedOffer?.unit}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Negotiation Notes / Market APMC Benchmark</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="e.g. Rate agreed based on Pollachi market grade A standards."
            />
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => handleSaveNegotiation(false)}
              className="px-4 py-2 border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold rounded-xl transition flex items-center space-x-1"
            >
              <XCircle size={15} />
              <span>Close as Not Agreed (D03 No)</span>
            </button>

            <button
              type="button"
              onClick={() => handleSaveNegotiation(true)}
              className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center space-x-1.5"
            >
              <CheckCircle2 size={15} />
              <span>Agree Price & Proceed to QC (D03 Yes)</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

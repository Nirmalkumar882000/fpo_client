import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Tags,
  Percent,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Save,
  Eye,
  ArrowRight,
  IndianRupee,
  EyeOff,
  FilePen,
  SlidersHorizontal
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getScenarioACommissionPercent, scenarioASupplierRate } from '../../../shared/utils/commission';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { resolveProduceImage } from '../../../shared/utils/produceImageResolver';
import { LISTING_STATUSES, LISTING_STATUS_INFO, normalizeListingStatus } from '../../../shared/utils/inventoryStock';

const STATUS_ICONS = { Published: Eye, Hidden: EyeOff, Draft: FilePen };
const SAVE_LABELS = {
  Published: 'Save & Publish Live',
  Hidden: 'Save & Hide from Buyers',
  Draft: 'Save as Draft'
};

const getProduceThumbnail = (name = '', cat = '', existingImg = '') => {
  return resolveProduceImage({ name, category: cat, images: existingImg ? [existingImg] : [] }, cat);
};

export const PricingManagement = () => {
  const { products, updateProductPricing, fpo } = useApp();
  const commissionPct = getScenarioACommissionPercent(fpo);
  // Scenario A base cost always follows the Selling Price at the FPO commission %
  const baseCostOf = (p, sell) => {
    const isA = p?.scenario === 'Scenario A' || p?.scenario === 'A';
    return Number(isA
      ? scenarioASupplierRate(sell ?? p?.salesPrice ?? p?.price ?? 0, commissionPct)
      : (p?.purchasePrice ?? p?.agreedSupplierPrice ?? 0));
  };

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [salesPrice, setSalesPrice] = useState(0);
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('Published');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleOpenPricingModal = (prod) => {
    setSelectedProduct(prod);
    setSalesPrice(prod.salesPrice);
    setDescription(prod.description);
    setStatus(normalizeListingStatus(prod.status));
    setErrorMessage('');
    setIsModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!selectedProduct) return;

    const isScenarioA = selectedProduct.scenario === 'Scenario A' || selectedProduct.scenario === 'A';
    const basePrice = baseCostOf(selectedProduct, Number(salesPrice));

    // Hard Decision Check D08: Scenario A sales price must be strictly above agreed supplier price
    if (isScenarioA && status === 'Published' && Number(salesPrice) <= basePrice) {
      setErrorMessage(`Decision D08 Rule: In Scenario A, sales price (₹${salesPrice}) must be greater than agreed supplier price (₹${basePrice}). Publishing is blocked.`);
      return;
    }

    const success = updateProductPricing(selectedProduct.id, salesPrice, status, description);
    if (success) {
      setIsModalOpen(false);
    }
  };

  const columns = [
    {
      header: 'Product & Variety',
      accessor: 'name',
      render: (row) => (
        <div className="flex items-center space-x-3">
          <img
            src={getProduceThumbnail(row.name, row.category, row.images?.[0] || row.image)}
            alt={row.name}
            onError={(e) => {
              e.currentTarget.src = getProduceThumbnail(row.name, row.category, '');
            }}
            className="w-10 h-10 rounded-lg object-cover border border-slate-200"
          />
          <div>
            <span className="font-bold text-slate-900">{row.name}</span>
            <p className="text-[11px] text-slate-500">{row.category} • {row.variety}</p>
          </div>
        </div>
      )
    },
    {
      header: 'Business Scenario',
      accessor: 'scenario',
      render: (row) => (
        <div>
          <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold ${
            row.scenario === 'Scenario A'
              ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
              : 'bg-sky-100 text-sky-900 border border-sky-300'
          }`}>
            {row.scenario}
          </span>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Seller Shown: <strong className="text-slate-700">{row.sellerName}</strong>
          </p>
        </div>
      )
    },
    {
      header: 'Base Cost',
      accessor: 'supplierPrice',
      render: (row) => {
        const isScenarioA = row.scenario === 'Scenario A' || row.scenario === 'A';
        const base = baseCostOf(row);
        return (
          <div className="text-xs">
            <span className="font-semibold text-slate-700">₹{base.toLocaleString('en-IN')}/{row.unit}</span>
            <p className="text-[10px] text-slate-400">
              {isScenarioA ? `Agreed Supplier Price (−${commissionPct}%)` : 'FPO Purchase Price'}
            </p>
          </div>
        );
      }
    },
    {
      header: 'Marketplace Sales Price',
      accessor: 'salesPrice',
      render: (row) => (
        <span className="text-sm font-bold text-emerald-900">
          ₹{Number(row.salesPrice ?? row.price ?? 0).toLocaleString('en-IN')}/{row.unit}
        </span>
      )
    },
    {
      header: 'FPO Commission / Margin',
      accessor: 'commissionOrMargin',
      render: (row) => {
        const isScenarioA = row.scenario === 'Scenario A' || row.scenario === 'A';
        const base = baseCostOf(row);
        const sell = Number(row.salesPrice ?? row.price ?? 0);
        const diff = sell - base;
        const percent = isScenarioA
          ? commissionPct
          : (base > 0 ? Math.round((diff / base) * 100) : 0);

        return (
          <div className="text-xs">
            <span className={`font-bold ${diff >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
              ₹{diff.toLocaleString('en-IN')}/{row.unit}
            </span>
            <span className="text-[10px] text-slate-400 block font-semibold">({percent}% {isScenarioA ? 'of selling price' : 'on cost'})</span>
          </div>
        );
      }
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => {
        const st = normalizeListingStatus(row.status);
        const info = LISTING_STATUS_INFO[st];
        const Icon = STATUS_ICONS[st];
        return (
          <div>
            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 ${info.badge}`}>
              <Icon size={11} /> {info.label}
            </span>
            <p className="text-[10px] text-slate-400 mt-0.5">{info.hint}</p>
          </div>
        );
      }
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <button
          onClick={() => handleOpenPricingModal(row)}
          className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-[#0f766e] hover:bg-[#0d5f59] text-white font-semibold text-xs rounded-xl shadow-xs transition cursor-pointer"
        >
          <SlidersHorizontal size={13} />
          <span>Manage Listing</span>
        </button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Product Pricing & Margin Configuration</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Flows F06 & F20
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Review margins against the catalogue Selling Price (set in Product Catalogue). Scenario A: FPO Commission = {commissionPct}% of Sales Price (set in FPO Profile); Agreed Supplier Price = Sales Price − Commission. Scenario B: Sales Price = Purchase Price + Margin.
          </p>
        </div>
      </div>

      {/* Pricing Table */}
      <DataTable
        columns={columns}
        data={products}
        searchPlaceholder="Search product by name, category, or seller..."
        filterKey="status"
        filterOptions={LISTING_STATUSES}
      />

      {/* Pricing Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={`Listing Status & Margin: ${selectedProduct?.name}`}
        subtitle={`Scenario: ${selectedProduct?.scenario} • Unit: ${selectedProduct?.unit}`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-start space-x-2 font-medium">
              <AlertCircle size={16} className="shrink-0 text-rose-600 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">Base Cost Price:</span>
              <span className="font-bold text-slate-800">
                ₹{baseCostOf(selectedProduct, Number(salesPrice))}/{selectedProduct?.unit}
                {selectedProduct?.scenario === 'Scenario A' && <span className="font-normal text-slate-500"> (Selling − {commissionPct}%)</span>}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Listing Identity (Shown to Buyer):</span>
              <span className="font-bold text-slate-900">
                {selectedProduct?.scenario === 'Scenario A'
                  ? `Supplier Name: ${selectedProduct?.sellerName}`
                  : `FPO Name: Velaan Bay FPO`}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Selling Price for Buyers (₹/{selectedProduct?.unit})
            </label>
            <div className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-base font-bold text-emerald-950 font-mono">
              ₹{Number(salesPrice || 0).toLocaleString()}
            </div>
            <Link to="/agent/product-details" className="mt-1 inline-block text-[11px] font-semibold text-emerald-700 hover:underline">
              Selling Price & MRP are set in Product Catalogue →
            </Link>
            <div className="flex items-center justify-between mt-1 text-[11px]">
              <span className="text-slate-500">
                Calculated {selectedProduct?.scenario === 'Scenario A' ? 'Commission' : 'Margin'}:
              </span>
              <span className="font-bold text-emerald-700">
                ₹{(Number(salesPrice || 0) - baseCostOf(selectedProduct, Number(salesPrice))).toFixed(2)}/{selectedProduct?.unit}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Buyer Portal Visibility</label>
            <div className="grid grid-cols-3 gap-2">
              {LISTING_STATUSES.map(st => {
                const Icon = STATUS_ICONS[st];
                const active = status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatus(st)}
                    className={`p-2.5 rounded-xl border text-left transition ${
                      active
                        ? st === 'Published'
                          ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/30'
                          : st === 'Hidden'
                            ? 'border-amber-500 bg-amber-50 ring-2 ring-amber-400/30'
                            : 'border-slate-500 bg-slate-100 ring-2 ring-slate-400/30'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <Icon size={13} /> {LISTING_STATUS_INFO[st].label}
                    </span>
                    <span className="block text-[10px] text-slate-500 mt-0.5 leading-tight">{LISTING_STATUS_INFO[st].hint}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[10.5px] text-slate-500">
              {status === 'Published'
                ? (selectedProduct?.scenario === 'Scenario B'
                    ? 'Scenario B (FPO warehouse) shows on the Buyer Portal even at zero stock: Out of Stock + Notify Me.'
                    : 'Scenario A (supplier site) shows on the Buyer Portal only while a supplier has stock.')
                : 'Not shown in the Buyer Portal shop, search or categories, and cannot be added to cart. Orders already placed are not affected.'}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Product Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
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
              className={`px-5 py-2 text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center space-x-1.5 ${
                status === 'Published' ? 'bg-emerald-700 hover:bg-emerald-800' : status === 'Hidden' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-slate-600 hover:bg-slate-700'
              }`}
            >
              <Save size={15} />
              <span>{SAVE_LABELS[status] || 'Save'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

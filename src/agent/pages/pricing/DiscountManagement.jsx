import React, { useState } from 'react';
import {
  Percent,
  Plus,
  Pencil,
  Trash2,
  Tag,
  CheckCircle2,
  XCircle,
  Sparkles,
  Calendar
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';

const EMPTY_DISCOUNT = {
  code: '',
  description: '',
  type: 'PERCENT',
  value: 10,
  maxDiscount: 500,
  minOrder: 0,
  scope: 'All Buyers',
  expiryDate: '2026-12-31',
  isActive: true
};

export const DiscountManagement = () => {
  const { discounts = [], addDiscount, updateDiscount, deleteDiscount, showToast } = useApp();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_DISCOUNT);

  const activeCount = discounts.filter(d => d.isActive !== false).length;
  const wholesaleCount = discounts.filter(d => (d.scope || '').toLowerCase().includes('wholesale')).length;

  const handleOpenAdd = () => {
    setEditingId(null);
    setFormData(EMPTY_DISCOUNT);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (disc) => {
    setEditingId(disc.id);
    setFormData({
      code: disc.code || '',
      description: disc.description || '',
      type: disc.type || 'PERCENT',
      value: disc.value ?? 10,
      maxDiscount: disc.maxDiscount ?? 500,
      minOrder: disc.minOrder ?? 0,
      scope: disc.scope || 'All Buyers',
      expiryDate: disc.expiryDate || '2026-12-31',
      isActive: disc.isActive !== false
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.code.trim()) {
      showToast('Coupon / Discount code is required.', 'error');
      return;
    }

    if (editingId) {
      updateDiscount(editingId, formData);
    } else {
      addDiscount(formData);
    }
    setIsModalOpen(false);
  };

  const columns = [
    {
      header: 'Coupon Code & Scope',
      accessor: 'code',
      render: (row) => (
        <div>
          <span className="font-mono font-extrabold text-emerald-900 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-lg text-xs">
            {row.code}
          </span>
          <p className="text-[10px] text-slate-500 font-semibold mt-1">{row.scope || 'All Buyers'}</p>
        </div>
      )
    },
    {
      header: 'Description',
      accessor: 'description',
      render: (row) => <span className="text-xs text-slate-700 font-medium">{row.description}</span>
    },
    {
      header: 'Discount Value',
      accessor: 'value',
      render: (row) => (
        <div className="text-xs">
          <span className="font-extrabold text-slate-900">
            {row.type === 'PERCENT' ? `${row.value}% OFF` : `₹${Number(row.value).toLocaleString('en-IN')} FLAT OFF`}
          </span>
          {Number(row.maxDiscount) > 0 && row.type === 'PERCENT' && (
            <span className="block text-[10px] text-slate-400">Max Cap: ₹{Number(row.maxDiscount).toLocaleString('en-IN')}</span>
          )}
        </div>
      )
    },
    {
      header: 'Min Order & Expiry',
      accessor: 'minOrder',
      render: (row) => (
        <div className="text-xs">
          <span className="font-semibold text-slate-800 block">Min: ₹{Number(row.minOrder || 0).toLocaleString('en-IN')}</span>
          <span className="text-[10px] text-slate-400 flex items-center space-x-1 mt-0.5">
            <Calendar size={10} />
            <span>Valid till {row.expiryDate || '2026-12-31'}</span>
          </span>
        </div>
      )
    },
    {
      header: 'Status',
      accessor: 'isActive',
      render: (row) => (
        <button
          type="button"
          onClick={() => updateDiscount(row.id, { isActive: !(row.isActive !== false) })}
          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition ${
            row.isActive !== false
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
              : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
          }`}
          title="Click to toggle Active / Paused"
        >
          {row.isActive !== false ? '● Active (Live in Buyer Portal)' : 'Paused'}
        </button>
      )
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end space-x-1.5">
          <button
            type="button"
            onClick={() => handleOpenEdit(row)}
            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-emerald-700 hover:border-emerald-300"
            title="Edit Discount"
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            onClick={() => deleteDiscount(row.id)}
            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-300"
            title="Delete Discount"
          >
            <Trash2 size={14} />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Discounts, Coupons & Promotions</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Live Sync to Buyer Cart
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Create, update, pause, or delete Percentage (%), Flat (₹), Category, and Wholesale B2B discounts synced immediately to Buyer Portal.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs flex items-center space-x-1.5"
        >
          <Plus size={15} />
          <span>Add New Discount</span>
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase text-slate-400">Active Live Coupons</span>
            <p className="text-2xl font-extrabold text-emerald-900 mt-1">{activeCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Tag size={18} />
          </div>
        </div>
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase text-slate-400">Wholesale B2B Offers</span>
            <p className="text-2xl font-extrabold text-indigo-900 mt-1">{wholesaleCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
            <Sparkles size={18} />
          </div>
        </div>
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase text-slate-400">Total Configured Rules</span>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{discounts.length}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
            <Percent size={18} />
          </div>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={discounts}
        searchPlaceholder="Search coupon code, scope, description..."
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingId ? `Edit Discount: ${formData.code}` : 'Create New Discount / Coupon'}
        subtitle="Changes sync live to Buyer Portal Cart & Checkout"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Coupon Code *</label>
              <input
                type="text"
                required
                placeholder="e.g. HARVEST15"
                value={formData.code}
                onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold uppercase"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Discount Type *</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value }))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
              >
                <option value="PERCENT">Percentage (% OFF)</option>
                <option value="FLAT">Flat Amount (₹ OFF)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {formData.type === 'PERCENT' ? 'Discount % *' : 'Flat Amount (₹) *'}
              </label>
              <input
                type="number"
                required
                min="1"
                value={formData.value}
                onChange={(e) => setFormData(prev => ({ ...prev, value: e.target.value }))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Max Discount Cap (₹)</label>
              <input
                type="number"
                min="0"
                value={formData.maxDiscount}
                onChange={(e) => setFormData(prev => ({ ...prev, maxDiscount: e.target.value }))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Minimum Order Value (₹)</label>
              <input
                type="number"
                min="0"
                value={formData.minOrder}
                onChange={(e) => setFormData(prev => ({ ...prev, minOrder: e.target.value }))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Target Scope</label>
              <select
                value={formData.scope}
                onChange={(e) => setFormData(prev => ({ ...prev, scope: e.target.value }))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
              >
                <option value="All Buyers">All Buyers (Retail & Wholesale)</option>
                <option value="Wholesale B2B Only">Wholesale B2B Only</option>
                <option value="Category: Palmyra Products">Category: Palmyra Products</option>
                <option value="Category: Coconut">Category: Coconut</option>
                <option value="Category: Spices">Category: Spices</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Valid Until</label>
              <input
                type="date"
                value={formData.expiryDate}
                onChange={(e) => setFormData(prev => ({ ...prev, expiryDate: e.target.value }))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="flex items-center space-x-2 cursor-pointer font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                  className="text-emerald-600 rounded"
                />
                <span>Active & Visible in Buyer Portal</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Promotion Description *</label>
            <input
              type="text"
              required
              placeholder="e.g. 15% Festival Discount on Direct Farm Produce"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-slate-600 rounded-xl">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl">
              {editingId ? 'Save Discount Changes' : 'Create & Publish Discount'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

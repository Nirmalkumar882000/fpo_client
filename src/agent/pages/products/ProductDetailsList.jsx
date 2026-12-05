import React, { useState } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Tag,
  Package
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../../components/common/Modal';
import { PALM_PRODUCTS_MASTER } from '../../../shared/data/palmProductsCatalog';
const PRODUCT_CATEGORIES = [
  'Palmyra Products',
  'Coconut & Cold Pressed Oils',
  'Organic Spices & Herbs',
  'Millets & Grains',
  'Honey & Natural Sweeteners',
  'Handicrafts & Eco-Pack'
];

const EMPTY_FORM = {
  category: PRODUCT_CATEGORIES[0],
  name: '',
  unit: 'KG',
  salesPrice: '',
  mrp: '',
  imageUrl: ''
};

export const ProductDetailsList = () => {
  const { products, addProduct, updateProduct, deleteProduct, showToast } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);

  // Deduplicate by product name and exclude PALM-* dummy catalog items
  const uniqueProducts = Object.values(
    products
      .filter((p) => !(p.id || '').startsWith('PALM-'))
      .reduce((acc, p) => {
        const key = (p.name || p.id || '').trim().toLowerCase();
        if (!acc[key]) acc[key] = p;
        return acc;
      }, {})
  );

  const filteredProducts = uniqueProducts.filter((p) => {
    const q = searchQuery.toLowerCase();
    return (
      !q ||
      (p.name || '').toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q)
    );
  });

  const handleOpenAdd = () => {
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (prod) => {
    setEditingId(prod.id);
    setFormData({
      category: prod.category || PRODUCT_CATEGORIES[0],
      name: prod.name || '',
      unit: prod.unit || 'KG',
      salesPrice: prod.salesPrice ?? prod.price ?? '',
      mrp: prod.mrp ?? '',
      imageUrl: prod.image || prod.images?.[0] || ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedName = formData.name.trim();
    const salesPrice = Number(formData.salesPrice);
    const mrp = Number(formData.mrp) > 0 ? Number(formData.mrp) : Math.round(salesPrice * 1.2);

    if (!trimmedName) {
      showToast('Please enter a product name.', 'error');
      return;
    }
    if (!salesPrice || salesPrice <= 0) {
      showToast('Please enter a valid Selling Price.', 'error');
      return;
    }

    if (editingId) {
      updateProduct(editingId, {
        category: formData.category,
        name: trimmedName,
        unit: formData.unit,
        salesPrice,
        price: salesPrice,
        mrp,
        imageUrl: formData.imageUrl,
        image: formData.imageUrl
      });
    } else {
      addProduct({
        category: formData.category,
        name: trimmedName,
        unit: formData.unit,
        salesPrice,
        price: salesPrice,
        mrp,
        imageUrl: formData.imageUrl,
        images: formData.imageUrl ? [formData.imageUrl] : [],
        availableQuantity: 0,
        status: 'Published',
        scenario: 'Scenario A'
      });
    }

    setIsModalOpen(false);
  };

  const handleDelete = (prod) => {
    if (window.confirm(`Remove "${prod.name}" from Product Details?`)) {
      deleteProduct(prod.id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Product Details</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              {filteredProducts.length} Products
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Manage common product master with Category, Product Name, Selling Price, and MRP.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl transition flex items-center space-x-2 shadow-sm"
        >
          <Plus size={15} />
          <span>Add New Product</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="relative max-w-md">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by product name or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* Product Details Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Product Name</th>
                <th className="py-3 px-4">Selling Price</th>
                <th className="py-3 px-4">MRP Price</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    <Package size={28} className="mx-auto mb-2 opacity-40" />
                    <p className="font-semibold">No products added yet.</p>
                    <p className="text-[11px] mt-0.5">Click "Add New Product" to add a product with Selling Price & MRP.</p>
                  </td>
                </tr>
              ) : (
                filteredProducts.map((prod) => (
                  <tr key={prod.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold text-[11px]">
                        <Tag size={11} />
                        <span>{prod.category}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-800">
                      <div className="flex items-center space-x-3">
                        {(prod.image || prod.images?.[0]) ? (
                          <img
                            src={prod.image || prod.images?.[0]}
                            alt={prod.name}
                            className="w-9 h-9 rounded-lg object-cover border border-slate-200 flex-shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 flex-shrink-0">
                            <Package size={16} />
                          </div>
                        )}
                        <span>{prod.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono font-extrabold text-emerald-700">
                      ₹{Number(prod.salesPrice || prod.price || 0).toLocaleString()} / {prod.unit || 'KG'}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500 line-through">
                      ₹{Number(prod.mrp || Math.round(Number(prod.salesPrice || 0) * 1.2)).toLocaleString()} / {prod.unit || 'KG'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => handleOpenEdit(prod)}
                          className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg font-semibold text-[11px] flex items-center space-x-1 transition"
                        >
                          <Edit3 size={12} />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDelete(prod)}
                          className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg font-semibold text-[11px] flex items-center space-x-1 transition"
                        >
                          <Trash2 size={12} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingId ? 'Edit Product Details' : 'Add New Product'}
        subtitle="Set Category, Product Name, Selling Price, and MRP Price."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Product Name *</label>
            <select
              required
              value={formData.name}
              onChange={(e) => {
                const matched = PALM_PRODUCTS_MASTER.find(p => p.name === e.target.value);
                setFormData({
                  ...formData,
                  name: e.target.value,
                  unit: matched?.unit || formData.unit,
                  imageUrl: matched?.image || formData.imageUrl
                });
              }}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">Select Product...</option>
              {PALM_PRODUCTS_MASTER.filter(p => !formData.category || p.category === formData.category).map((p) => (
                <option key={p.id || p.name} value={p.name}>
                  {p.name}
                </option>
              ))}
              {formData.name && !PALM_PRODUCTS_MASTER.some(p => p.name === formData.name) && (
                <option value={formData.name}>{formData.name}</option>
              )}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Unit *</label>
              <select
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="KG">KG</option>
                <option value="Piece">Piece</option>
                <option value="Box">Box</option>
                <option value="Litre">Litre</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-emerald-800 mb-1">Selling Price (₹) *</label>
              <input
                type="number"
                min="1"
                required
                placeholder="250"
                value={formData.salesPrice}
                onChange={(e) => setFormData({ ...formData, salesPrice: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-emerald-400 rounded-xl text-sm font-mono font-bold text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">MRP Price (₹)</label>
              <input
                type="number"
                min="1"
                placeholder="300"
                value={formData.mrp}
                onChange={(e) => setFormData({ ...formData, mrp: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Product Image URL</label>
            <div className="flex items-center space-x-2">
              {formData.imageUrl && (
                <img
                  src={formData.imageUrl}
                  alt="Preview"
                  className="w-10 h-10 rounded-lg object-cover border border-slate-200 flex-shrink-0"
                />
              )}
              <input
                type="url"
                placeholder="https://..."
                value={formData.imageUrl}
                onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition"
            >
              {editingId ? 'Save Changes' : 'Add Product'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

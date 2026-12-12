import React, { useState } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Tag,
  Package,
  List,
  LayoutGrid,
  AlertCircle
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../../components/common/Modal';
import { getUnitWeightKg } from '../../../shared/utils/indiaPostTariff';
import {
  PRODUCT_CATEGORIES,
  PRODUCT_UNITS,
  findDuplicateProduct,
  cleanProductName,
  getEffectiveMrp
} from '../../../shared/data/productCatalogue';

const EMPTY_FORM = {
  category: '',
  name: '',
  unit: 'KG',
  shippingWeightKg: '',
  salesPrice: '',
  mrp: '',
  imageUrl: ''
};

const VIEW_MODE_KEY = 'productDetails.viewMode';

const getSellingPrice = (prod) => Number(prod.salesPrice || prod.price || 0);
const getMrp = (prod) => getEffectiveMrp(prod);

const CategoryChip = ({ category, className = 'bg-slate-100' }) => (
  <span className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-slate-700 font-semibold text-[11px] ${className}`}>
    <Tag size={11} />
    <span>{category}</span>
  </span>
);

const ProductThumb = ({ prod, className, iconSize, bordered = true }) => {
  const src = prod.image || prod.images?.[0];
  const border = bordered ? 'border border-slate-200' : '';
  return src ? (
    <img src={src} alt={prod.name} className={`object-cover flex-shrink-0 ${border} ${className}`} />
  ) : (
    <div className={`bg-slate-100 flex items-center justify-center text-slate-400 flex-shrink-0 ${border} ${className}`}>
      <Package size={iconSize} />
    </div>
  );
};

const RowActions = ({ prod, onEdit, onDelete }) => (
  <div className="flex items-center justify-end space-x-2">
    <button
      onClick={() => onEdit(prod)}
      className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg font-semibold text-[11px] flex items-center space-x-1 transition"
    >
      <Edit3 size={12} />
      <span>Edit</span>
    </button>
    <button
      onClick={() => onDelete(prod)}
      className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg font-semibold text-[11px] flex items-center space-x-1 transition"
    >
      <Trash2 size={12} />
      <span>Remove</span>
    </button>
  </div>
);

export const ProductDetailsList = () => {
  const { products = [], addProduct, updateProduct, deleteProduct, showToast } = useApp();

  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem(VIEW_MODE_KEY) === 'card' ? 'card' : 'table';
    } catch {
      return 'table';
    }
  });
  const changeViewMode = (mode) => {
    setViewMode(mode);
    try {
      localStorage.setItem(VIEW_MODE_KEY, mode);
    } catch {
      /* ignore storage errors */
    }
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);

  const filteredProducts = products.filter((p) => {
    const q = searchQuery.toLowerCase();
    return (
      !q ||
      (p.name || '').toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q)
    );
  });

  // Live validation shown inside the modal
  const duplicateOf = findDuplicateProduct(products, formData.name, editingId);
  const sellingNum = Number(formData.salesPrice) || 0;
  const mrpNum = Number(formData.mrp) || 0;
  const mrpError = formData.mrp !== '' && mrpNum > 0 && sellingNum > 0 && mrpNum < sellingNum
    ? 'MRP cannot be lower than the Selling Price.'
    : '';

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
      shippingWeightKg: prod.shippingWeightKg ?? '',
      salesPrice: prod.salesPrice ?? prod.price ?? '',
      mrp: getMrp(prod) || '',
      imageUrl: prod.image || prod.images?.[0] || ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedName = cleanProductName(formData.name);
    const salesPrice = Number(formData.salesPrice);
    const mrp = Number(formData.mrp) > 0 ? Number(formData.mrp) : null;

    if (!formData.category) {
      showToast('Please select a category.', 'error');
      return;
    }
    if (!trimmedName) {
      showToast('Please enter a product name.', 'error');
      return;
    }
    if (duplicateOf) {
      showToast(`"${duplicateOf.name}" already exists in the catalogue.`, 'error');
      return;
    }
    if (!salesPrice || salesPrice <= 0) {
      showToast('Please enter a valid Selling Price.', 'error');
      return;
    }
    if (mrp && mrp < salesPrice) {
      showToast('MRP cannot be lower than the Selling Price.', 'error');
      return;
    }

    const imageUrl = formData.imageUrl.trim();
    const details = {
      category: formData.category,
      name: trimmedName,
      unit: formData.unit,
      shippingWeightKg: Number(formData.shippingWeightKg) > 0 ? Number(formData.shippingWeightKg) : null,
      salesPrice,
      price: salesPrice,
      mrp,
      imageUrl,
      image: imageUrl,
      isCustomImage: Boolean(imageUrl)
    };

    const ok = editingId
      ? updateProduct(editingId, details)
      : addProduct({ ...details, images: imageUrl ? [imageUrl] : [], status: 'Published' });

    if (ok) setIsModalOpen(false);
  };

  const handleDelete = (prod) => {
    const stockNote = Number(prod.availableQuantity) > 0
      ? `\n\nIts ${prod.availableQuantity} ${prod.unit || ''} of stock and inventory lots will also be removed.`
      : '';
    if (window.confirm(`Remove "${prod.name}" from Product Catalogue?${stockNote}`)) {
      deleteProduct(prod.id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Product Catalogue</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              {filteredProducts.length} Products
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Single product master. Products, Selling Price & MRP set here are the only ones used in Supply Proposals, Inventory, Orders and the Buyer Portal.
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

      {/* Search Bar + View Toggle */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full max-w-md">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by product name or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl self-start sm:self-auto">
          {[
            { id: 'table', label: 'Table', icon: List },
            { id: 'card', label: 'Cards', icon: LayoutGrid }
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => changeViewMode(id)}
              aria-pressed={viewMode === id}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition ${
                viewMode === id
                  ? 'bg-white text-emerald-800 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Icon size={14} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm py-12 text-center text-slate-400 text-xs">
          <Package size={28} className="mx-auto mb-2 opacity-40" />
          <p className="font-semibold">{searchQuery ? 'No products match your search.' : 'No products added yet.'}</p>
          <p className="text-[11px] mt-0.5">
            {searchQuery ? 'Try a different product name or category.' : 'Click "Add New Product" to add a product with Selling Price & MRP.'}
          </p>
        </div>
      ) : viewMode === 'table' ? (
        /* Table View */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 text-center w-12">S.No</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Product Name</th>
                  <th className="py-3 px-4">Selling Price</th>
                  <th className="py-3 px-4">MRP Price</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredProducts.map((prod, sNo) => (
                  <tr key={prod.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4 text-center w-12 text-xs text-slate-400 font-semibold">{sNo + 1}</td>
                    <td className="py-3 px-4">
                      <CategoryChip category={prod.category} />
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-800">
                      <div className="flex items-center space-x-3">
                        <ProductThumb prod={prod} className="w-9 h-9 rounded-lg" iconSize={16} />
                        <span>{prod.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono font-extrabold text-emerald-700 whitespace-nowrap">
                      ₹{getSellingPrice(prod).toLocaleString()} / {prod.unit || 'KG'}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                      {getMrp(prod) > 0
                        ? <span className="line-through">₹{getMrp(prod).toLocaleString()} / {prod.unit || 'KG'}</span>
                        : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                      {Number(prod.availableQuantity) > 0
                        ? `${Number(prod.availableQuantity).toLocaleString()} ${prod.unit || 'KG'}`
                        : <span className="text-[11px] font-sans font-semibold text-amber-600">No stock yet</span>}
                    </td>
                    <td className="py-3 px-4">
                      <RowActions prod={prod} onEdit={handleOpenEdit} onDelete={handleDelete} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Card View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
          {filteredProducts.map((prod) => {
            const price = getSellingPrice(prod);
            const mrp = getMrp(prod);
            const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
            return (
              <div
                key={prod.id}
                className="group bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col hover:shadow-md hover:border-emerald-200 transition"
              >
                <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                  <ProductThumb
                    prod={prod}
                    className="w-full h-full group-hover:scale-105 transition-transform duration-300"
                    iconSize={36}
                    bordered={false}
                  />
                  <div className="absolute top-3 left-3">
                    <CategoryChip category={prod.category} className="bg-white/90 backdrop-blur shadow-sm" />
                  </div>
                  {discount > 0 && (
                    <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold shadow-sm">
                      {discount}% OFF
                    </span>
                  )}
                </div>

                <div className="p-4 flex flex-col flex-1">
                  <h3 className="text-sm font-bold text-slate-800 leading-snug line-clamp-2 min-h-[2.5rem]">
                    {prod.name}
                  </h3>

                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Selling Price</p>
                      <p className="font-mono font-extrabold text-emerald-700 text-base">
                        ₹{price.toLocaleString()}
                        <span className="text-[11px] font-semibold text-slate-500"> / {prod.unit || 'KG'}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">MRP</p>
                      {mrp > 0 ? (
                        <p className="font-mono text-xs text-slate-500 line-through">₹{mrp.toLocaleString()}</p>
                      ) : (
                        <p className="text-xs text-slate-300">—</p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleOpenEdit(prod)}
                      className="py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg font-semibold text-[11px] flex items-center justify-center space-x-1 transition"
                    >
                      <Edit3 size={12} />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => handleDelete(prod)}
                      className="py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg font-semibold text-[11px] flex items-center justify-center space-x-1 transition"
                    >
                      <Trash2 size={12} />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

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
              required
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">Select Category...</option>
              {PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
              {formData.category && !PRODUCT_CATEGORIES.includes(formData.category) && (
                <option value={formData.category}>{formData.category}</option>
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Product Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Udangudi Palm Jaggery (Karupatti)"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 ${
                duplicateOf ? 'border-rose-400 focus:ring-rose-400' : 'border-slate-200 focus:ring-emerald-500'
              }`}
            />
            {duplicateOf && (
              <p className="mt-1 text-[11px] font-semibold text-rose-600 flex items-center gap-1">
                <AlertCircle size={12} />
                <span>"{duplicateOf.name}" already exists — edit that product instead.</span>
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Unit *</label>
              <select
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {PRODUCT_UNITS.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
                {formData.unit && !PRODUCT_UNITS.includes(formData.unit) && (
                  <option value={formData.unit}>{formData.unit}</option>
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-emerald-800 mb-1">Selling Price (₹) *</label>
              <input
                type="number"
                min="1"
                required
                placeholder="0"
                value={formData.salesPrice}
                onChange={(e) => setFormData({ ...formData, salesPrice: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-emerald-400 rounded-xl text-sm font-mono font-bold text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">MRP Price (₹) <span className="font-normal text-slate-400">(Optional)</span></label>
              <input
                type="number"
                min="1"
                placeholder="Optional"
                value={formData.mrp}
                onChange={(e) => setFormData({ ...formData, mrp: e.target.value })}
                className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-sm font-mono focus:outline-none focus:ring-2 ${
                  mrpError ? 'border-rose-400 focus:ring-rose-400' : 'border-slate-200 focus:ring-emerald-500'
                }`}
              />
            </div>
          </div>
          {mrpError && (
            <p className="-mt-2 text-[11px] font-semibold text-rose-600 flex items-center gap-1">
              <AlertCircle size={12} />
              <span>{mrpError}</span>
            </p>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Courier Shipping Weight (kg per {formData.unit || 'unit'}){' '}
              <span className="font-normal text-slate-400">
                (Optional — default {getUnitWeightKg({}, formData.unit)} kg; used for India Post weight slab)
              </span>
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder={String(getUnitWeightKg({}, formData.unit))}
              value={formData.shippingWeightKg}
              onChange={(e) => setFormData({ ...formData, shippingWeightKg: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Product Image URL <span className="font-normal text-slate-400">(Optional — a matching photo is used if empty)</span>
            </label>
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
              disabled={Boolean(duplicateOf || mrpError)}
              className="px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {editingId ? 'Save Changes' : 'Add Product'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  Plus,
  Pencil,
  Trash2,
  Upload,
  Image as ImageIcon,
  Search,
  ExternalLink,
  CheckCircle2,
  Eye,
  EyeOff,
  Sparkles,
  AlertTriangle,
  X,
  List,
  LayoutGrid,
  User
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getScenarioACommissionPercent, scenarioASupplierRate } from '../../../shared/utils/commission';
import { Modal } from '../../components/common/Modal';
import { GiBadge } from '../../../shared/components/GiBadge';
import { resolveProduceImage } from '../../../shared/utils/produceImageResolver';
import { getEffectiveMrp } from '../../../shared/data/productCatalogue';

const VIEW_MODE_KEY = 'buyerPortalDetails.viewMode';

const getProduceThumbnail = (prod) => {
  return resolveProduceImage(prod, prod?.category || '');
};

/**
 * Compresses an uploaded image file cleanly to max 800px JPEG Data URL
 * so LocalStorage stays fast across both Agent and Buyer portals.
 */
const compressImageFileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read selected image file.'));
    reader.onload = (ev) => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const maxDim = 800;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

const EMPTY_FORM = {
  name: '',
  category: 'Palmyra Products',
  variety: '',
  scenario: 'Scenario A',
  supplierId: 'SUP-001',
  unit: 'KG',
  availableQuantity: 100,
  baseCost: 180,
  salesPrice: 240,
  mrp: 290,
  giTag: true,
  giCertificate: 'GI-AUTH-TN-2026',
  fpoTag: true,
  status: 'Published',
  pickupAddress: '',
  description: '',
  imageUrl: '',
  isCustomImage: false
};

export const CatalogueList = () => {
  const {
    products = [],
    suppliers = [],
    fpo,
    updateProduct,
    deleteProduct,
    showToast
  } = useApp();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem(VIEW_MODE_KEY) === 'table' ? 'table' : 'card';
    } catch {
      return 'card';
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
  const [scenarioFilter, setScenarioFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Add / Edit Modal State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [imageUploading, setImageUploading] = useState(false);

  // Delete Confirmation Modal State
  const [deleteTarget, setDeleteTarget] = useState(null);

  const getSupplierInfo = (prod) => {
    const sup = suppliers.find(s => s.id === prod.supplierId);
    return {
      name: sup?.name || prod.supplierName || prod.sellerName || '',
      location: sup?.farmLocation || prod.pickupAddress || ''
    };
  };

  const filteredProducts = products.filter(p => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      (p.name || '').toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q) ||
      getSupplierInfo(p).name.toLowerCase().includes(q) ||
      (p.variety || '').toLowerCase().includes(q);
    const matchesScenario = scenarioFilter === 'All' || p.scenario === scenarioFilter;
    const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
    return matchesSearch && matchesScenario && matchesStatus;
  });

  const handleOpenEditModal = (prod) => {
    setEditingId(prod.id);
    const existingImg = prod.images?.[0] || prod.image || '';
    const baseCost = Number(prod.supplierPrice ?? prod.agreedSupplierPrice ?? prod.purchasePrice ?? 0);
    setFormData({
      name: prod.name || '',
      category: prod.category || 'Palmyra Products',
      variety: prod.variety || '',
      scenario: prod.scenario || 'Scenario A',
      supplierId: prod.supplierId || suppliers[0]?.id || 'SUP-001',
      unit: prod.unit || 'KG',
      availableQuantity: Number(prod.availableQuantity ?? 0),
      baseCost,
      salesPrice: Number(prod.salesPrice ?? prod.price ?? 0),
      mrp: getEffectiveMrp(prod) || '',
      giTag: Boolean(prod.giTag),
      giCertificate: prod.giCertificate || prod.giDetails || 'GI-AUTH-TN-2026',
      fpoTag: prod.fpoTag !== false,
      status: prod.status || 'Published',
      pickupAddress: prod.pickupAddress || '',
      description: prod.description || '',
      imageUrl: existingImg,
      isCustomImage: Boolean(prod.isCustomImage || existingImg.startsWith('data:image/'))
    });
    setIsFormOpen(true);
  };

  const handleImageFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid JPG, PNG, or WEBP image file.', 'error');
      return;
    }

    try {
      setImageUploading(true);
      const dataUrl = await compressImageFileToDataUrl(file);
      setFormData(prev => ({
        ...prev,
        imageUrl: dataUrl,
        isCustomImage: true
      }));
      showToast('Product image uploaded & compressed for Buyer Portal sync!');
    } catch (err) {
      showToast(err.message || 'Image upload failed.', 'error');
    } finally {
      setImageUploading(false);
    }
  };

  const handleAutoSuggestImage = () => {
    const suggested = resolveProduceImage({ name: formData.name, category: formData.category }, formData.category);
    setFormData(prev => ({
      ...prev,
      imageUrl: suggested,
      isCustomImage: true
    }));
  };

  const handleSubmitProduct = (e) => {
    e.preventDefault();

    const payload = {
      ...formData,
      imageUrl: formData.imageUrl || resolveProduceImage({ name: formData.name, category: formData.category }, formData.category),
      isCustomImage: Boolean(formData.imageUrl)
    };

    if (!editingId) return;
    // Name, category, unit, Selling Price and MRP belong to the Product Catalogue page.
    const { name, category, unit, salesPrice, mrp, ...buyerDetails } = payload;
    const ok = updateProduct(editingId, buyerDetails);
    if (ok) setIsFormOpen(false);
  };

  const handleToggleStatus = (prod) => {
    const nextStatus = prod.status === 'Published' ? 'Hidden' : 'Published';
    updateProduct(prod.id, { status: nextStatus });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteProduct(deleteTarget.id);
    setDeleteTarget(null);
  };

  const previewImg = formData.imageUrl || resolveProduceImage({ name: formData.name || 'karupatti', category: formData.category }, formData.category);
  const commissionPct = getScenarioACommissionPercent(fpo);
  const isFormScenarioA = formData.scenario === 'Scenario A';
  const effectiveBaseCost = isFormScenarioA
    ? scenarioASupplierRate(formData.salesPrice, commissionPct)
    : Number(formData.baseCost || 0);
  const computedMargin = Number((Number(formData.salesPrice || 0) - effectiveBaseCost).toFixed(2));

  const renderActions = (prod) => (
    <div className="flex items-center space-x-1">
      <button
        type="button"
        onClick={() => handleToggleStatus(prod)}
        className={`p-1.5 rounded-lg border text-xs transition ${prod.status === 'Published'
          ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
          : 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
          }`}
        title={prod.status === 'Published' ? 'Published (click to hide from Buyer Portal)' : `${prod.status} (click to publish live)`}
      >
        {prod.status === 'Published' ? <Eye size={14} /> : <EyeOff size={14} />}
      </button>

      <button
        type="button"
        onClick={() => window.open(`/buyer/product/${prod.id}`, '_blank')}
        className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-sky-700 hover:border-sky-300 transition"
        title="Preview in Buyer Portal"
      >
        <ExternalLink size={14} />
      </button>

      <button
        type="button"
        onClick={() => handleOpenEditModal(prod)}
        className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-emerald-700 hover:border-emerald-300 transition"
        title="Edit Product Details & Image"
      >
        <Pencil size={14} />
      </button>

      <button
        type="button"
        onClick={() => setDeleteTarget(prod)}
        className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 transition"
        title="Delete Product"
      >
        <Trash2 size={14} />
      </button>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Buyer Portal Details</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              {products.length} Products • Live Sync
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Manage how catalogue products appear on the Buyer Portal (photo, description, tags, visibility). Products, Selling Price & MRP are managed in Product Catalogue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => navigate('/agent/pricing')}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl shadow-2xs transition"
          >
            Pricing & Margins (F06/F20)
          </button>
          <button
            onClick={() => navigate('/agent/product-details')}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center space-x-1.5"
          >
            <Plus size={15} />
            <span>Add Product in Catalogue</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search produce name, variety, category, supplier..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {['All', 'Scenario A', 'Scenario B'].map(scen => (
            <button
              key={scen}
              type="button"
              onClick={() => setScenarioFilter(scen)}
              className={`px-3 py-1.5 rounded-xl font-bold border transition ${scenarioFilter === scen
                ? 'bg-emerald-800 text-white border-emerald-800'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
            >
              {scen}
            </button>
          ))}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-slate-700"
          >
            <option value="All">All Statuses</option>
            <option value="Published">Published Live</option>
            <option value="Hidden">Hidden</option>
            <option value="Draft">Draft</option>
          </select>

          <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl">
            {[
              { id: 'table', label: 'Table', icon: List },
              { id: 'card', label: 'Cards', icon: LayoutGrid }
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => changeViewMode(id)}
                aria-pressed={viewMode === id}
                className={`px-3 py-1 rounded-lg font-bold flex items-center space-x-1.5 transition ${viewMode === id ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
              >
                <Icon size={14} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid of Product Cards */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <ImageIcon size={32} className="mx-auto text-slate-300" />
          <h3 className="text-sm font-bold text-slate-800">No Matching Products Found</h3>
          <p className="text-xs text-slate-500">Adjust your filters, or add products in the Product Catalogue.</p>
          <button
            onClick={() => navigate('/agent/product-details')}
            className="px-4 py-2 bg-emerald-700 text-white text-xs font-bold rounded-xl"
          >
            Open Product Catalogue
          </button>
        </div>
      ) : viewMode === 'table' ? (
        /* Table View */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 text-center w-12">S.No</th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4">Scenario</th>
                  <th className="py-3 px-4">Tags</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4">Selling Price</th>
                  <th className="py-3 px-4">MRP</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((prod, sNo) => {
                  const outOfStock = Number(prod.availableQuantity) === 0;
                  const supplier = getSupplierInfo(prod);
                  return (
                    <tr key={prod.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-4 text-center w-12 text-slate-400 font-semibold">{sNo + 1}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-3 min-w-[240px]">
                          <img
                            src={getProduceThumbnail(prod)}
                            alt={prod.name}
                            onError={(e) => {
                              e.currentTarget.src = resolveProduceImage(prod.name, prod.category);
                            }}
                            className="w-11 h-11 rounded-lg object-cover border border-slate-200 flex-shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-slate-800 truncate max-w-[280px]" title={prod.name}>{prod.name}</p>
                            <p className="text-[11px] text-slate-500 truncate max-w-[280px]">
                              {prod.category}
                              {prod.variety ? ` • ${prod.variety}` : ''}
                            </p>
                            <p className="font-mono text-[10px] text-slate-400">{prod.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {supplier.name ? (
                          <div className="min-w-[140px]">
                            <p className="font-semibold text-slate-800 flex items-center gap-1">
                              <User size={12} className="text-slate-400 flex-shrink-0" />
                              <span className="truncate max-w-[180px]" title={supplier.name}>{supplier.name}</span>
                            </p>
                            {supplier.location && (
                              <p className="text-[11px] text-slate-500 truncate max-w-[180px]" title={supplier.location}>
                                {supplier.location}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap ${prod.scenario === 'Scenario A' ? 'bg-emerald-100 text-emerald-800' : 'bg-sky-100 text-sky-800'
                          }`}>
                          {prod.scenario}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col items-start gap-1">
                          {prod.giTag && <GiBadge size="sm" />}
                          {prod.fpoTag && (
                            <span className="bg-emerald-50 text-emerald-800 text-[10px] px-2 py-0.5 rounded-full font-semibold whitespace-nowrap">
                              FPO Assured
                            </span>
                          )}
                          {!prod.giTag && !prod.fpoTag && <span className="text-slate-300">—</span>}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`font-semibold ${outOfStock ? 'text-rose-600' : 'text-slate-700'}`}>
                          {prod.availableQuantity} {prod.unit}
                        </span>
                        {outOfStock && (
                          <p className="text-[10px] text-rose-500 font-semibold">
                            {prod.scenario === 'Scenario A' ? 'Hidden on Buyer Portal' : 'Out of Stock'}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono font-extrabold text-[#0f766e] whitespace-nowrap">
                        ₹{prod.salesPrice}/{prod.unit}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">
                        {Number(prod.mrp) > 0 ? <span className="line-through">₹{prod.mrp}</span> : <span className="text-slate-300">—</span>}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${prod.status === 'Published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                          {prod.status === 'Published' ? 'Published' : prod.status === 'Draft' ? 'Draft (not listed)' : 'Hidden from buyers'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex justify-end">{renderActions(prod)}</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5 sm:gap-6">
          {filteredProducts.map((prod) => (
            <div
              key={prod.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                {/* Product Image & Badges */}
                <div className="relative h-44 bg-slate-100 overflow-hidden">
                  <img
                    src={getProduceThumbnail(prod)}
                    alt={prod.name}
                    onError={(e) => {
                      e.currentTarget.src = resolveProduceImage(prod.name, prod.category);
                    }}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />

                  {/* Scenario & Draft Badge */}
                  <div className="absolute top-2.5 left-2.5 flex flex-col items-start space-y-1">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold shadow-sm ${prod.scenario === 'Scenario A'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-sky-700 text-white'
                      }`}>
                      {prod.scenario}
                    </span>
                    {prod.status !== 'Published' && (
                      <span className="px-2 py-0.5 rounded bg-slate-900/85 text-amber-300 text-[10px] font-bold">
                        {prod.status === 'Draft' ? 'Draft (not listed)' : 'Hidden from buyers'}
                      </span>
                    )}
                  </div>

                  {/* GI and FPO Badges */}
                  <div className="absolute top-2.5 right-2.5 flex flex-col items-end space-y-1">
                    {prod.giTag && <GiBadge size="sm" className="shadow-sm" />}
                    {prod.fpoTag && (
                      <span className="bg-emerald-900/80 backdrop-blur-sm text-emerald-200 text-[10px] px-2 py-0.5 rounded-full font-semibold">
                        FPO Assured
                      </span>
                    )}
                  </div>

                  {/* Zero Stock Alert */}
                  {Number(prod.availableQuantity) === 0 && (
                    <div className="absolute inset-x-0 bottom-0 bg-rose-700/90 py-1 px-3 text-center">
                      <span className="text-white text-[10px] font-bold uppercase tracking-wider">
                        {prod.scenario === 'Scenario A' ? 'Zero Qty (Hidden on Buyer Portal)' : 'Out of Stock (Notify Me Active)'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Body */}
                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="truncate max-w-[130px]">{prod.category}</span>
                    <span className="font-semibold text-slate-700">{prod.availableQuantity} {prod.unit} left</span>
                  </div>

                  <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-1" title={prod.name}>
                    {prod.name}
                  </h3>

                  <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                    {prod.description}
                  </p>

                  {/* Display Identity (A-I6 / B-I6) */}
                  <div className="pt-2 border-t border-slate-100 text-[11px] flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1 text-slate-500 min-w-0" title={getSupplierInfo(prod).location}>
                      <User size={12} className="text-slate-400 flex-shrink-0" />
                      <span className="truncate">
                        Supplier: <strong className="text-slate-800">{getSupplierInfo(prod).name || '—'}</strong>
                      </span>
                    </span>
                    <span className="font-mono text-[10px] text-slate-400 flex-shrink-0">{prod.id}</span>
                  </div>
                </div>
              </div>

              {/* Price & CRUD Actions Footer */}
              <div className="p-3.5 pt-2.5 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-baseline space-x-2">
                    <span className="text-[10px] font-bold uppercase text-slate-500">Selling:</span>
                    <span className="text-sm font-extrabold text-[#0f766e] font-mono">
                      ₹{prod.salesPrice}/{prod.unit}
                    </span>
                    {Number(prod.mrp) > 0 && (
                      <span className="text-[11px] text-slate-400 line-through font-mono">
                        MRP ₹{prod.mrp}
                      </span>
                    )}
                  </div>
                  {/* Cost & Margin hidden on Produce Catalogue (shown only on Supplier/Warehouse side) */}
                  {/* <div className="flex items-center space-x-2 text-[10px] text-slate-500 font-mono">
                    <span>Cost: ₹{prod.baseCost ?? prod.supplierPrice ?? prod.purchasePrice ?? 0}/{prod.unit}</span>
                    <span>•</span>
                    <span className="text-emerald-700 font-bold">
                      Margin: ₹{Math.max(0, Number(prod.salesPrice || 0) - Number(prod.baseCost ?? prod.supplierPrice ?? prod.purchasePrice ?? 0))}
                    </span>
                  </div> */}
                </div>

                {renderActions(prod)}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Product Modal with Image Upload */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={`Buyer Portal Details: ${formData.name}`}
        subtitle={`ID: ${editingId} • Updates sync live to Buyer Portal`}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmitProduct} className="space-y-4 text-xs">
          {/* Image Upload & Preview Section */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            <div className="relative h-32 rounded-xl overflow-hidden bg-white border border-slate-200 flex items-center justify-center">
              <img
                src={previewImg}
                alt="Preview"
                className="w-full h-full object-cover"
              />
              {formData.imageUrl && (
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, imageUrl: '', isCustomImage: false }))}
                  className="absolute top-1.5 right-1.5 p-1 bg-slate-900/75 text-white rounded-full hover:bg-rose-600 transition"
                  title="Clear uploaded image"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            <div className="sm:col-span-2 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={imageUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl shadow-xs flex items-center space-x-1.5 transition"
                >
                  <Upload size={14} />
                  <span>{imageUploading ? 'Processing Image...' : 'Upload Product Photo'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleAutoSuggestImage}
                  className="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold rounded-xl flex items-center space-x-1 transition"
                >
                  <Sparkles size={13} className="text-amber-500" />
                  <span>Auto-Suggest Produce Photo</span>
                </button>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                  Or Paste External Image URL
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={formData.imageUrl?.startsWith('data:') ? '' : formData.imageUrl}
                  onChange={(e) => setFormData(prev => ({ ...prev, imageUrl: e.target.value, isCustomImage: Boolean(e.target.value) }))}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-[11px] font-mono"
                />
              </div>
              <p className="text-[10px] text-slate-400">
                Uploaded photos are automatically resized & stored locally for instant live rendering in Buyer Marketplace cards.
              </p>
            </div>
          </div>

          {/* Catalogue master values (read-only here) */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="col-span-2">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Product</span>
              <span className="font-bold text-slate-800">{formData.name}</span>
              <span className="block text-[11px] text-slate-500">{formData.category}</span>
            </div>
            <div>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Selling Price</span>
              <span className="font-mono font-extrabold text-emerald-700">₹{Number(formData.salesPrice || 0).toLocaleString()} / {formData.unit}</span>
            </div>
            <div>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">MRP</span>
              <span className="font-mono text-slate-600">{Number(formData.mrp) > 0 ? `₹${Number(formData.mrp).toLocaleString()}` : '—'}</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/agent/product-details')}
              className="col-span-2 sm:col-span-4 text-left text-[11px] font-semibold text-emerald-700 hover:underline"
            >
              Change name, category, unit, Selling Price or MRP in Product Catalogue →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Variety / Grade</label>
              <input
                type="text"
                placeholder="e.g. First Harvest Grade A"
                value={formData.variety}
                onChange={(e) => setFormData(prev => ({ ...prev, variety: e.target.value }))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Procurement Scenario *</label>
              <select
                value={formData.scenario}
                onChange={(e) => setFormData(prev => ({ ...prev, scenario: e.target.value }))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
              >
                <option value="Scenario A">Scenario A (Direct Farmer Site • Sold by Grower)</option>
                <option value="Scenario B">Scenario B (FPO Warehouse • Sold by {fpo?.shortTitle || 'FPO'})</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Source Supplier / Farmer *</label>
              <select
                value={formData.supplierId}
                onChange={(e) => {
                  const sup = suppliers.find(s => s.id === e.target.value);
                  setFormData(prev => ({
                    ...prev,
                    supplierId: e.target.value,
                    pickupAddress: prev.scenario === 'Scenario A' ? (sup?.farmLocation || prev.pickupAddress) : prev.pickupAddress
                  }));
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
              >
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.district})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Unit</label>
                <div className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl font-semibold text-slate-600">
                  {formData.unit}
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Available Stock *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={formData.availableQuantity}
                  onChange={(e) => setFormData(prev => ({ ...prev, availableQuantity: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                />
              </div>
            </div>
          </div>

          {/* Pricing Section */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-emerald-50/60 border border-emerald-200 rounded-2xl">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {isFormScenarioA ? `Agreed Supplier Price (₹) — auto @ ${commissionPct}%` : 'FPO Purchase Price (₹)'}
              </label>
              {isFormScenarioA ? (
                <div className="w-full px-3 py-2 bg-white/70 border border-emerald-200 rounded-xl font-mono font-bold text-emerald-900">
                  ₹{effectiveBaseCost.toLocaleString()}
                </div>
              ) : (
                <input
                  type="number"
                  min="0"
                  required
                  value={formData.baseCost}
                  onChange={(e) => setFormData(prev => ({ ...prev, baseCost: e.target.value }))}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono font-bold"
                />
              )}
            </div>
            <div>
              <label className="block font-bold text-emerald-950 mb-1">Buyer Selling Price (₹)</label>
              <div className="w-full px-3 py-2 bg-white/70 border border-emerald-200 rounded-xl font-mono font-extrabold text-emerald-900">
                ₹{Number(formData.salesPrice || 0).toLocaleString()}
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">MRP (₹)</label>
              <div className="w-full px-3 py-2 bg-white/70 border border-slate-200 rounded-xl font-mono text-slate-600">
                {Number(formData.mrp) > 0 ? `₹${Number(formData.mrp).toLocaleString()}` : '—'}
              </div>
              <span className={`text-[10px] font-bold block mt-0.5 ${computedMargin > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                FPO {formData.scenario === 'Scenario A' ? 'Commission' : 'Margin'}: ₹{computedMargin}/{formData.unit}
              </span>
            </div>
          </div>

          {/* Tags, Status & Pickup Address */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Pickup / Hub Address</label>
              <input
                type="text"
                value={formData.pickupAddress}
                onChange={(e) => setFormData(prev => ({ ...prev, pickupAddress: e.target.value }))}
                placeholder="Farm location or Udumalpet warehouse bay"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Catalogue Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
              >
                <option value="Published">Published (Visible on Buyer Portal)</option>
                <option value="Hidden">Hidden (paused — not shown to buyers)</option>
                <option value="Draft">Draft (not ready — not shown to buyers)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <label className="flex items-center space-x-2 cursor-pointer font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={formData.fpoTag}
                onChange={(e) => setFormData(prev => ({ ...prev, fpoTag: e.target.checked }))}
                className="text-emerald-600 rounded"
              />
              <span>FPO Assured Tag</span>
            </label>

            <label className="flex items-center space-x-2 cursor-pointer font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={formData.giTag}
                onChange={(e) => setFormData(prev => ({ ...prev, giTag: e.target.checked }))}
                className="text-amber-600 rounded"
              />
              <span>GI Tagged Produce</span>
            </label>

            {formData.giTag && (
              <input
                type="text"
                placeholder="GI Certificate #"
                value={formData.giCertificate}
                onChange={(e) => setFormData(prev => ({ ...prev, giCertificate: e.target.value }))}
                className="px-3 py-1 bg-amber-50 border border-amber-200 rounded-lg font-mono text-[11px]"
              />
            )}
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Produce Description</label>
            <textarea
              rows="2"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Harvest method, purity certifications, nutritional value, and storage advice..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl shadow-xs flex items-center space-x-1.5"
            >
              <CheckCircle2 size={15} />
              <span>{editingId ? 'Save Product Changes' : 'Create & Publish Product'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Product from Catalogue?"
        subtitle={deleteTarget?.name}
        maxWidth="max-w-md"
      >
        <div className="space-y-4 text-xs">
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start space-x-2.5 text-rose-900">
            <AlertTriangle size={18} className="text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Permanent Removal Warning</p>
              <p className="mt-0.5 text-rose-800">
                Deleting <strong>{deleteTarget?.name}</strong> ({deleteTarget?.id}) removes it from Agent Product Catalogue, Inventory Matrix, and live Buyer Portal listings.
              </p>
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 border border-slate-200 rounded-xl font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-xs"
            >
              Confirm Delete Product
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

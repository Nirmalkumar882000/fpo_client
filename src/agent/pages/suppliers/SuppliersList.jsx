import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Plus,
  Award,
  Phone,
  MapPin,
  Eye,
  Edit2,
  Trash2,
  CheckCircle2,
  ShieldCheck
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';

export const SuppliersList = () => {
  const { suppliers, addSupplier, updateSupplier, deleteSupplier } = useApp();
  const navigate = useNavigate();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    email: '',
    address: '',
    village: '',
    district: '',
    farmLocation: '',
    supplierType: 'Member Farmer',
    associatedProducts: '',
    giEligibility: false,
    giCertificateRef: '',
    upiId: '',
    bankName: '',
    accountNumber: '',
    ifsc: ''
  });

  const handleOpenCreate = () => {
    setEditingSupplier(null);
    setFormData({
      name: '',
      mobile: '',
      email: '',
      address: '',
      village: '',
      district: '',
      farmLocation: '',
      supplierType: 'Member Farmer',
      associatedProducts: '',
      giEligibility: false,
      giCertificateRef: '',
      upiId: '',
      bankName: '',
      accountNumber: '',
      ifsc: ''
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (sup) => {
    setEditingSupplier(sup);
    setFormData({
      name: sup.name,
      mobile: sup.mobile,
      email: sup.email,
      address: sup.address,
      village: sup.village,
      district: sup.district,
      farmLocation: sup.farmLocation,
      supplierType: sup.supplierType,
      associatedProducts: (sup.associatedProducts || []).join(', '),
      giEligibility: sup.giEligibility,
      giCertificateRef: sup.giCertificateRef || '',
      upiId: sup.upiId || '',
      bankName: sup.bankDetails?.bankName || '',
      accountNumber: sup.bankDetails?.accountNumber || '',
      ifsc: sup.bankDetails?.ifsc || ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      name: formData.name,
      mobile: formData.mobile,
      email: formData.email,
      address: formData.address,
      village: formData.village,
      district: formData.district,
      farmLocation: formData.farmLocation,
      supplierType: formData.supplierType,
      associatedProducts: formData.associatedProducts.split(',').map(s => s.trim()).filter(Boolean),
      giEligibility: formData.giEligibility,
      giCertificateRef: formData.giCertificateRef,
      upiId: formData.upiId,
      bankDetails: {
        bankName: formData.bankName,
        accountNumber: formData.accountNumber,
        ifsc: formData.ifsc
      }
    };

    if (editingSupplier) {
      updateSupplier(editingSupplier.id, payload);
    } else {
      addSupplier(payload);
    }
    setIsModalOpen(false);
  };

  const columns = [
    {
      header: 'Supplier & Farm',
      accessor: 'name',
      render: (row) => (
        <div>
          <div className="flex items-center space-x-2">
            <span className="font-bold text-slate-900">{row.name}</span>
            {row.giEligibility && (
              <span className="bg-amber-100 text-amber-900 text-[10px] px-1.5 py-0.2 rounded font-bold flex items-center space-x-0.5">
                <Award size={10} />
                <span>GI Certified</span>
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5 flex items-center space-x-1">
            <MapPin size={11} className="text-slate-400" />
            <span>{row.village}, {row.district}</span>
          </p>
        </div>
      )
    },
    {
      header: 'Category & Type',
      accessor: 'supplierType',
      render: (row) => (
        <div>
          <span className="inline-block px-2 py-0.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-md">
            {row.supplierType}
          </span>
          <p className="text-[11px] text-slate-400 mt-1 max-w-xs truncate">
            {row.associatedProducts?.join(', ')}
          </p>
        </div>
      )
    },
    {
      header: 'Contact & UPI',
      accessor: 'mobile',
      render: (row) => (
        <div className="text-xs">
          <p className="font-mono text-slate-800">{row.mobile}</p>
          <p className="text-[11px] text-emerald-700 font-mono mt-0.5">{row.upiId || 'No UPI'}</p>
        </div>
      )
    },
    {
      header: 'Supplied Volume',
      accessor: 'totalSuppliedQty',
      render: (row) => (
        <div className="text-xs">
          <span className="font-bold text-slate-800">{row.totalSuppliedQty?.toLocaleString() || 0} Units</span>
          <p className="text-[10px] text-slate-400">Rating: ⭐ {row.rating || 5.0}</p>
        </div>
      )
    },
    {
      header: 'Status & Governance',
      accessor: 'status',
      render: (row) => (
        <div className="space-y-1">
          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold inline-block ${
            row.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
          }`}>
            {row.status}
          </span>
          {row.tagStatus?.includes('Suspended') && (
            <span className="block px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
              ⚠ {row.tagStatus}
            </span>
          )}
        </div>
      )
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end space-x-1.5">
          <button
            onClick={() => navigate(`/agent/suppliers/${row.id}`)}
            className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
            title="View Details & Deals"
          >
            <Eye size={15} />
          </button>
          <button
            onClick={() => handleOpenEdit(row)}
            className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition"
            title="Edit Supplier"
          >
            <Edit2 size={15} />
          </button>
          <button
            onClick={() => {
              if (window.confirm(`Delete supplier ${row.name}?`)) {
                deleteSupplier(row.id);
              }
            }}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
            title="Delete Supplier"
          >
            <Trash2 size={15} />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Suppliers Master Directory</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Flow F01
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Register and manage member farmers, palm climbers, artisan collectives, bank details, and GI tag eligibility.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center space-x-1.5"
        >
          <Plus size={16} />
          <span>Register New Supplier (F01)</span>
        </button>
      </div>

      {/* Suppliers Table */}
      <DataTable
        columns={columns}
        data={suppliers}
        searchPlaceholder="Search supplier name, village, mobile, or crop..."
        filterKey="supplierType"
        filterOptions={['Member Farmer', 'Artisan Producer', 'Organic Collective', 'Cooperative Farmer']}
      />

      {/* Add / Edit Supplier Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingSupplier ? `Edit Supplier: ${editingSupplier.name}` : 'Register New Farmer / Supplier (F01)'}
        subtitle="Capture KYC, farm site location, bank account details, and GI eligibility."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Farmer / Business Name</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="e.g. Arumugam Nadar & Sons"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Mobile Number</label>
              <input
                type="text"
                required
                value={formData.mobile}
                onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="+91 97512 33412"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Email (Optional)</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="farmer@gmail.com"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Supplier Type</label>
              <select
                value={formData.supplierType}
                onChange={(e) => setFormData({ ...formData, supplierType: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Member Farmer">Member Farmer</option>
                <option value="Artisan Producer">Artisan Producer</option>
                <option value="Organic Collective">Organic Collective</option>
                <option value="Cooperative Farmer">Cooperative Farmer</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Village</label>
              <input
                type="text"
                required
                value={formData.village}
                onChange={(e) => setFormData({ ...formData, village: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="Udangudi"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">District</label>
              <input
                type="text"
                required
                value={formData.district}
                onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="Thoothukudi"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Farm / Site Location Details</label>
              <input
                type="text"
                required
                value={formData.farmLocation}
                onChange={(e) => setFormData({ ...formData, farmLocation: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="Palmyra Groves, Kulasekarapattinam Road (Lat/Long)"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Associated Crops / Produce (comma-separated)</label>
              <input
                type="text"
                value={formData.associatedProducts}
                onChange={(e) => setFormData({ ...formData, associatedProducts: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="Palmyra Palm Jaggery, Palm Candy, Nungu"
              />
            </div>

            {/* GI Eligibility Toggle (Decision D01) */}
            <div className="sm:col-span-2 p-3 bg-amber-50/70 border border-amber-200 rounded-xl flex items-start space-x-3">
              <input
                type="checkbox"
                id="giElig"
                checked={formData.giEligibility}
                onChange={(e) => setFormData({ ...formData, giEligibility: e.target.checked })}
                className="mt-1 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
              <div className="flex-1 text-xs">
                <label htmlFor="giElig" className="font-bold text-amber-950 cursor-pointer">
                  Eligible for Geographical Indication (GI) Tag? (Decision D01)
                </label>
                <p className="text-amber-800 text-[11px] mt-0.5">
                  If enabled, supplier products carry verified GI cert ref and badge in Buyer Portal.
                </p>
                {formData.giEligibility && (
                  <input
                    type="text"
                    value={formData.giCertificateRef}
                    onChange={(e) => setFormData({ ...formData, giCertificateRef: e.target.value })}
                    className="mt-2 w-full px-3 py-1.5 bg-white border border-amber-300 rounded-lg text-xs"
                    placeholder="Enter GI Certificate Ref (e.g. GI-TN-UDG-438-2023)"
                  />
                )}
              </div>
            </div>

            {/* Bank & UPI */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">UPI ID for Settlement</label>
              <input
                type="text"
                value={formData.upiId}
                onChange={(e) => setFormData({ ...formData, upiId: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="farmer@upi"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Bank Name</label>
              <input
                type="text"
                value={formData.bankName}
                onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="Canara Bank / SBI"
              />
            </div>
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
              {editingSupplier ? 'Update Supplier' : 'Register Supplier'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

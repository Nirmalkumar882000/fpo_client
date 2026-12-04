import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Building2,
  Plus,
  Search,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  ShoppingCart,
  Award,
  CheckCircle2,
  ArrowUpRight,
  Filter
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';

export const ClientsList = () => {
  const navigate = useNavigate();
  const { clients = [], addClient, updateClient, orders = [], showToast } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedClientForView, setSelectedClientForView] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    businessName: '',
    category: 'Wholesale Organic Retailer',
    email: '',
    phone: '',
    gstNumber: '',
    billingAddress: '',
    city: 'Coimbatore',
    district: 'Coimbatore',
    pincode: '641012',
    creditLimit: 250000,
    preferredPaymentMode: 'Razorpay Gateway (NetBanking)'
  });

  const categories = [
    'All',
    'Wholesale Organic Retailer',
    'Agricultural Co-operative Society',
    'Food Processing & Confectionery',
    'Commercial Sweet Manufacturer',
    'Community Consumer Group'
  ];

  const filteredClients = clients.filter(c => {
    const matchesSearch = 
      (c.businessName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.district || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.gstNumber || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = selectedCategory === 'All' || c.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  const totalClients = clients.length;
  const totalLifetimeSpend = clients.reduce((sum, c) => sum + (Number(c.lifetimeSpend) || 0), 0);
  const totalOutstanding = clients.reduce((sum, c) => sum + (Number(c.outstandingBalance) || 0), 0);

  const handleCreateClient = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.businessName) {
      showToast('Please enter both business and contact name.', 'error');
      return;
    }

    addClient(formData);
    setIsAddModalOpen(false);
    setFormData({
      name: '',
      businessName: '',
      category: 'Wholesale Organic Retailer',
      email: '',
      phone: '',
      gstNumber: '',
      billingAddress: '',
      city: 'Coimbatore',
      district: 'Coimbatore',
      pincode: '641012',
      creditLimit: 250000,
      preferredPaymentMode: 'Razorpay Gateway (NetBanking)'
    });
  };

  const columns = [
    {
      header: 'Client / Enterprise',
      accessor: 'businessName',
      render: (row) => (
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center font-bold text-sm shrink-0">
            <Building2 size={18} />
          </div>
          <div>
            <span className="font-bold text-slate-900 block">{row.businessName || row.name}</span>
            <span className="text-[11px] text-slate-500 flex items-center space-x-1">
              <span>{row.name}</span>
              <span>•</span>
              <span className="font-mono text-emerald-800 font-semibold">{row.id}</span>
            </span>
          </div>
        </div>
      )
    },
    {
      header: 'Category & Location',
      accessor: 'category',
      render: (row) => (
        <div>
          <span className="inline-block px-2 py-0.5 bg-slate-100 text-slate-800 rounded text-xs font-semibold">
            {row.category}
          </span>
          <p className="text-[11px] text-slate-500 flex items-center space-x-1 mt-1">
            <MapPin size={11} className="text-slate-400" />
            <span>{row.district || row.city}, Tamil Nadu</span>
          </p>
        </div>
      )
    },
    {
      header: 'Contact & GST',
      accessor: 'phone',
      render: (row) => (
        <div className="text-xs space-y-0.5">
          <p className="font-mono text-slate-700">{row.phone}</p>
          <p className="text-slate-400 text-[11px] truncate max-w-[150px]">{row.email}</p>
          <p className="font-mono text-[10px] text-emerald-700 font-bold">GST: {row.gstNumber}</p>
        </div>
      )
    },
    {
      header: 'FPO Spend & Orders',
      accessor: 'lifetimeSpend',
      render: (row) => (
        <div className="text-xs">
          <span className="font-extrabold text-slate-900 text-sm block">
            ₹{(row.lifetimeSpend || 0).toLocaleString('en-IN')}
          </span>
          <span className="text-[11px] text-slate-500">
            {row.ordersCount || 0} Orders Placed
          </span>
        </div>
      )
    },
    {
      header: 'Credit Terms',
      accessor: 'creditLimit',
      render: (row) => (
        <div className="text-xs">
          <span className="text-slate-600 block">Limit: ₹{(row.creditLimit || 0).toLocaleString('en-IN')}</span>
          <span className={`text-[11px] font-bold ${row.outstandingBalance > 0 ? 'text-amber-600' : 'text-emerald-700'}`}>
            Due: ₹{(row.outstandingBalance || 0).toLocaleString('en-IN')}
          </span>
        </div>
      )
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end space-x-2">
          <button
            onClick={() => setSelectedClientForView(row)}
            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition"
            title="View Full Client Profile"
          >
            Profile
          </button>
          <button
            onClick={() => navigate('/agent/manual-orders')}
            className="px-2.5 py-1 bg-[#0f766e] hover:bg-[#0d5f59] text-white text-xs font-bold rounded-lg transition flex items-center space-x-1"
            title="Book New Order for Client"
          >
            <ShoppingCart size={12} />
            <span>New Order</span>
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Clients & Institutional Buyers</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              B2B Accounts
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Manage wholesale retailers, agricultural cooperatives, food processing companies, and direct institutional clients.
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center space-x-1.5"
        >
          <Plus size={15} />
          <span>Register New B2B Client</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Registered Clients</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Users size={16} />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">{totalClients}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Wholesale and bulk cooperative partners</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total B2B Procurement Spend</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Award size={16} />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-emerald-950 mt-2">₹{totalLifetimeSpend.toLocaleString('en-IN')}</p>
          <p className="text-[11px] text-emerald-700 font-medium mt-0.5">Realized across wholesale contracts</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Outstanding Credit</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <CreditCard size={16} />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">₹{totalOutstanding.toLocaleString('en-IN')}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Within permissible credit cycle</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
          <input
            type="text"
            placeholder="Search by client, contact, district, or GST..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <Filter size={14} className="text-slate-400 shrink-0" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full sm:w-auto flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Clients Table */}
      <DataTable
        columns={columns}
        data={filteredClients}
        keyField="id"
        emptyMessage="No B2B clients found matching your search."
      />

      {/* Register New Client Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Register New B2B Client / Wholesale Buyer"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleCreateClient} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-1">
              <label className="block font-semibold text-slate-700 mb-1">Business / Enterprise Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Madurai Heritage Sweets"
                value={formData.businessName}
                onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block font-semibold text-slate-700 mb-1">Contact Officer Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. S. Meenakshi Sundaram"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Client Category *</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium"
              >
                {categories.filter(c => c !== 'All').map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">GST Number</label>
              <input
                type="text"
                placeholder="e.g. 33AABCA9918K1ZX"
                value={formData.gstNumber}
                onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
              <input
                type="text"
                required
                placeholder="+91 98421 99120"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Official Email</label>
              <input
                type="email"
                placeholder="procurement@client.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <div className="col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Registered Billing & Delivery Address *</label>
              <input
                type="text"
                required
                placeholder="Street address, commercial bay or hub"
                value={formData.billingAddress}
                onChange={(e) => setFormData({ ...formData, billingAddress: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">District *</label>
              <input
                type="text"
                required
                value={formData.district}
                onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Credit Limit (₹)</label>
              <input
                type="number"
                value={formData.creditLimit}
                onChange={(e) => setFormData({ ...formData, creditLimit: Number(e.target.value) })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
              />
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-700 font-semibold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl shadow-xs transition"
            >
              Register Client
            </button>
          </div>
        </form>
      </Modal>

      {/* View Client Profile Modal */}
      <Modal
        isOpen={!!selectedClientForView}
        onClose={() => setSelectedClientForView(null)}
        title={selectedClientForView?.businessName || 'Client Profile'}
        maxWidth="max-w-lg"
      >
        {selectedClientForView && (
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">B2B Account</span>
                <p className="font-extrabold text-emerald-950 text-base">{selectedClientForView.businessName}</p>
                <p className="text-slate-600 mt-0.5">{selectedClientForView.category}</p>
              </div>
              <span className="bg-emerald-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-lg">
                Active Client
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-700">
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 block text-[10px]">Contact Person</span>
                <span className="font-bold text-slate-900">{selectedClientForView.name}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 block text-[10px]">Mobile Phone</span>
                <span className="font-mono font-bold text-slate-900">{selectedClientForView.phone}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 block text-[10px]">GST Identification</span>
                <span className="font-mono font-bold text-emerald-800">{selectedClientForView.gstNumber}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 block text-[10px]">Official Email</span>
                <span className="font-medium text-slate-900 truncate block">{selectedClientForView.email}</span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl space-y-1">
              <span className="text-slate-400 block text-[10px]">Billing & Hub Address</span>
              <p className="text-slate-800 leading-relaxed font-medium">{selectedClientForView.billingAddress}</p>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedClientForView(null)}
                className="px-4 py-2 bg-slate-800 text-white text-xs font-bold rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

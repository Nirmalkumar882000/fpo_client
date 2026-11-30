import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Phone,
  Mail,
  Award,
  CreditCard,
  Building,
  FileSpreadsheet,
  Warehouse
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const SupplierDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { suppliers, offers, inventory } = useApp();

  const supplier = suppliers.find(s => s.id === id);

  if (!supplier) {
    return (
      <div className="p-8 text-center">
        <p className="text-slate-500">Supplier not found.</p>
        <button
          onClick={() => navigate('/agent/suppliers')}
          className="mt-3 px-4 py-2 bg-emerald-700 text-white text-xs font-semibold rounded-xl"
        >
          Return to Suppliers List
        </button>
      </div>
    );
  }

  const supplierOffers = offers.filter(o => o.supplierId === supplier.id);
  const supplierInventory = inventory.filter(i => i.supplierId === supplier.id);

  return (
    <div className="space-y-6">
      {/* Back button & Header */}
      <div>
        <button
          onClick={() => navigate('/agent/suppliers')}
          className="text-xs font-semibold text-slate-500 hover:text-emerald-700 flex items-center space-x-1.5 mb-2 transition"
        >
          <ArrowLeft size={14} />
          <span>Back to Suppliers Directory</span>
        </button>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-3">
              <h1 className="text-2xl font-bold text-slate-800">{supplier.name}</h1>
              {supplier.giEligibility && (
                <span className="bg-amber-100 text-amber-900 text-xs px-2 py-0.5 rounded-full font-bold flex items-center space-x-1">
                  <Award size={12} />
                  <span>GI Producer Certified</span>
                </span>
              )}
              <span className="bg-emerald-50 text-emerald-800 text-xs px-2 py-0.5 rounded-full font-semibold">
                {supplier.status}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 flex items-center space-x-2">
              <MapPin size={13} className="text-slate-400" />
              <span>{supplier.farmLocation || `${supplier.village}, ${supplier.district}`}</span>
            </p>
          </div>

          <button
            onClick={() => navigate(`/agent/offers/create?supplierId=${supplier.id}`)}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center space-x-1.5"
          >
            <FileSpreadsheet size={15} />
            <span>Create Supply Offer for this Supplier (F02)</span>
          </button>
        </div>
      </div>

      {/* Supplier Profile Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Contact & KYC Info */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">KYC & Contact Details</h2>
          <div className="space-y-2 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px]">Mobile Number</span>
              <p className="font-semibold text-slate-800">{supplier.mobile}</p>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Email</span>
              <p className="text-slate-700">{supplier.email || 'None'}</p>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Village & District</span>
              <p className="text-slate-700">{supplier.village}, {supplier.district}</p>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Full Address</span>
              <p className="text-slate-700">{supplier.address}</p>
            </div>
          </div>
        </div>

        {/* Banking & Settlement Details */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Settlement & Banking</h2>
          <div className="space-y-2 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px]">UPI ID</span>
              <p className="font-mono font-bold text-emerald-800">{supplier.upiId || 'Not provided'}</p>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Bank Name</span>
              <p className="text-slate-800 font-semibold">{supplier.bankDetails?.bankName || 'N/A'}</p>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Account Number</span>
              <p className="font-mono text-slate-800">{supplier.bankDetails?.accountNumber || 'N/A'}</p>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">IFSC Code</span>
              <p className="font-mono text-slate-800">{supplier.bankDetails?.ifsc || 'N/A'}</p>
            </div>
          </div>
        </div>

        {/* Associated Crops & Stats */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Crop Portfolio & Performance</h2>
          <div className="space-y-2 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px]">Producer Type</span>
              <span className="inline-block px-2 py-0.5 bg-emerald-50 text-emerald-800 font-bold rounded">
                {supplier.supplierType}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Associated Produce</span>
              <p className="text-slate-700">{supplier.associatedProducts?.join(', ')}</p>
            </div>
            {supplier.giEligibility && (
              <div>
                <span className="text-slate-400 block text-[10px]">GI Certificate Reference</span>
                <p className="font-mono text-amber-800 font-bold">{supplier.giCertificateRef}</p>
              </div>
            )}
            <div>
              <span className="text-slate-400 block text-[10px]">Total Supplied</span>
              <p className="font-bold text-slate-900">{supplier.totalSuppliedQty?.toLocaleString() || 0} Units</p>
            </div>
          </div>
        </div>
      </div>

      {/* Offers & Inventory Tabs/Tables */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-slate-800 flex items-center space-x-2">
          <FileSpreadsheet size={16} className="text-emerald-700" />
          <span>Active & Historical Supply Offers ({supplierOffers.length})</span>
        </h2>

        {supplierOffers.length === 0 ? (
          <p className="text-xs text-slate-400 py-4">No supply offers logged for this supplier yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100 uppercase">
                <tr>
                  <th className="p-3">Offer ID</th>
                  <th className="p-3">Crop / Variety</th>
                  <th className="p-3">Scenario</th>
                  <th className="p-3">Quantity</th>
                  <th className="p-3">Agreed Price</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {supplierOffers.map((off) => (
                  <tr key={off.id} className="hover:bg-slate-50 transition">
                    <td className="p-3 font-mono font-bold text-slate-800">{off.id}</td>
                    <td className="p-3 font-semibold text-slate-900">{off.productName} ({off.variety})</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        off.scenario === 'Scenario A' ? 'bg-emerald-50 text-emerald-800' : 'bg-sky-50 text-sky-800'
                      }`}>
                        {off.scenario}
                      </span>
                    </td>
                    <td className="p-3">{off.quantity} {off.unit}</td>
                    <td className="p-3 font-bold text-emerald-900">₹{off.agreedPrice || off.supplierExpectedPrice}/{off.unit}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800">
                        {off.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  BarChart3,
  Download,
  Printer,
  Calendar,
  Filter,
  Users,
  Package,
  CheckCircle2,
  TrendingUp,
  Percent,
  IndianRupee,
  FileSpreadsheet
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CommunicationLogPanel } from './CommunicationLog';

export const ReportsHub = () => {
  const { suppliers, products, orders, inventory, ledgers, complaints } = useApp();
  const [activeReport, setActiveReport] = useState('supplier'); // supplier, products, scenarios, commission, complaints

  const exportCSV = (filename, rows) => {
    if (!rows || !rows.length) return;
    const separator = ',';
    const keys = Object.keys(rows[0]);
    const csvContent =
      keys.join(separator) +
      '\n' +
      rows.map(row => {
        return keys.map(k => {
          let cell = row[k] === null || row[k] === undefined ? '' : row[k];
          cell = String(cell).replace(/"/g, '""');
          if (cell.search(/("|,|\n)/g) >= 0) {
            cell = `"${cell}"`;
          }
          return cell;
        }).join(separator);
      }).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Business Reports</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Audit & Compliance
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handlePrint}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl shadow-sm transition flex items-center space-x-1.5"
          >
            <Printer size={14} />
            <span>Print Current Report</span>
          </button>
        </div>
      </div>

      {/* Report Selector Tabs */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-slate-200/80 rounded-2xl">
        {[
          { id: 'supplier', label: 'Supplier Performance' },
          { id: 'products', label: 'Sales & Margin Report' },
          { id: 'scenarios', label: 'Scenario A vs B Audit' },
          { id: 'commission', label: 'Commission Realization' },
          { id: 'complaints', label: 'Complaints & Tag Penalties' },
          { id: 'communications', label: 'SMS & WhatsApp Log' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveReport(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              activeReport === tab.id
                ? 'bg-white text-emerald-950 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeReport === 'communications' && <CommunicationLogPanel />}

      {/* Report Tables Container */}
      {activeReport !== 'communications' && (
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4 print-container">
        {/* Supplier Performance Report */}
        {activeReport === 'supplier' && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Supplier Sourcing & Performance Report</h2>
                <p className="text-xs text-slate-500">Volume supplied, village location, and GI eligibility status</p>
              </div>
              <button
                onClick={() => exportCSV('suppliers_report', suppliers)}
                className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-xs rounded-lg transition flex items-center space-x-1"
              >
                <Download size={13} />
                <span>Export CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                  <tr>
                    <th className="p-3 text-center w-12">S.No</th>
                    <th className="p-3">Supplier Name</th>
                    <th className="p-3">Village / District</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">GI Certified</th>
                    <th className="p-3">Total Volume</th>
                    <th className="p-3">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {suppliers.map((s, sNo) => (
                    <tr key={s.id}>
                      <td className="p-3 text-center w-12 text-slate-400 font-semibold">{sNo + 1}</td>
                      <td className="p-3 font-bold text-slate-900">{s.name}</td>
                      <td className="p-3 text-slate-600">{s.village}, {s.district}</td>
                      <td className="p-3">{s.supplierType}</td>
                      <td className="p-3 font-semibold">{s.giEligibility ? 'Yes (GI Tagged)' : 'No'}</td>
                      <td className="p-3 font-bold">{s.totalSuppliedQty?.toLocaleString()} Units</td>
                      <td className="p-3 text-emerald-700 font-bold">⭐ {s.rating}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Product Sales Report */}
        {activeReport === 'products' && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Sales & Margin Report</h2>
                <p className="text-xs text-slate-500">Sales prices, commissions, available inventory and status</p>
              </div>
              <button
                onClick={() => exportCSV('products_sales_report', products)}
                className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-xs rounded-lg transition flex items-center space-x-1"
              >
                <Download size={13} />
                <span>Export CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                  <tr>
                    <th className="p-3 text-center w-12">S.No</th>
                    <th className="p-3">Produce</th>
                    <th className="p-3">Scenario</th>
                    <th className="p-3">Cost Price</th>
                    <th className="p-3">Sales Price</th>
                    <th className="p-3">Commission / Margin</th>
                    <th className="p-3">Available Stock</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((p, sNo) => (
                    <tr key={p.id}>
                      <td className="p-3 text-center w-12 text-slate-400 font-semibold">{sNo + 1}</td>
                      <td className="p-3 font-bold text-slate-900">{p.name}</td>
                      <td className="p-3 font-semibold">{p.scenario}</td>
                      <td className="p-3 font-mono">₹{p.supplierPrice || p.purchasePrice}</td>
                      <td className="p-3 font-mono font-bold text-emerald-900">₹{p.salesPrice}</td>
                      <td className="p-3 font-mono text-emerald-700 font-bold">₹{p.commissionOrMargin}</td>
                      <td className="p-3">{p.availableQuantity} {p.unit}</td>
                      <td className="p-3 font-semibold text-slate-700">{p.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Scenario Comparison Report */}
        {activeReport === 'scenarios' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Scenario A vs Scenario B Operational Audit</h2>
                <p className="text-xs text-slate-500">Comparison of commission deals vs FPO direct procurements</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2 text-xs">
                <h3 className="font-bold text-emerald-950 text-sm">Scenario A – Commission Model</h3>
                <p className="text-slate-600">Goods stored on supplier farms; FPO facilitates marketing & QC for a fee.</p>
                <div className="space-y-1 pt-2 font-mono">
                  <p>• Active Products: {products.filter(p => p.scenario === 'Scenario A').length}</p>
                  <p>• Supplier Site Stock: {inventory.filter(i => i.scenario === 'Scenario A').reduce((a, b) => a + b.availableQuantity, 0)} Units</p>
                  <p>• Orders Fulfilled: {orders.filter(o => o.scenario === 'Scenario A').length}</p>
                </div>
              </div>

              <div className="p-4 bg-sky-50/70 border border-sky-200 rounded-xl space-y-2 text-xs">
                <h3 className="font-bold text-sky-950 text-sm">Scenario B – Direct Procurement</h3>
                <p className="text-slate-600">FPO purchases produce, stores in central warehouse, and sells with margin.</p>
                <div className="space-y-1 pt-2 font-mono">
                  <p>• Active Products: {products.filter(p => p.scenario === 'Scenario B').length}</p>
                  <p>• Central Warehouse Stock: {inventory.filter(i => i.scenario === 'Scenario B').reduce((a, b) => a + b.availableQuantity, 0)} Units</p>
                  <p>• Orders Fulfilled: {orders.filter(o => o.scenario === 'Scenario B').length}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Commission Realization Report */}
        {activeReport === 'commission' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">FPO Commission & Margin Income Realization</h2>
                <p className="text-xs text-slate-500">Retained revenue per delivered order</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                  <tr>
                    <th className="p-3 text-center w-12">S.No</th>
                    <th className="p-3">Commission ID</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Order Ref</th>
                    <th className="p-3">Sales Amount</th>
                    <th className="p-3">Supplier Payable</th>
                    <th className="p-3">Net Commission</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ledgers?.fpoCommissionLedger?.map((c, sNo) => (
                    <tr key={c.id}>
                      <td className="p-3 text-center w-12 text-slate-400 font-semibold">{sNo + 1}</td>
                      <td className="p-3 font-mono font-bold">{c.id}</td>
                      <td className="p-3">{c.date}</td>
                      <td className="p-3 font-mono">{c.orderId}</td>
                      <td className="p-3 font-mono">₹{c.salesAmount?.toLocaleString()}</td>
                      <td className="p-3 font-mono">₹{c.supplierPayable?.toLocaleString()}</td>
                      <td className="p-3 font-mono font-bold text-emerald-950 text-sm">₹{c.commissionEarned?.toLocaleString()}</td>
                      <td className="p-3 font-semibold text-emerald-700">{c.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Complaints Report */}
        {activeReport === 'complaints' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Complaints & Quality Governance Audit</h2>
                <p className="text-xs text-slate-500">Record of quality disputes and tag penalties enforced</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                  <tr>
                    <th className="p-3 text-center w-12">S.No</th>
                    <th className="p-3">Complaint ID</th>
                    <th className="p-3">Produce</th>
                    <th className="p-3">Buyer</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Verdict</th>
                    <th className="p-3">Tag Action Taken</th>
                    <th className="p-3">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {complaints.map((cp, sNo) => (
                    <tr key={cp.id}>
                      <td className="p-3 text-center w-12 text-slate-400 font-semibold">{sNo + 1}</td>
                      <td className="p-3 font-mono font-bold">{cp.id}</td>
                      <td className="p-3 font-semibold">{cp.productName}</td>
                      <td className="p-3">{cp.buyerName}</td>
                      <td className="p-3 text-rose-800">{cp.category}</td>
                      <td className="p-3 font-bold">{cp.status}</td>
                      <td className="p-3 font-semibold text-rose-700">{cp.tagActionTaken}</td>
                      <td className="p-3 text-slate-700">{cp.outcome}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
      )}
    </div>
  );
};

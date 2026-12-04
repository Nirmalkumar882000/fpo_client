import React, { useState } from 'react';
import {
  Database,
  Download,
  Upload,
  RefreshCw,
  FileJson,
  CheckCircle2,
  AlertCircle,
  Copy,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { storageService } from '../../services/storageService';
import { unifiedStorageService } from '../../../shared/services/unifiedStorageService';

export const DataManagement = () => {
  const { showToast, reloadAll, orders, products } = useApp();

  const [importStatus, setImportStatus] = useState(null);
  const [jsonText, setJsonText] = useState('');

  // 1. Export Published Catalogue for Buyer Portal
  const handleExportCatalogue = () => {
    try {
      const data = storageService.exportCatalogueForBuyer();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `velaan_bay_catalogue_export_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast(`Exported ${data.productCount} published products for Buyer Portal.`);
    } catch (e) {
      showToast(`Export failed: ${e.message}`, 'error');
    }
  };

  // 2. Import Orders from Buyer Portal JSON File
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        const res = storageService.importBuyerOrders(parsed);
        if (res.success) {
          reloadAll();
          setImportStatus({
            type: 'success',
            message: `Successfully imported ${res.count} new buyer order(s). Total pipeline orders: ${res.totalOrders}.`
          });
          showToast(`Imported ${res.count} orders successfully!`);
        }
      } catch (err) {
        setImportStatus({
          type: 'error',
          message: `Failed to import JSON: ${err.message}`
        });
        showToast('JSON validation failed', 'error');
      }
    };
    reader.readAsText(file);
  };

  // 3. Paste JSON manually
  const handlePasteImport = () => {
    if (!jsonText.trim()) return;
    try {
      const parsed = JSON.parse(jsonText);
      const res = storageService.importBuyerOrders(parsed);
      if (res.success) {
        reloadAll();
        setJsonText('');
        setImportStatus({
          type: 'success',
          message: `Successfully imported ${res.count} buyer orders from pasted JSON.`
        });
        showToast(`Imported ${res.count} orders.`);
      }
    } catch (err) {
      setImportStatus({
        type: 'error',
        message: `Invalid JSON format: ${err.message}`
      });
      showToast('Invalid JSON', 'error');
    }
  };

  // 4. Full Agent Portal Backup
  const handleFullBackup = () => {
    const backupStr = storageService.exportAllAgentData();
    const blob = new Blob([backupStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `velaan_bay_agent_portal_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Full Agent Portal backup downloaded.');
  };

  // 5. Reset to seed
  const handleResetData = () => {
    if (window.confirm('Reset all platform demo data to fresh, verified agricultural records? This cannot be undone.')) {
      unifiedStorageService.resetAll();
      storageService.resetDemoData();
      reloadAll();
      showToast('All demo records reset successfully across Agent and Buyer portals.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">JSON Data Exchange & Sync Bridge</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Cross-Portal Bridge
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Exchange data between Agent Portal (port 5173) and Buyer Portal (port 5174) with zero backend dependency.
          </p>
        </div>

        <button
          onClick={handleResetData}
          className="px-4 py-2 border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold rounded-xl shadow-sm transition flex items-center space-x-1.5"
        >
          <RefreshCw size={14} />
          <span>Reset Demo Data</span>
        </button>
      </div>

      {/* Main Bridge Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: Export Published Catalogue */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                <Download size={20} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Step A: Export Catalogue to Buyer Portal</h2>
                <p className="text-xs text-slate-500">Exports all approved products, prices, and available stock</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed mt-2">
              Exports a verified JSON payload containing all <strong>Published</strong> items with their respective business scenarios (Scenario A vs B), prices, available stock, FPO tags, and registered GI tags.
            </p>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-mono text-slate-600 space-y-1 mt-4">
              <p>• Published Products: {products.filter(p => p.status === 'Published').length}</p>
              <p>• Format: velaan_bay_catalogue_export.json</p>
              <p>• Destination: Buyer Portal (Data Sync page)</p>
            </div>
          </div>

          <button
            onClick={handleExportCatalogue}
            className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center justify-center space-x-2"
          >
            <Download size={16} />
            <span>Download Catalogue JSON for Buyer Portal</span>
          </button>
        </div>

        {/* Card 2: Import Orders from Buyer Portal */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-800 flex items-center justify-center">
                <Upload size={20} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Step B: Import Orders from Buyer Portal</h2>
                <p className="text-xs text-slate-500">Upload JSON exported by buyers upon checkout</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed mt-2">
              Import orders placed on the Buyer Portal. Automatically locks corresponding stock (Decisions D11 & D25) and populates your live order queue.
            </p>

            {importStatus && (
              <div className={`p-3 rounded-xl border text-xs flex items-start space-x-2 mt-3 ${
                importStatus.type === 'success' ? 'bg-emerald-50 text-emerald-900 border-emerald-200' : 'bg-rose-50 text-rose-900 border-rose-200'
              }`}>
                {importStatus.type === 'success' ? <CheckCircle2 size={16} className="shrink-0 text-emerald-600" /> : <AlertCircle size={16} className="shrink-0 text-rose-600" />}
                <span>{importStatus.message}</span>
              </div>
            )}

            <div className="mt-4">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Upload velaan_bay_orders_export.json:
              </label>
              <input
                type="file"
                accept=".json"
                onChange={handleFileUpload}
                className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100 cursor-pointer"
              />
            </div>
          </div>

          <div className="pt-2">
            <details className="text-xs text-slate-500 cursor-pointer">
              <summary className="font-semibold text-slate-700">Or paste Buyer Orders JSON directly</summary>
              <div className="mt-2 space-y-2">
                <textarea
                  rows={3}
                  value={jsonText}
                  onChange={(e) => setJsonText(e.target.value)}
                  placeholder='{"exportType":"VELAAN_BAY_BUYER_ORDERS","orders":[...]}'
                  className="w-full p-2 bg-slate-50 border rounded-lg font-mono text-[11px]"
                />
                <button
                  onClick={handlePasteImport}
                  className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-lg transition"
                >
                  Import Pasted Orders
                </button>
              </div>
            </details>
          </div>
        </div>
      </div>

      {/* Full Backup */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-slate-800">Complete Agent Portal Backup & Disaster Recovery</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Export all 15 LocalStorage keys (FPO, Suppliers, Inventory, Invoices, Ledgers) as a single recovery archive.
          </p>
        </div>

        <button
          onClick={handleFullBackup}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center space-x-1.5"
        >
          <Database size={15} />
          <span>Export Full System Backup</span>
        </button>
      </div>
    </div>
  );
};

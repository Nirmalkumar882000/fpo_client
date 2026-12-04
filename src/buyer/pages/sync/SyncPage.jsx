import React, { useState } from 'react';
import { useBuyer } from '../../context/BuyerContext';
import { useCart } from '../../context/CartContext';
import { 
  ArrowLeftRight, Download, Upload, RefreshCw, CheckCircle2, 
  AlertCircle, FileJson, Database, Copy, Check, Clock, Package, ShoppingCart
} from 'lucide-react';

export const SyncPage = () => {
  const { products, orders, importCatalogue, exportOrders, resetToDemoData, syncWithAgentStorage } = useBuyer();
  const { showToast } = useCart();
  
  const [importStatus, setImportStatus] = useState(null);
  const [copied, setCopied] = useState(false);
  const [rawJsonInput, setRawJsonInput] = useState('');
  const [showRawModal, setShowRawModal] = useState(false);
  const [isSyncingBridge, setIsSyncingBridge] = useState(false);

  // File upload handler
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        const result = importCatalogue(parsed);
        if (result.success) {
          setImportStatus({
            type: 'success',
            message: `Successfully imported ${result.count} products from Agent Portal!`,
            timestamp: new Date().toLocaleTimeString()
          });
          showToast(`Imported ${result.count} products into Marketplace!`, 'success');
        } else {
          setImportStatus({
            type: 'error',
            message: result.message || 'Failed to import catalogue.'
          });
          showToast(result.message || 'Invalid catalogue file', 'error');
        }
      } catch (err) {
        setImportStatus({
          type: 'error',
          message: 'Error reading JSON file: ' + err.message
        });
        showToast('Invalid JSON file format', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = null; // reset input
  };

  // Export orders download
  const handleExportOrders = () => {
    try {
      const dataStr = exportOrders();
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `velaan_bay_orders_export_${Date.now()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('Orders exported successfully! Import this file into Agent Portal.', 'success');
    } catch (err) {
      showToast('Failed to export orders: ' + err.message, 'error');
    }
  };

  // Direct Browser Bridge (Reads vb_agent_v1_products if on same origin, or attempts cross-sync)
  const handleDirectBridgeSync = () => {
    setIsSyncingBridge(true);
    setTimeout(() => {
      const result = syncWithAgentStorage();
      setIsSyncingBridge(false);
      if (result.success) {
        setImportStatus({
          type: 'success',
          message: `Direct Bridge Synced: ${result.count} products retrieved directly from Agent Portal storage!`,
          timestamp: new Date().toLocaleTimeString()
        });
        showToast(`Direct Sync Successful: ${result.count} products updated!`, 'success');
      } else {
        setImportStatus({
          type: 'info',
          message: 'Direct bridge note: Different browser ports (5173 & 5174) use separate LocalStorage origins. Please use the JSON File Upload/Download below for full cross-portal data exchange.'
        });
        showToast('Use JSON Export/Import between ports 5173 & 5174', 'warning');
      }
    }, 600);
  };

  // Raw text import
  const handleRawJsonSubmit = () => {
    if (!rawJsonInput.trim()) return;
    try {
      const parsed = JSON.parse(rawJsonInput);
      const result = importCatalogue(parsed);
      if (result.success) {
        setImportStatus({
          type: 'success',
          message: `Imported ${result.count} products from raw JSON!`,
          timestamp: new Date().toLocaleTimeString()
        });
        showToast(`Successfully imported ${result.count} products!`, 'success');
        setShowRawModal(false);
        setRawJsonInput('');
      } else {
        showToast(result.message || 'Import failed', 'error');
      }
    } catch (err) {
      showToast('Invalid JSON: ' + err.message, 'error');
    }
  };

  const copyOrdersJson = () => {
    try {
      const json = exportOrders();
      navigator.clipboard.writeText(json);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      showToast('Orders JSON copied to clipboard!', 'success');
    } catch {
      showToast('Failed to copy', 'error');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div className="bg-gradient-to-r from-emerald-800 to-green-700 text-white rounded-2xl p-8 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="p-2 bg-emerald-700/60 rounded-lg text-emerald-200">
                <ArrowLeftRight className="w-6 h-6" />
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Portal Data Exchange & Sync</h1>
            </div>
            <p className="text-emerald-100 text-sm max-w-2xl">
              Since the Agent Portal (<code className="bg-emerald-900/60 px-1.5 py-0.5 rounded text-white font-mono">localhost:5173</code>) 
              and Buyer Portal (<code className="bg-emerald-900/60 px-1.5 py-0.5 rounded text-white font-mono">localhost:5174</code>) 
              run without a backend database, this hub handles peer-to-peer data synchronization through standardized JSON files.
            </p>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleDirectBridgeSync}
              disabled={isSyncingBridge}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-xl text-sm transition shadow-sm"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncingBridge ? 'animate-spin' : ''}`} />
              Test Direct Bridge
            </button>
            <button
              onClick={() => {
                if (window.confirm('Reset buyer portal data back to original demo values?')) {
                  resetToDemoData();
                  showToast('Reset to demo defaults', 'warning');
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-900/60 hover:bg-emerald-900 text-emerald-200 font-medium rounded-xl text-sm transition border border-emerald-600/30"
            >
              Reset Demo Data
            </button>
          </div>
        </div>
      </div>

      {/* Sync Status Banner */}
      {importStatus && (
        <div className={`p-4 rounded-xl flex items-start gap-3 border ${
          importStatus.type === 'success' 
            ? 'bg-emerald-50 text-emerald-900 border-emerald-200' 
            : importStatus.type === 'error'
            ? 'bg-rose-50 text-rose-900 border-rose-200'
            : 'bg-blue-50 text-blue-900 border-blue-200'
        }`}>
          {importStatus.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />}
          {importStatus.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />}
          {importStatus.type === 'info' && <AlertCircle className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />}
          <div className="text-sm">
            <p className="font-semibold">{importStatus.message}</p>
            {importStatus.timestamp && (
              <p className="text-xs opacity-75 mt-0.5 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> Updated at {importStatus.timestamp}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Main Two Columns: Import Catalogue & Export Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Step 1: Import Catalogue */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-gray-100 mb-6 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold">
                  1
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Import Published Products</h2>
                  <p className="text-xs text-gray-500">Receive live stock & pricing from Agent Portal</p>
                </div>
              </div>
              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-full border border-emerald-200">
                Incoming
              </span>
            </div>

            <p className="text-sm text-gray-600 mb-6 leading-relaxed">
              When the FPO Administrator modifies pricing, validates QC batches, or publishes new produce in the 
              <strong> Agent Portal</strong> (F06 & F20), export the catalogue there and upload the JSON file here to refresh the Buyer Marketplace.
            </p>

            {/* Upload Area */}
            <label className="border-2 border-dashed border-gray-300 hover:border-emerald-500 rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition bg-gray-50 hover:bg-emerald-50/40 group mb-4">
              <Upload className="w-10 h-10 text-gray-400 group-hover:text-emerald-600 transition mb-2" />
              <span className="text-sm font-semibold text-gray-900 group-hover:text-emerald-700">
                Click to upload catalogue JSON file
              </span>
              <span className="text-xs text-gray-500 mt-1">
                (e.g. <code className="font-mono text-emerald-800">velaan_bay_catalogue_export.json</code>)
              </span>
              <input
                type="file"
                accept=".json"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            <div className="text-center">
              <button
                type="button"
                onClick={() => setShowRawModal(true)}
                className="text-xs text-emerald-700 hover:text-emerald-800 font-medium underline"
              >
                Or paste raw JSON payload directly
              </button>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
            <span className="flex items-center gap-1.5">
              <Package className="w-4 h-4 text-emerald-600" />
              Active in Marketplace: <strong>{products.length} Products</strong>
            </span>
            <span className="text-gray-400">Flow: Agent → Buyer</span>
          </div>
        </div>

        {/* Step 2: Export Orders */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-gray-100 mb-6 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-700 font-bold">
                  2
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Export Buyer Orders</h2>
                  <p className="text-xs text-gray-500">Send orders to Agent Portal fulfillment queue</p>
                </div>
              </div>
              <span className="px-2.5 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-full border border-blue-200">
                Outgoing
              </span>
            </div>

            <p className="text-sm text-gray-600 mb-6 leading-relaxed">
              When buyers place orders on this portal (Scenario A direct or Scenario B UPI), export the batch JSON 
              and import it into <strong>Agent Portal &gt; Data Management</strong> to trigger order confirmation, stock locking, and Delivery Challans.
            </p>

            <div className="space-y-3 mb-4">
              <button
                onClick={handleExportOrders}
                className="w-full py-3.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 shadow-sm transition"
              >
                <Download className="w-5 h-5" />
                Download Orders Export JSON ({orders.length} Orders)
              </button>

              <button
                onClick={copyOrdersJson}
                className="w-full py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-xl text-xs flex items-center justify-center gap-2 transition"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied to Clipboard!' : 'Copy Raw Orders JSON to Clipboard'}
              </button>
            </div>

            <div className="bg-blue-50/70 rounded-xl p-3 border border-blue-100 text-xs text-blue-900 space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-blue-600" /> Complete Process Loop
              </p>
              <p className="text-blue-700">
                Importing this file into the Agent Portal will immediately update the Operations Dashboard, 
                verify buyer payments, lock corresponding stock, and enable 1-click Delivery Challan generation.
              </p>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
            <span className="flex items-center gap-1.5">
              <ShoppingCart className="w-4 h-4 text-blue-600" />
              Total Recorded Orders: <strong>{orders.length}</strong>
            </span>
            <span className="text-gray-400">Flow: Buyer → Agent</span>
          </div>
        </div>
      </div>

      {/* Process Flow Guide Card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <h3 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Database className="w-5 h-5 text-emerald-700" />
          Step-by-Step Offline Demo Walkthrough
        </h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-200 space-y-1.5">
            <div className="font-bold text-gray-900 flex items-center justify-between">
              <span>Step 1: Admin Setup</span>
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 text-center font-bold text-[10px] leading-5">1</span>
            </div>
            <p className="text-gray-600">
              In Agent Portal (5173), navigate to <strong>Data Management</strong> and click <em>Export Catalogue for Buyer Portal</em>.
            </p>
          </div>

          <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-200 space-y-1.5">
            <div className="font-bold text-gray-900 flex items-center justify-between">
              <span>Step 2: Marketplace Sync</span>
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 text-center font-bold text-[10px] leading-5">2</span>
            </div>
            <p className="text-gray-600">
              Here in Buyer Portal (5174), upload that JSON file. The marketplace updates with new prices and live stock.
            </p>
          </div>

          <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-200 space-y-1.5">
            <div className="font-bold text-gray-900 flex items-center justify-between">
              <span>Step 3: Buyer Purchases</span>
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 text-center font-bold text-[10px] leading-5">3</span>
            </div>
            <p className="text-gray-600">
              Browse products, add Palmyra Jaggery or Nungu to cart, choose delivery mode (Pickup ₹0 or FPO Delivery), and complete payment.
            </p>
          </div>

          <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-200 space-y-1.5">
            <div className="font-bold text-gray-900 flex items-center justify-between">
              <span>Step 4: Fulfillment Loop</span>
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 text-center font-bold text-[10px] leading-5">4</span>
            </div>
            <p className="text-gray-600">
              Export buyer orders here and import them into Agent Portal to verify payments and generate Delivery Challans (Flow F12).
            </p>
          </div>
        </div>
      </div>

      {/* Raw JSON Modal */}
      {showRawModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 sm:p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[92vh] overflow-y-auto p-4 sm:p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                <FileJson className="w-5 h-5 text-emerald-700" />
                Paste Raw Catalogue JSON
              </h3>
              <button
                onClick={() => setShowRawModal(false)}
                className="text-gray-400 hover:text-gray-600 text-sm font-semibold"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-gray-500">
              Paste the JSON text exported from Agent Portal if you prefer not to save a local file.
            </p>
            <textarea
              rows={8}
              value={rawJsonInput}
              onChange={(e) => setRawJsonInput(e.target.value)}
              placeholder='[ { "id": "PROD-...", "name": "...", "salesPrice": 380, ... } ]'
              className="w-full text-xs font-mono p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
            />
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowRawModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-xl text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRawJsonSubmit}
                className="px-4 py-2 bg-emerald-700 text-white rounded-xl text-xs font-semibold hover:bg-emerald-800 transition"
              >
                Parse & Import
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SyncPage;

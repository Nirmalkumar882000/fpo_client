import React, { useState } from 'react';
import {
  Warehouse,
  Package,
  Lock,
  CheckCircle,
  AlertTriangle,
  MapPin,
  TrendingUp,
  Sliders,
  RefreshCw,
  Eye,
  ShieldCheck
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';

export const InventoryManagement = () => {
  const { inventory, fpo, showToast } = useApp();
  const [activeTab, setActiveTab] = useState('Scenario A'); // Scenario A vs Scenario B

  const supplierStock = inventory.filter(i => i.scenario === 'Scenario A');
  const fpoWarehouseStock = inventory.filter(i => i.scenario === 'Scenario B');

  const currentTabItems = activeTab === 'Scenario A' ? supplierStock : fpoWarehouseStock;

  const totalAvailable = currentTabItems.reduce((acc, curr) => acc + (Number(curr.availableQuantity) || 0), 0);
  const totalLocked = currentTabItems.reduce((acc, curr) => acc + (Number(curr.lockedQuantity) || 0), 0);
  const totalSold = currentTabItems.reduce((acc, curr) => acc + (Number(curr.soldQuantity) || 0), 0);

  const columnsScenarioA = [
    {
      header: 'Produce & Batch',
      accessor: 'productName',
      render: (row) => (
        <div>
          <span className="font-bold text-slate-900">{row.productName}</span>
          <p className="text-[11px] text-slate-400 font-mono mt-0.5">{row.id}</p>
        </div>
      )
    },
    {
      header: 'Supplier & Farm Site (F05)',
      accessor: 'supplierName',
      render: (row) => (
        <div>
          <span className="font-semibold text-slate-800">{row.supplierName}</span>
          <p className="text-[11px] text-slate-500 flex items-center space-x-1 mt-0.5">
            <MapPin size={11} className="text-slate-400" />
            <span>{row.location}</span>
          </p>
        </div>
      )
    },
    {
      header: 'Agreed Supplier Price',
      accessor: 'agreedSupplierPrice',
      render: (row) => (
        <span className="font-bold text-emerald-900 text-xs">
          ₹{row.agreedSupplierPrice}/{row.unit}
        </span>
      )
    },
    {
      header: 'Stock Breakdown (F05)',
      accessor: 'availableQuantity',
      render: (row) => (
        <div className="text-xs space-y-0.5">
          <div className="flex items-center space-x-2">
            <span className="text-slate-500">Available:</span>
            <span className="font-bold text-emerald-700 text-sm">{row.availableQuantity} {row.unit}</span>
          </div>
          <div className="flex items-center space-x-2 text-[11px] text-slate-400">
            <span>Locked: {row.lockedQuantity}</span>
            <span>•</span>
            <span>Sold: {row.soldQuantity}</span>
          </div>
        </div>
      )
    },
    {
      header: 'Ownership',
      accessor: 'ownership',
      render: () => (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-200">
          Supplier Owned
        </span>
      )
    },
    {
      header: 'Stock Status',
      accessor: 'stockStatus',
      render: (row) => (
        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
          row.availableQuantity === 0
            ? 'bg-rose-50 text-rose-700 border border-rose-200'
            : row.availableQuantity < 50
            ? 'bg-amber-50 text-amber-700 border border-amber-200'
            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
        }`}>
          {row.availableQuantity === 0 ? 'Zero Quantity (Hidden from Buyer)' : row.stockStatus}
        </span>
      )
    }
  ];

  const columnsScenarioB = [
    {
      header: 'Produce & Batch',
      accessor: 'productName',
      render: (row) => (
        <div>
          <span className="font-bold text-slate-900">{row.productName}</span>
          <p className="text-[11px] text-slate-400 font-mono mt-0.5">{row.id}</p>
        </div>
      )
    },
    {
      header: 'FPO Warehouse (F19)',
      accessor: 'fpoWarehouse',
      render: (row) => (
        <div>
          <span className="font-semibold text-slate-800">Velaan Bay Central Hub</span>
          <p className="text-[11px] text-slate-500 max-w-xs truncate">{row.fpoWarehouse}</p>
          <p className="text-[10px] text-slate-400">Procured from: {row.supplierName}</p>
        </div>
      )
    },
    {
      header: 'FPO Purchase Price',
      accessor: 'purchasePrice',
      render: (row) => (
        <span className="font-bold text-sky-950 text-xs">
          ₹{row.purchasePrice}/{row.unit}
        </span>
      )
    },
    {
      header: 'Stock Breakdown (F19)',
      accessor: 'availableQuantity',
      render: (row) => (
        <div className="text-xs space-y-0.5">
          <div className="flex items-center space-x-2">
            <span className="text-slate-500">Available:</span>
            <span className="font-bold text-sky-700 text-sm">{row.availableQuantity} {row.unit}</span>
          </div>
          <div className="flex items-center space-x-2 text-[11px] text-slate-400">
            <span>Locked: {row.lockedQuantity}</span>
            <span>•</span>
            <span>Sold: {row.soldQuantity}</span>
          </div>
        </div>
      )
    },
    {
      header: 'Ownership',
      accessor: 'ownership',
      render: () => (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-900 border border-sky-200">
          FPO Owned
        </span>
      )
    },
    {
      header: 'Stock Status (D24 / C12)',
      accessor: 'stockStatus',
      render: (row) => (
        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
          row.availableQuantity === 0
            ? 'bg-rose-50 text-rose-700 border border-rose-200'
            : row.availableQuantity < 50
            ? 'bg-amber-50 text-amber-700 border border-amber-200'
            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
        }`}>
          {row.availableQuantity === 0 ? 'Out of Stock (Shown with disabled ordering)' : row.stockStatus}
        </span>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Segregated Inventory Management</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Flows F05 & F19
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Strict physical and financial segregation between Supplier-Site Stock (Scenario A) and FPO Central Warehouse Stock (Scenario B).
          </p>
        </div>

        {/* Tab Toggle */}
        <div className="flex items-center p-1 bg-slate-200/80 rounded-xl">
          <button
            onClick={() => setActiveTab('Scenario A')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 ${
              activeTab === 'Scenario A'
                ? 'bg-white text-emerald-800 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MapPin size={14} />
            <span>Scenario A: Supplier Site Inventory ({supplierStock.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('Scenario B')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 ${
              activeTab === 'Scenario B'
                ? 'bg-white text-sky-800 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Warehouse size={14} />
            <span>Scenario B: FPO Warehouse Stock ({fpoWarehouseStock.length})</span>
          </button>
        </div>
      </div>

      {/* Summary Banner */}
      <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
        activeTab === 'Scenario A'
          ? 'bg-emerald-50/70 border-emerald-200'
          : 'bg-sky-50/70 border-sky-200'
      }`}>
        <div className="space-y-0.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {activeTab === 'Scenario A' ? 'Commission Model Storage Rules' : 'Direct Procurement Storage Rules'}
          </span>
          <p className="text-xs font-semibold text-slate-800">
            {activeTab === 'Scenario A'
              ? 'Ownership remains with the supplier. Goods sit at farm location until buyer delivery or pickup. Zero stock items are automatically hidden from Buyer Portal.'
              : 'Ownership belongs to FPO. Produce was inspected upon mobile pickup/receiving. Zero stock items remain visible in Buyer Portal as Out of Stock with ordering blocked.'}
          </p>
        </div>

        <div className="flex items-center space-x-4 text-xs font-semibold">
          <div className="text-right">
            <span className="text-slate-400 block text-[10px]">Total Available</span>
            <span className="font-bold text-slate-900 text-sm">{totalAvailable} Units</span>
          </div>
          <div className="text-right">
            <span className="text-slate-400 block text-[10px]">Currently Locked</span>
            <span className="font-bold text-amber-700 text-sm">{totalLocked} Units</span>
          </div>
          <div className="text-right">
            <span className="text-slate-400 block text-[10px]">Total Sold</span>
            <span className="font-bold text-emerald-800 text-sm">{totalSold} Units</span>
          </div>
        </div>
      </div>

      {/* Inventory Table */}
      <DataTable
        columns={activeTab === 'Scenario A' ? columnsScenarioA : columnsScenarioB}
        data={currentTabItems}
        searchPlaceholder={`Search ${activeTab} inventory...`}
        filterKey="stockStatus"
        filterOptions={['In Stock', 'Out of Stock']}
      />
    </div>
  );
};

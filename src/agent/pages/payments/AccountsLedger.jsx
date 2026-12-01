import React, { useState } from 'react';
import {
  CreditCard,
  IndianRupee,
  Percent,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  Download,
  Send,
  Building2,
  AlertCircle,
  MessageSquare
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { storageService, STORAGE_KEYS } from '../../services/storageService';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { CommsDispatchModal } from '../../components/common/CommsDispatchModal';
import { buildPaymentAdviceMessage } from '../../../shared/utils/communicationService';

export const AccountsLedger = () => {
  const { ledgers, suppliers, fpo, showToast, reloadAll } = useApp();
  const [activeLedgerTab, setActiveLedgerTab] = useState('supplier'); // 'supplier' vs 'commission'

  const [isDisburseModalOpen, setIsDisburseModalOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [paymentRef, setPaymentRef] = useState('');
  const [paymentMode, setPaymentMode] = useState('Direct Bank Transfer (NEFT/RTGS)');

  const [commsConfig, setCommsConfig] = useState({
    isOpen: false,
    title: '',
    subtitle: '',
    recipientName: '',
    recipientPhone: '',
    defaultMessage: '',
    entityId: ''
  });

  const supplierEntries = ledgers?.supplierLedger || [];
  const commissionEntries = ledgers?.fpoCommissionLedger || [];

  const totalSupplierPayables = supplierEntries.reduce((acc, curr) => acc + (Number(curr.balance) || 0), 0);
  const totalCommissionRealized = commissionEntries.reduce((acc, curr) => acc + (Number(curr.commissionEarned) || 0), 0);

  const openPaymentAdviceComms = (entry) => {
    const sup = suppliers.find(s => s.id === entry.supplierId || s.name === entry.supplierName);
    setCommsConfig({
      isOpen: true,
      title: 'F14 / F24: Send Supplier Payment Advice (SMS / WhatsApp Web)',
      subtitle: `${entry.supplierName} • Ref: ${entry.paymentRef || entry.id}`,
      recipientName: entry.supplierName,
      recipientPhone: sup?.mobile || '+91 94431 82740',
      defaultMessage: buildPaymentAdviceMessage({
        entry,
        supplier: sup,
        fpoName: fpo?.shortTitle || fpo?.name
      }),
      entityId: entry.id
    });
  };

  const handleOpenDisburse = (entry) => {
    setSelectedEntry(entry);
    setPaymentRef(`UTR-CAN-2026-${Math.floor(100000 + Math.random() * 900000)}`);
    setIsDisburseModalOpen(true);
  };

  const handleDisbursePayment = (e) => {
    e.preventDefault();
    if (!selectedEntry) return;

    const currentLedgers = storageService.getData(STORAGE_KEYS.LEDGERS) || ledgers;
    const updatedSupplierLedger = (currentLedgers.supplierLedger || []).map(item =>
      item.id === selectedEntry.id
        ? {
            ...item,
            balance: 0,
            debitAmount: item.creditAmount,
            status: 'Paid & Settled',
            paymentRef,
            paymentMode,
            paidAt: new Date().toISOString()
          }
        : item
    );

    storageService.setData(STORAGE_KEYS.LEDGERS, {
      ...currentLedgers,
      supplierLedger: updatedSupplierLedger
    });
    reloadAll();

    showToast(`Payment of ₹${selectedEntry.creditAmount.toLocaleString()} disbursed to ${selectedEntry.supplierName}. Reference: ${paymentRef}`);
    setIsDisburseModalOpen(false);
    openPaymentAdviceComms({ ...selectedEntry, paymentRef });
  };

  const supplierColumns = [
    {
      header: 'Entry ID & Date',
      accessor: 'id',
      render: (row) => (
        <div>
          <span className="font-mono font-bold text-slate-800">{row.id}</span>
          <p className="text-[11px] text-slate-400 mt-0.5">{row.date}</p>
        </div>
      )
    },
    {
      header: 'Supplier & Farm',
      accessor: 'supplierName',
      render: (row) => (
        <div>
          <span className="font-bold text-slate-900">{row.supplierName}</span>
          <span className={`inline-block ml-2 px-1.5 py-0.2 rounded text-[10px] font-bold ${
            row.scenario === 'Scenario A' ? 'bg-emerald-50 text-emerald-800' : 'bg-sky-50 text-sky-800'
          }`}>
            {row.scenario}
          </span>
        </div>
      )
    },
    {
      header: 'Transaction Description',
      accessor: 'description',
      render: (row) => (
        <span className="text-xs text-slate-600 max-w-sm block">{row.description}</span>
      )
    },
    {
      header: 'Credit (Payable)',
      accessor: 'creditAmount',
      render: (row) => (
        <span className="text-xs font-bold text-slate-900">
          ₹{row.creditAmount?.toLocaleString()}
        </span>
      )
    },
    {
      header: 'Current Outstanding',
      accessor: 'balance',
      render: (row) => (
        <span className={`text-xs font-bold ${row.balance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
          ₹{row.balance?.toLocaleString()}
        </span>
      )
    },
    {
      header: 'Settlement Status',
      accessor: 'status',
      render: (row) => {
        let badge = 'bg-slate-100 text-slate-700';
        if (row.status === 'Paid & Settled') badge = 'bg-emerald-50 text-emerald-800 border border-emerald-200';
        if (row.status?.includes('Payable')) badge = 'bg-amber-50 text-amber-800 border border-amber-200';

        return (
          <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${badge}`}>
            {row.status}
          </span>
        );
      }
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end space-x-1.5">
          {row.balance > 0 ? (
            <button
              onClick={() => handleOpenDisburse(row)}
              className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-lg transition"
            >
              Pay Supplier (F14/F24)
            </button>
          ) : (
            <button
              onClick={() => openPaymentAdviceComms(row)}
              className="px-2.5 py-1 bg-[#128C7E]/10 hover:bg-[#128C7E]/20 text-[#075E54] font-semibold text-xs rounded-lg transition flex items-center space-x-1"
              title="Send Payment Advice via SMS / WhatsApp Web"
            >
              <MessageSquare size={12} />
              <span>Advice SMS/WA</span>
            </button>
          )}
        </div>
      )
    }
  ];

  const commissionColumns = [
    {
      header: 'Commission ID & Date',
      accessor: 'id',
      render: (row) => (
        <div>
          <span className="font-mono font-bold text-slate-800">{row.id}</span>
          <p className="text-[11px] text-slate-400 mt-0.5">{row.date}</p>
        </div>
      )
    },
    {
      header: 'Order Reference',
      accessor: 'orderId',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-slate-800">{row.orderId}</span>
      )
    },
    {
      header: 'Gross Sales Value',
      accessor: 'salesAmount',
      render: (row) => (
        <span className="font-semibold text-slate-800 text-xs">
          ₹{row.salesAmount?.toLocaleString()}
        </span>
      )
    },
    {
      header: 'Supplier Base Share',
      accessor: 'supplierPayable',
      render: (row) => (
        <span className="text-slate-500 text-xs">
          ₹{row.supplierPayable?.toLocaleString()}
        </span>
      )
    },
    {
      header: 'FPO Commission Earned',
      accessor: 'commissionEarned',
      render: (row) => (
        <span className="text-sm font-bold text-emerald-900">
          ₹{row.commissionEarned?.toLocaleString()}
        </span>
      )
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => (
        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
          {row.status}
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
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Accounts & Financial Ledgers</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Flows F14 & F24
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Supplier settlements, commission realization ledger, payment advices, and banking reconciliation.
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex items-center p-1 bg-slate-200/80 rounded-xl">
          <button
            onClick={() => setActiveLedgerTab('supplier')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
              activeLedgerTab === 'supplier'
                ? 'bg-white text-emerald-800 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Supplier Payables Ledger (F14 / F24)
          </button>
          <button
            onClick={() => setActiveLedgerTab('commission')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
              activeLedgerTab === 'commission'
                ? 'bg-white text-emerald-800 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            FPO Commission Income Ledger
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase text-slate-400">Total Outstanding to Suppliers</span>
            <p className="text-2xl font-bold text-slate-900 mt-1">₹{totalSupplierPayables.toLocaleString()}</p>
            <p className="text-[11px] text-amber-700 mt-0.5">Payable once buyer payment clears or credit term matures</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold text-lg">
            ₹
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase text-slate-400">Total FPO Commission Income Realized</span>
            <p className="text-2xl font-bold text-emerald-950 mt-1">₹{totalCommissionRealized.toLocaleString()}</p>
            <p className="text-[11px] text-emerald-700 mt-0.5">Retained net margin on delivered agricultural produce</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-lg">
            %
          </div>
        </div>
      </div>

      {/* Ledger Table */}
      <DataTable
        columns={activeLedgerTab === 'supplier' ? supplierColumns : commissionColumns}
        data={activeLedgerTab === 'supplier' ? supplierEntries : commissionEntries}
        searchPlaceholder="Search ledger records..."
      />

      {/* Payment Disburse Modal (F14 / F24) */}
      <Modal
        isOpen={isDisburseModalOpen}
        onClose={() => setIsDisburseModalOpen(false)}
        title="Disburse Supplier Settlement (F14 / F24)"
        subtitle={`Supplier: ${selectedEntry?.supplierName} • Scenario: ${selectedEntry?.scenario}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleDisbursePayment} className="space-y-4">
          <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">Payable Amount:</span>
              <span className="font-bold text-emerald-950 text-base">₹{selectedEntry?.creditAmount?.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Settlement Rule:</span>
              <span className="font-semibold text-slate-800">
                {selectedEntry?.scenario === 'Scenario A'
                  ? 'Agreed Supplier Price × Delivered Quantity'
                  : 'FPO Purchase Price × Accepted Quality Quantity'}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Disbursement Mode</label>
            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold"
            >
              <option value="Direct Bank Transfer (NEFT/RTGS)">Direct Bank Transfer (NEFT/RTGS)</option>
              <option value="Instant UPI Transfer">Instant UPI Transfer</option>
              <option value="Bank Cheque">Bank Cheque</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Bank Reference / UTR Number</label>
            <input
              type="text"
              required
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsDisburseModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-semibold rounded-xl hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-sm transition"
            >
              Confirm Disbursement & Send Advice
            </button>
          </div>
        </form>
      </Modal>

      <CommsDispatchModal
        isOpen={commsConfig.isOpen}
        onClose={() => setCommsConfig(prev => ({ ...prev, isOpen: false }))}
        title={commsConfig.title}
        subtitle={commsConfig.subtitle}
        recipientName={commsConfig.recipientName}
        recipientPhone={commsConfig.recipientPhone}
        recipientRole="Supplier"
        defaultMessage={commsConfig.defaultMessage}
        flowTag="F14/F24 Payment Advice"
        entityId={commsConfig.entityId}
      />
    </div>
  );
};

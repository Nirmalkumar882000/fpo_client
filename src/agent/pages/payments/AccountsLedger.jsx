import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  MessageSquare,
  TrendingUp,
  CalendarClock,
  History,
  Wallet
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDate } from '../../../shared/utils/dateFormat';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { CommsDispatchModal } from '../../components/common/CommsDispatchModal';
import { CommSendButton, useCommLookup, useCommViewer } from '../../components/common/CommDetailModal';
import { buildPaymentAdviceMessage } from '../../../shared/utils/communicationService';
import {
  resolveOrderPayables,
  withPayoutStatus,
  canPaySupplier,
  buildSupplierPaymentRegister
} from '../../../shared/utils/supplierPayables';
import { SupplierPayoutModal, SupplierPayoutHistoryModal } from '../../components/payments/SupplierPayoutModal';

const addDaysToIso = (dateStr, days = 0) => {
  const base = dateStr ? new Date(dateStr) : new Date();
  if (isNaN(base.getTime())) return new Date().toISOString().split('T')[0];
  const next = new Date(base.getTime() + Number(days || 0) * 24 * 60 * 60 * 1000);
  return next.toISOString().split('T')[0];
};

const computeCycleDueMeta = (receivedDate, cycleDays = 7, balance = 0, status = '') => {
  if (Number(balance) <= 0 || status === 'Paid & Settled') {
    return {
      dueDate: addDaysToIso(receivedDate, cycleDays),
      isDue: false,
      label: 'Paid',
      badgeClass: 'bg-emerald-50 text-emerald-800 border border-emerald-200'
    };
  }

  const dueDate = addDaysToIso(receivedDate, cycleDays);
  const todayStr = new Date().toISOString().split('T')[0];
  const isDue = todayStr >= dueDate;

  if (isDue) {
    return {
      dueDate,
      isDue: true,
      label: cycleDays === 0 ? 'Due now' : `Overdue since ${formatDate(dueDate)}`,
      badgeClass: 'bg-rose-50 text-rose-800 border border-rose-300'
    };
  }

  const diffDays = Math.ceil((new Date(dueDate) - new Date(todayStr)) / (1000 * 60 * 60 * 24));
  return {
    dueDate,
    isDue: false,
    label: `Due in ${diffDays} day${diffDays === 1 ? '' : 's'} · ${formatDate(dueDate)}`,
    badgeClass: 'bg-amber-50 text-amber-800 border border-amber-200'
  };
};

export const AccountsLedger = () => {
  const { ledgers, suppliers = [], products = [], inventory = [], orders = [], fpo } = useApp();
  const findSent = useCommLookup();
  const commViewer = useCommViewer();
  const [activeLedgerTab, setActiveLedgerTab] = useState('scenarioA'); // 'scenarioA' | 'scenarioB' | 'payments' | 'commission'

  const [payEntry, setPayEntry] = useState(null);
  const [historyEntry, setHistoryEntry] = useState(null);

  const [commsConfig, setCommsConfig] = useState({
    isOpen: false,
    title: '',
    subtitle: '',
    recipientName: '',
    recipientPhone: '',
    defaultMessage: '',
    entityId: ''
  });

  const rawSupplierEntries = ledgers?.supplierLedger || [];
  const rawCommissionEntries = ledgers?.fpoCommissionLedger || [];

  // Build Scenario A Ledger Rows (F14): one payable per supplier per order.
  // Saved entries (with payouts) win; live orders without an entry are computed on
  // screen, so a paid-but-undelivered order can already be settled with the supplier.
  const scenarioARowsMap = new Map();
  orders.forEach(order => {
    resolveOrderPayables(order, rawSupplierEntries, suppliers).forEach(row => scenarioARowsMap.set(row.id, row));
  });
  // Saved entries whose order no longer exists still show (history).
  rawSupplierEntries
    .filter(e => e.scenario === 'Scenario A' && !scenarioARowsMap.has(e.id) && !orders.some(o => o.id === e.orderId))
    .forEach(e => scenarioARowsMap.set(e.id, withPayoutStatus(e)));

  const scenarioAEntries = Array.from(scenarioARowsMap.values());

  // Build Scenario B Ledger Rows: Base Cost Price vs Selling Price + Seller Agreed Payment Cycle Due indicator
  const scenarioBRowsMap = new Map();
  rawSupplierEntries
    .filter(e => e.scenario === 'Scenario B')
    .forEach(entry => {
      const sup = suppliers.find(s => s.id === entry.supplierId || s.name === entry.supplierName);
      const matchedInv = inventory.find(i => i.scenario === 'Scenario B' && (i.supplierId === entry.supplierId || i.productId === entry.productId));
      const matchedProd = products.find(p => p.id === (entry.productId || matchedInv?.productId)) ||
        products.find(p => p.scenario === 'Scenario B' && p.supplierName === entry.supplierName);

      const baseCostPrice = Number(entry.baseCostPrice || matchedInv?.purchasePrice || matchedProd?.purchasePrice || 0);
      const sellingPrice = Number(entry.sellingPrice || matchedProd?.salesPrice || matchedProd?.price || 0);
      const cycleText = entry.agreedPaymentCycle || sup?.agreedPaymentCycle || 'Net 7 Days';
      const cycleDays = Number(entry.paymentCycleDays ?? sup?.paymentCycleDays ?? 7);
      const dueMeta = computeCycleDueMeta(entry.date, cycleDays, entry.balance, entry.status);

      scenarioBRowsMap.set(entry.id, withPayoutStatus({
        ...entry,
        productName: entry.productName || matchedProd?.name || matchedInv?.productName || 'FPO Warehouse Batch',
        unit: entry.unit || matchedProd?.unit || matchedInv?.unit || 'KG',
        baseCostPrice,
        sellingPrice,
        agreedPaymentCycle: cycleText,
        paymentCycleDays: cycleDays,
        dueMeta
      }));
    });

  // Also ensure active Scenario B inventory purchases appear so cost vs selling & due cycle are always visible
  inventory
    .filter(inv => inv.scenario === 'Scenario B')
    .forEach(inv => {
      // Each warehouse batch is its own payable. Older entries without `inventoryId`
      // are matched on product + cost + quantity.
      const alreadyLinked = Array.from(scenarioBRowsMap.values()).some(r =>
        r.inventoryId === inv.id || r.id === inv.id ||
        (!r.inventoryId && r.productId === inv.productId &&
          Number(r.baseCostPrice) === Number(inv.purchasePrice) &&
          Number(r.quantity) === Number(inv.acceptedQuantity || inv.totalStock))
      );
      if (alreadyLinked) return;

      const sup = suppliers.find(s => s.id === inv.supplierId || s.name === inv.supplierName);
      const prod = products.find(p => p.id === inv.productId) || {};
      const baseCostPrice = Number(inv.purchasePrice || prod.purchasePrice || 0);
      const sellingPrice = Number(prod.salesPrice || prod.price || Math.round(baseCostPrice * 1.2));
      const qty = Number(inv.acceptedQuantity || inv.totalStock || 0);
      const payable = baseCostPrice * qty;
      const cycleText = sup?.agreedPaymentCycle || 'Net 15 Days';
      const cycleDays = Number(sup?.paymentCycleDays ?? 15);
      const recDate = inv.lastUpdated || new Date().toISOString().split('T')[0];
      const dueMeta = computeCycleDueMeta(recDate, cycleDays, payable, 'Upcoming Due');

      scenarioBRowsMap.set(inv.id, {
        id: inv.id,
        inventoryId: inv.id,
        date: recDate,
        supplierId: inv.supplierId,
        supplierName: inv.supplierName,
        scenario: 'Scenario B',
        productId: inv.productId,
        productName: inv.productName,
        unit: inv.unit || 'KG',
        quantity: qty,
        baseCostPrice,
        sellingPrice,
        agreedPaymentCycle: cycleText,
        paymentCycleDays: cycleDays,
        dueMeta,
        description: `Warehouse Batch ${inv.id}: ${qty} ${inv.unit || 'Unit'} ${inv.productName}`,
        creditAmount: payable,
        debitAmount: 0,
        balance: payable,
        status: dueMeta.isDue ? 'Payment Cycle Due' : 'Upcoming Due',
        isVirtualInvRow: true
      });
    });

  const scenarioBEntries = Array.from(scenarioBRowsMap.values());

  // Supplier payments register: every payout (part or full) across Scenario A & B.
  const allPayableRows = [...scenarioAEntries, ...scenarioBEntries];
  const paymentRegister = buildSupplierPaymentRegister(allPayableRows);
  const totalPaidToSuppliers = paymentRegister.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);

  const totalSupplierPayables = [...scenarioAEntries, ...scenarioBEntries].reduce(
    (acc, curr) => acc + (Number(curr.balance) || 0),
    0
  );
  const totalCommissionRealized = rawCommissionEntries.reduce(
    (acc, curr) => acc + (Number(curr.commissionEarned) || 0),
    0
  ) + scenarioAEntries
    .filter(e => e.isVirtualOrderRow && e.buyerPaymentCompleted && !rawCommissionEntries.some(c => c.orderId === e.orderId))
    .reduce((acc, curr) => acc + (Number(curr.commissionObtained) || 0), 0);

  const totalTransportAll = scenarioAEntries.reduce((s, r) => s + Number(r.transportCharges || 0), 0) +
    rawCommissionEntries.filter(c => !scenarioAEntries.some(a => a.orderId === c.orderId)).reduce((s, c) => s + Number(c.transportCharges || 0), 0);
  const totalGstAll = scenarioAEntries.reduce((s, r) => s + Number(r.gstAmount || 0), 0) +
    rawCommissionEntries.filter(c => !scenarioAEntries.some(a => a.orderId === c.orderId)).reduce((s, c) => s + Number(c.gstAmount || 0), 0);

  const openPaymentAdviceComms = (entry, payment = null) => {
    const sup = suppliers.find(s => s.id === entry.supplierId || s.name === entry.supplierName);
    setCommsConfig({
      isOpen: true,
      title: 'Send Payment Advice to Supplier',
      subtitle: `${entry.supplierName} • Ref: ${entry.paymentRef || entry.id}`,
      recipientName: entry.supplierName,
      recipientPhone: sup?.mobile || '+91 94431 82740',
      defaultMessage: buildPaymentAdviceMessage({
        entry,
        supplier: sup,
        payment: payment || (entry.payments || [])[(entry.payments || []).length - 1] || null,
        fpoName: fpo?.shortTitle || fpo?.name
      }),
      entityId: entry.id
    });
  };

  const money = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`;
  const iconBtn = 'p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 transition inline-flex items-center gap-1 text-xs font-semibold';

  // Pay / history / advice buttons shared by supplier-site & warehouse rows.
  const renderPayoutActions = (row, payLabel, payClass) => {
    const check = canPaySupplier(row);
    const hasPayments = (row.payments || []).length > 0 || Number(row.debitAmount) > 0;
    return (
      <div className="flex items-center justify-end gap-1.5">
        {Number(row.balance) > 0 && (
          <button
            onClick={() => check.ok && setPayEntry(row)}
            disabled={!check.ok}
            title={check.ok ? 'Record a full or part payment to this supplier' : check.reason}
            className={`px-3 py-1.5 text-white font-semibold text-xs rounded-lg transition whitespace-nowrap disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed ${payClass}`}
          >
            {check.ok ? payLabel : check.label}
          </button>
        )}
        {Number(row.balance) <= 0 && (
          <span className="px-2.5 py-1 text-xs font-semibold text-emerald-700 inline-flex items-center gap-1 whitespace-nowrap">
            <CheckCircle2 size={13} /> Settled
          </span>
        )}
        {hasPayments && (
          <button onClick={() => setHistoryEntry(row)} className={`${iconBtn} hover:bg-slate-50`} title="Payment history">
            <History size={13} /> {(row.payments || []).length || 1}
          </button>
        )}
        {hasPayments && (
          <CommSendButton
            sent={findSent(row.id, { role: 'Supplier' })}
            onView={(rec) => commViewer.open(rec, () => openPaymentAdviceComms(row))}
          >
            <button
              onClick={() => openPaymentAdviceComms(row)}
              className={`${iconBtn} hover:bg-emerald-50 hover:text-[#075E54]`}
              title="Send payment advice to supplier (SMS / WhatsApp)"
            >
              <MessageSquare size={13} />
            </button>
          </CommSendButton>
        )}
      </div>
    );
  };

  // ---------- Supplier-site orders (Scenario A) ----------
  const scenarioAColumns = [
    {
      header: 'Order',
      accessor: 'id',
      render: (row) => (
        <div className="whitespace-nowrap space-y-1">
          <p className="font-mono font-bold text-sm text-slate-900">{row.orderId || row.id}</p>
          <p className="text-[11px] text-slate-400">{formatDate(row.date)}</p>
          <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${row.buyerPaymentCompleted ? 'text-emerald-700' : 'text-amber-700'}`}>
            {row.buyerPaymentCompleted ? <CheckCircle2 size={11} /> : <Clock size={11} />}
            {row.buyerPaymentCompleted ? 'Buyer paid' : 'Buyer payment pending'}
          </span>
        </div>
      )
    },
    {
      header: 'Supplier & Items',
      accessor: 'supplierName',
      render: (row) => (
        <div className="max-w-[260px]">
          <p className="font-semibold text-sm text-slate-900">{row.supplierName}</p>
          <p className="text-[11px] text-slate-500 line-clamp-2" title={row.description}>{row.description}</p>
        </div>
      )
    },
    {
      header: 'Order Total',
      accessor: 'orderTotal',
      render: (row) => (
        <div className="whitespace-nowrap">
          <p className="font-bold text-sm text-slate-900">{money(row.orderTotal)}</p>
          <p className="text-[11px] text-slate-500">
            Delivery {money(row.transportCharges)} · GST {money(row.gstAmount)}
          </p>
        </div>
      )
    },
    {
      header: 'FPO Earns',
      accessor: 'commissionObtained',
      render: (row) => {
        const pct = row.orderTotal > 0 ? Math.round((row.commissionObtained / row.orderTotal) * 100) : 0;
        return (
          <div className="whitespace-nowrap">
            <p className="font-bold text-sm text-emerald-700">+{money(row.commissionObtained)}</p>
            <p className="text-[11px] text-slate-500">{pct}% commission</p>
          </div>
        );
      }
    },
    {
      header: 'Supplier Gets',
      accessor: 'balance',
      render: (row) => {
        const paid = Number(row.debitAmount) || 0;
        const bal = Number(row.balance) || 0;
        return (
          <div className="whitespace-nowrap">
            <p className="font-bold text-sm text-slate-900">{money(row.creditAmount)}</p>
            <p className={`text-[11px] font-semibold ${bal > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
              {bal <= 0 ? 'Fully paid' : paid > 0 ? `Paid ${money(paid)} · ${money(bal)} due` : `${money(bal)} due`}
            </p>
            {row.dispatchStatus && (
              <p className={`text-[11px] ${row.supplierDelivered ? 'text-emerald-700' : 'text-sky-700'}`}>{row.dispatchStatus}</p>
            )}
          </div>
        );
      }
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (row) => renderPayoutActions(row, `Pay ${money(row.balance)}`, 'bg-emerald-700 hover:bg-emerald-800')
    }
  ];

  // ---------- Warehouse purchases (Scenario B) ----------
  const scenarioBColumns = [
    {
      header: 'Produce & Supplier',
      accessor: 'supplierName',
      render: (row) => (
        <div className="max-w-[240px]">
          <p className="font-semibold text-sm text-slate-900 truncate" title={row.productName}>{row.productName}</p>
          <p className="text-xs text-slate-600 truncate">{row.supplierName}</p>
          <p className="text-[11px] text-slate-400">
            <span className="font-mono">{row.id}</span> · {formatDate(row.date)}
          </p>
        </div>
      )
    },
    {
      header: 'Cost → Selling',
      accessor: 'baseCostPrice',
      render: (row) => {
        const m = Number(row.sellingPrice || 0) - Number(row.baseCostPrice || 0);
        return (
          <div className="whitespace-nowrap">
            <p className="text-sm text-slate-900">
              <span className="text-slate-500">₹{row.baseCostPrice}</span>
              <span className="mx-1 text-slate-400">→</span>
              <span className="font-bold">₹{row.sellingPrice}</span>
              <span className="text-xs text-slate-500">/{row.unit}</span>
            </p>
            <p className={`text-[11px] font-semibold ${m >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
              {m >= 0 ? '+' : '−'}₹{Math.abs(m)}/{row.unit} margin
            </p>
          </div>
        );
      }
    },
    {
      header: 'Profit',
      accessor: 'sellingPrice',
      render: (row) => {
        const unitP = Number(row.sellingPrice || 0) - Number(row.baseCostPrice || 0);
        const qty = Number(row.quantity) || 1;
        const total = unitP * qty;
        return (
          <div className="whitespace-nowrap">
            <p className={`font-bold text-sm ${total >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
              {total >= 0 ? '+' : '−'}{money(Math.abs(total))}
            </p>
            <p className="text-[11px] text-slate-500">on {qty} {row.unit}</p>
          </div>
        );
      }
    },
    {
      header: 'Payable',
      accessor: 'creditAmount',
      render: (row) => {
        const paid = Number(row.debitAmount) || 0;
        const bal = Number(row.balance) || 0;
        return (
          <div className="whitespace-nowrap">
            <p className="font-bold text-sm text-slate-900">{money(row.creditAmount)}</p>
            <p className={`text-[11px] font-semibold ${bal > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
              {bal <= 0 ? 'Fully paid' : paid > 0 ? `Paid ${money(paid)} · ${money(bal)} due` : `${money(bal)} due`}
            </p>
          </div>
        );
      }
    },
    {
      header: 'Payment Due',
      accessor: 'agreedPaymentCycle',
      render: (row) => (
        <div className="space-y-1">
          <p className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1 whitespace-nowrap">
            <CalendarClock size={12} className="text-slate-400" /> {row.agreedPaymentCycle}
          </p>
          <span className={`block w-fit px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${row.dueMeta?.badgeClass}`}>
            {row.dueMeta?.label}
          </span>
        </div>
      )
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (row) => renderPayoutActions(
        row,
        row.dueMeta?.isDue ? 'Pay Now' : 'Pay Early',
        row.dueMeta?.isDue ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-700 hover:bg-emerald-800'
      )
    }
  ];

  // ---------- Payments made to suppliers ----------
  const paymentColumns = [
    {
      header: 'Date',
      accessor: 'paidOn',
      render: (row) => (
        <div className="whitespace-nowrap">
          <p className="font-semibold text-sm text-slate-900">{row.paidOn ? formatDate(row.paidOn) : '—'}</p>
          <p className="text-[11px] text-slate-400 font-mono">{row.id}</p>
        </div>
      )
    },
    {
      header: 'Supplier',
      accessor: 'supplierName',
      render: (row) => (
        <div>
          <p className="font-semibold text-sm text-slate-900">{row.supplierName}</p>
          <p className="text-[11px] text-slate-500">{row.scenario === 'Scenario A' ? 'Supplier site' : 'FPO warehouse'}</p>
        </div>
      )
    },
    {
      header: 'For',
      accessor: 'against',
      render: (row) => (
        <div className="max-w-[220px]">
          <p className="font-mono text-xs font-semibold text-emerald-800">{row.against}</p>
          <p className="text-[11px] text-slate-500 truncate" title={row.description}>{row.description}</p>
        </div>
      )
    },
    {
      header: 'Amount Paid',
      accessor: 'amount',
      render: (row) => (
        <div className="whitespace-nowrap">
          <p className="font-bold text-sm text-slate-900">{money(row.amount)}</p>
          <p className="text-[11px] text-slate-500">
            {row.mode}{row.reference ? <> · <span className="font-mono">{row.reference}</span></> : ''}
          </p>
        </div>
      )
    },
    {
      header: 'Balance After',
      accessor: 'balanceAfter',
      render: (row) => (
        <div className="whitespace-nowrap">
          <p className={`text-sm font-semibold ${row.balanceAfter > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
            {row.balanceAfter > 0 ? `${money(row.balanceAfter)} due` : 'Settled'}
          </p>
          <p className="text-[11px] text-slate-500">of {money(row.payableTotal)}</p>
        </div>
      )
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (row) => {
        const entry = allPayableRows.find(e => e.id === row.ledgerId);
        return entry ? (
          <CommSendButton
            sent={findSent(entry.id, { role: 'Supplier' })}
            onView={(rec) => commViewer.open(rec, () => openPaymentAdviceComms(entry, row))}
            label="Advice"
          >
            <button
              onClick={() => openPaymentAdviceComms(entry, row)}
              className={`${iconBtn} px-2.5 hover:bg-emerald-50 hover:text-[#075E54]`}
              title="Send payment advice to supplier (SMS / WhatsApp)"
            >
              <MessageSquare size={13} /> Advice
            </button>
          </CommSendButton>
        ) : null;
      }
    }
  ];

  // ---------- FPO commission income ----------
  const commissionColumns = [
    {
      header: 'Order',
      accessor: 'orderId',
      render: (row) => (
        <div className="whitespace-nowrap">
          <p className="font-mono font-bold text-sm text-slate-900">{row.orderId}</p>
          <p className="text-[11px] text-slate-400">{formatDate(row.date)} · <span className="font-mono">{row.id}</span></p>
        </div>
      )
    },
    {
      header: 'Sale Amount',
      accessor: 'salesAmount',
      render: (row) => {
        const linkedOrd = orders.find(o => o.id === row.orderId);
        const transport = Number(row.transportCharges ?? linkedOrd?.deliveryCharges ?? linkedOrd?.deliveryFee ?? 0);
        const gst = Number(row.gstAmount ?? linkedOrd?.gstAmount ?? 0);
        return (
          <div className="whitespace-nowrap">
            <p className="font-bold text-sm text-slate-900">{money(row.salesAmount)}</p>
            <p className="text-[11px] text-slate-500">Delivery {money(transport)} · GST {money(gst)}</p>
          </div>
        );
      }
    },
    {
      header: 'Supplier Share',
      accessor: 'supplierPayable',
      render: (row) => <span className="text-sm text-slate-700 whitespace-nowrap">{money(row.supplierPayable)}</span>
    },
    {
      header: 'FPO Commission',
      accessor: 'commissionEarned',
      render: (row) => <span className="text-sm font-bold text-emerald-700 whitespace-nowrap">+{money(row.commissionEarned)}</span>
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => (
        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap">
          {row.status}
        </span>
      )
    }
  ];

  const TABS = [
    { key: 'scenarioA', label: 'Supplier-site Orders', count: scenarioAEntries.length, hint: 'Scenario A' },
    { key: 'scenarioB', label: 'Warehouse Purchases', count: scenarioBEntries.length, hint: 'Scenario B' },
    { key: 'payments', label: 'Payments Made', count: paymentRegister.length },
    { key: 'commission', label: 'FPO Commission', count: rawCommissionEntries.length }
  ];

  const tableConfig =
    activeLedgerTab === 'scenarioA'
      ? { columns: scenarioAColumns, data: scenarioAEntries, placeholder: 'Search order, buyer or supplier...' }
      : activeLedgerTab === 'scenarioB'
        ? { columns: scenarioBColumns, data: scenarioBEntries, placeholder: 'Search produce, supplier or batch...' }
        : activeLedgerTab === 'payments'
          ? { columns: paymentColumns, data: paymentRegister, placeholder: 'Search supplier, order or reference...' }
          : { columns: commissionColumns, data: rawCommissionEntries, placeholder: 'Search order...' };

  const dueNowCount = scenarioBEntries.filter(r => r.dueMeta?.isDue).length;
  const KPIS = [
    {
      label: 'Owed to suppliers',
      value: money(totalSupplierPayables),
      sub: `Paid so far ${money(totalPaidToSuppliers)}`,
      tone: 'text-slate-900',
      icon: <Wallet size={18} />, iconTone: 'bg-amber-50 text-amber-700'
    },
    {
      label: 'FPO commission earned',
      value: money(totalCommissionRealized),
      sub: 'From completed sales',
      tone: 'text-emerald-800',
      icon: <TrendingUp size={18} />, iconTone: 'bg-emerald-50 text-emerald-700'
    },
    {
      label: 'Delivery & GST collected',
      value: money(totalTransportAll + totalGstAll),
      sub: `Delivery ${money(totalTransportAll)} · GST ${money(totalGstAll)}`,
      tone: 'text-slate-900',
      icon: <span className="text-[11px] font-bold">GST</span>, iconTone: 'bg-sky-50 text-sky-700'
    },
    {
      label: 'Warehouse payments due',
      value: `${dueNowCount} due now`,
      sub: 'Suppliers past their payment date',
      tone: dueNowCount > 0 ? 'text-rose-700' : 'text-slate-900',
      icon: <AlertCircle size={18} />, iconTone: dueNowCount > 0 ? 'bg-rose-50 text-rose-600' : 'bg-slate-50 text-slate-500',
      onClick: () => setActiveLedgerTab('scenarioB')
    }
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Accounts & Ledgers</h1>
        <p className="text-xs text-slate-500 mt-1">
          What the FPO owes suppliers, what it has paid, and the commission it has earned.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {KPIS.map(k => {
          const Tag = k.onClick ? 'button' : 'div';
          return (
            <Tag
              key={k.label}
              type={k.onClick ? 'button' : undefined}
              onClick={k.onClick}
              className={`p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex items-start justify-between gap-3 text-left ${k.onClick ? 'hover:border-rose-200 transition' : ''}`}
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-500">{k.label}</p>
                <p className={`text-xl font-bold mt-1 ${k.tone}`}>{k.value}</p>
                <p className="text-[11px] text-slate-500 mt-0.5 truncate">{k.sub}</p>
              </div>
              <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${k.iconTone}`}>{k.icon}</span>
            </Tag>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center p-1.5 bg-white border border-slate-200/80 rounded-2xl shadow-2xs gap-1 w-fit">
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setActiveLedgerTab(t.key)}
            title={t.hint}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 ${
              activeLedgerTab === t.key ? 'bg-[#0f766e] text-white shadow-xs' : 'text-slate-600 hover:bg-[#f4f8f7] hover:text-slate-900'
            }`}
          >
            {t.label}
            <span className={`px-1.5 rounded-full text-[10px] ${activeLedgerTab === t.key ? 'bg-white/20' : 'bg-slate-100 text-slate-600'}`}>
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Ledger Table */}
      <DataTable
        columns={tableConfig.columns}
        data={tableConfig.data}
        searchPlaceholder={tableConfig.placeholder}
      />

      {/* Supplier payout (F14 / F24) */}
      <SupplierPayoutModal entry={payEntry} isOpen={Boolean(payEntry)} onClose={() => setPayEntry(null)} />
      <SupplierPayoutHistoryModal entry={historyEntry} isOpen={Boolean(historyEntry)} onClose={() => setHistoryEntry(null)} />

      {commViewer.modal}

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

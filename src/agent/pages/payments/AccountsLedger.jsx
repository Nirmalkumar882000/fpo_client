import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  MessageSquare,
  TrendingUp,
  CalendarClock
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDate } from '../../../shared/utils/dateFormat';
import { storageService, STORAGE_KEYS } from '../../services/storageService';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { CommsDispatchModal } from '../../components/common/CommsDispatchModal';
import { buildPaymentAdviceMessage } from '../../../shared/utils/communicationService';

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
      label: 'Paid & Settled ✓',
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
      label: cycleDays === 0 ? 'Payment Cycle Due (Immediate)' : `Payment Cycle Due (Since ${formatDate(dueDate)})`,
      badgeClass: 'bg-rose-50 text-rose-800 border border-rose-300'
    };
  }

  const diffDays = Math.ceil((new Date(dueDate) - new Date(todayStr)) / (1000 * 60 * 60 * 24));
  return {
    dueDate,
    isDue: false,
    label: `Not Due Yet (${diffDays}d left • ${formatDate(dueDate)})`,
    badgeClass: 'bg-amber-50 text-amber-800 border border-amber-200'
  };
};

export const AccountsLedger = () => {
  const { ledgers, suppliers = [], products = [], inventory = [], orders = [], fpo, showToast, reloadAll } = useApp();
  const [activeLedgerTab, setActiveLedgerTab] = useState('scenarioA'); // 'scenarioA' | 'scenarioB' | 'commission'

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

  const rawSupplierEntries = ledgers?.supplierLedger || [];
  const rawCommissionEntries = ledgers?.fpoCommissionLedger || [];

  // Build Scenario A Ledger Rows: Combine Scenario A supplier ledger entries + any delivered/paid Scenario A orders
  const scenarioARowsMap = new Map();
  rawSupplierEntries
    .filter(e => e.scenario === 'Scenario A')
    .forEach(entry => {
      const matchedOrder = orders.find(o => o.id === entry.orderId);
      const matchedProd = products.find(p => p.id === matchedOrder?.items?.[0]?.productId || p.name === entry.productName);
      const firstItem = matchedOrder?.items?.[0] || {};
      const qty = Number(entry.quantity || firstItem.quantity || 1);
      const sellRate = Number(entry.sellingPrice || firstItem.unitPrice || firstItem.price || matchedProd?.salesPrice || 0);
      const costRate = Number(entry.baseCostPrice || firstItem.supplierPrice || firstItem.agreedSupplierPrice || matchedProd?.agreedSupplierPrice || 0);
      const orderTotal = Number(entry.orderTotal || matchedOrder?.grandTotal || (sellRate * qty) || entry.creditAmount || 0);
      const commissionObtained = Number(
        entry.commissionObtained ?? (sellRate > costRate ? (sellRate - costRate) * qty : Math.max(0, orderTotal - Number(entry.creditAmount || 0)))
      );
      const payStatus = entry.buyerPaymentStatus || matchedOrder?.paymentStatus || 'Paid';
      const buyerPaid =
        entry.buyerPaymentCompleted !== undefined
          ? entry.buyerPaymentCompleted
          : ['Paid', 'Verified', 'COD'].includes(payStatus);

      const produceSubtotal = Number(entry.produceSubtotal || matchedOrder?.itemsSubtotal || matchedOrder?.subtotal || (sellRate * qty));
      const transportCharges = Number(entry.transportCharges ?? matchedOrder?.deliveryCharges ?? matchedOrder?.deliveryFee ?? 0);
      const gstAmount = Number(entry.gstAmount ?? matchedOrder?.gstAmount ?? 0);
      const gstRate = Number(entry.gstRate ?? matchedOrder?.gstRate ?? 0);
      const gatewayFee = Number(entry.gatewayFee ?? matchedOrder?.gatewayFee ?? 0);

      scenarioARowsMap.set(entry.orderId || entry.id, {
        ...entry,
        produceSubtotal,
        transportCharges,
        gstAmount,
        gstRate,
        gatewayFee,
        buyerPaymentStatus: payStatus,
        buyerPaymentCompleted: buyerPaid,
        orderTotal,
        commissionObtained
      });
    });

  // Also ensure any live Scenario A order with buyer payment/delivery appears in Scenario A Ledger if not already in supplierLedger
  orders
    .filter(o => (o.scenario === 'Scenario A' || o.scenario === 'A') && o.orderStatus !== 'Cancelled')
    .forEach(order => {
      if (scenarioARowsMap.has(order.id)) return;
      const item = order.items?.[0] || {};
      const prod = products.find(p => p.id === item.productId) || {};
      const qty = Number(item.quantity || 1);
      const sellRate = Number(item.unitPrice || item.price || prod.salesPrice || 0);
      const costRate = Number(item.supplierPrice || item.agreedSupplierPrice || prod.agreedSupplierPrice || Math.max(0, sellRate - 40));
      const supplierPayable = costRate * qty;
      const commissionObtained = Math.max(0, (sellRate - costRate) * qty);
      const orderTotal = Number(order.grandTotal || sellRate * qty);
      const payStatus = order.paymentStatus || 'Paid';
      const buyerPaid = ['Paid', 'Verified', 'COD'].includes(payStatus);

      const produceSubtotal = Number(item.subtotal || sellRate * qty);
      const transportCharges = Number(order.deliveryCharges ?? order.deliveryFee ?? 0);
      const gstAmount = Number(order.gstAmount ?? 0);
      const gstRate = Number(order.gstRate ?? 0);
      const gatewayFee = Number(order.gatewayFee ?? 0);

      scenarioARowsMap.set(order.id, {
        id: `SL-${order.id}`,
        date: (order.date || '').split('T')[0],
        supplierId: item.supplierId || prod.supplierId || 'SUP-001',
        supplierName: item.supplierName || item.sellerName || prod.sellerName || 'Member Farmer',
        scenario: 'Scenario A',
        orderId: order.id,
        productName: item.productName || prod.name,
        quantity: qty,
        unit: item.unit || prod.unit || 'KG',
        description: `${qty} ${item.unit || 'KG'} ${item.productName || prod.name} (${order.buyer?.name || order.buyerName})`,
        produceSubtotal,
        transportCharges,
        gstAmount,
        gstRate,
        gatewayFee,
        buyerPaymentStatus: payStatus,
        buyerPaymentCompleted: buyerPaid,
        orderTotal,
        commissionObtained,
        creditAmount: supplierPayable,
        debitAmount: 0,
        balance: order.orderStatus === 'Delivered' ? supplierPayable : 0,
        status: order.orderStatus === 'Delivered' ? 'Payable (Buyer Payment Complete)' : 'In Transit / Locked',
        isVirtualOrderRow: true
      });
    });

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

      scenarioBRowsMap.set(entry.id, {
        ...entry,
        productName: entry.productName || matchedProd?.name || matchedInv?.productName || 'FPO Warehouse Batch',
        unit: entry.unit || matchedProd?.unit || matchedInv?.unit || 'KG',
        baseCostPrice,
        sellingPrice,
        agreedPaymentCycle: cycleText,
        paymentCycleDays: cycleDays,
        dueMeta
      });
    });

  // Also ensure active Scenario B inventory purchases appear so cost vs selling & due cycle are always visible
  inventory
    .filter(inv => inv.scenario === 'Scenario B')
    .forEach(inv => {
      const alreadyLinked = Array.from(scenarioBRowsMap.values()).some(
        r => r.productId === inv.productId || (r.supplierId === inv.supplierId && r.description?.includes(inv.productName.split('(')[0].trim()))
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

  const totalSupplierPayables = [...scenarioAEntries, ...scenarioBEntries].reduce(
    (acc, curr) => acc + (Number(curr.balance) || 0),
    0
  );
  const totalCommissionRealized = rawCommissionEntries.reduce(
    (acc, curr) => acc + (Number(curr.commissionEarned) || 0),
    0
  ) + scenarioAEntries
    .filter(e => e.isVirtualOrderRow && e.buyerPaymentCompleted)
    .reduce((acc, curr) => acc + (Number(curr.commissionObtained) || 0), 0);

  const totalTransportAll = scenarioAEntries.reduce((s, r) => s + Number(r.transportCharges || 0), 0) +
    rawCommissionEntries.filter(c => !scenarioAEntries.some(a => a.orderId === c.orderId)).reduce((s, c) => s + Number(c.transportCharges || 0), 0);
  const totalGstAll = scenarioAEntries.reduce((s, r) => s + Number(r.gstAmount || 0), 0) +
    rawCommissionEntries.filter(c => !scenarioAEntries.some(a => a.orderId === c.orderId)).reduce((s, c) => s + Number(c.gstAmount || 0), 0);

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

    const currentLedgers = storageService.getData(STORAGE_KEYS.LEDGERS) || { supplierLedger: [], fpoCommissionLedger: [] };
    const existingList = currentLedgers.supplierLedger || [];
    const existsInLedger = existingList.some(item => item.id === selectedEntry.id);

    let updatedSupplierLedger;
    if (existsInLedger) {
      updatedSupplierLedger = existingList.map(item =>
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
    } else {
      // Persist previously virtual order/inventory batch directly as Paid & Settled
      updatedSupplierLedger = [
        {
          ...selectedEntry,
          balance: 0,
          debitAmount: selectedEntry.creditAmount,
          status: 'Paid & Settled',
          paymentRef,
          paymentMode,
          paidAt: new Date().toISOString()
        },
        ...existingList
      ];
    }

    storageService.setData(STORAGE_KEYS.LEDGERS, {
      ...currentLedgers,
      supplierLedger: updatedSupplierLedger
    });
    reloadAll();

    showToast(`Payment of ₹${Number(selectedEntry.creditAmount || 0).toLocaleString()} disbursed to ${selectedEntry.supplierName}. Ref: ${paymentRef}`);
    setIsDisburseModalOpen(false);
    openPaymentAdviceComms({ ...selectedEntry, paymentRef });
  };

  // SCENARIO A COLUMNS: Buyer Payment Complete, Order Total, Commission Obtained, Supplier Payable
  const scenarioAColumns = [
    {
      header: 'Ledger / Order Ref',
      accessor: 'id',
      render: (row) => (
        <div>
          <span className="font-mono font-bold text-slate-900">{row.orderId || row.id}</span>
          <p className="text-[11px] text-slate-400 mt-0.5">{row.date}</p>
        </div>
      )
    },
    {
      header: 'Supplier & Produce (Scenario A)',
      accessor: 'supplierName',
      render: (row) => (
        <div>
          <span className="font-bold text-slate-900 block">{row.supplierName}</span>
          <span className="text-[11px] text-slate-500">{row.description}</span>
        </div>
      )
    },
    {
      header: 'Payment Completed by Buyer',
      accessor: 'buyerPaymentStatus',
      render: (row) => (
        <div>
          <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${row.buyerPaymentCompleted
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}>
            {row.buyerPaymentCompleted ? <CheckCircle2 size={11} /> : <Clock size={11} />}
            <span>{row.buyerPaymentCompleted ? `Completed (${row.buyerPaymentStatus})` : `Pending (${row.buyerPaymentStatus})`}</span>
          </span>
        </div>
      )
    },
    {
      header: 'Order Total & Charges (Transport/GST)',
      accessor: 'orderTotal',
      render: (row) => (
        <div className="text-xs space-y-0.5">
          <span className="font-mono font-bold text-slate-900 block">
            ₹{Number(row.orderTotal || 0).toLocaleString('en-IN')}
          </span>
          <span className="text-[10px] text-slate-500 block">
            Produce ₹{Number(row.produceSubtotal || row.orderTotal || 0).toLocaleString('en-IN')}
          </span>
          <span className="text-[10px] text-sky-800 font-semibold block">
            Transport: ₹{Number(row.transportCharges || 0).toLocaleString('en-IN')} • GST: ₹{Number(row.gstAmount || 0).toLocaleString('en-IN')}
          </span>
          {Number(row.gatewayFee) > 0 && (
            <span className="text-[10px] text-slate-500 block">Gateway: ₹{Number(row.gatewayFee).toLocaleString('en-IN')}</span>
          )}
        </div>
      )
    },
    {
      header: 'FPO Commission Obtained',
      accessor: 'commissionObtained',
      render: (row) => {
        const commPct = row.orderTotal > 0 ? Math.round((row.commissionObtained / row.orderTotal) * 100) : 0;
        return (
          <div>
            <span className="font-mono font-extrabold text-emerald-800 text-xs block">
              +₹{Number(row.commissionObtained || 0).toLocaleString('en-IN')}
            </span>
            <span className="text-[10px] text-slate-500">{commPct}% FPO Share</span>
          </div>
        );
      }
    },
    {
      header: 'Supplier Payable & Status',
      accessor: 'balance',
      render: (row) => (
        <div>
          <span className="font-mono font-bold text-slate-900 text-xs block">
            ₹{Number(row.creditAmount || 0).toLocaleString('en-IN')}
          </span>
          <span className={`text-[10px] font-bold ${row.balance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
            {row.status}
          </span>
        </div>
      )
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
              Pay Supplier (F14)
            </button>
          ) : (
            <button
              onClick={() => openPaymentAdviceComms(row)}
              className="px-2.5 py-1 bg-[#128C7E]/10 hover:bg-[#128C7E]/20 text-[#075E54] font-semibold text-xs rounded-lg transition flex items-center space-x-1"
            >
              <MessageSquare size={12} />
              <span>Advice SMS/WA</span>
            </button>
          )}
        </div>
      )
    }
  ];

  // SCENARIO B COLUMNS: Base Cost Price vs Selling Price + Agreed Payment Cycle Due Check
  const scenarioBColumns = [
    {
      header: 'Batch / Entry & Date',
      accessor: 'id',
      render: (row) => (
        <div>
          <span className="font-mono font-bold text-slate-900">{row.id}</span>
          <p className="text-[11px] text-slate-400 mt-0.5">{row.date}</p>
        </div>
      )
    },
    {
      header: 'Supplier & Produce (Scenario B)',
      accessor: 'supplierName',
      render: (row) => (
        <div>
          <span className="font-bold text-slate-900 block">{row.supplierName}</span>
          <span className="text-[11px] text-slate-500">{row.productName}</span>
        </div>
      )
    },
    {
      header: 'Base Cost vs Selling Price',
      accessor: 'baseCostPrice',
      render: (row) => {
        const marginUnit = Math.max(0, Number(row.sellingPrice || 0) - Number(row.baseCostPrice || 0));
        return (
          <div className="text-xs space-y-0.5">
            <div className="flex items-center space-x-2">
              <span className="text-slate-500">Base Cost:</span>
              <strong className="font-mono text-slate-900">₹{row.baseCostPrice}/{row.unit}</strong>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-slate-500">Selling Price:</span>
              <strong className="font-mono text-emerald-800">₹{row.sellingPrice}/{row.unit}</strong>
            </div>
            <span className="text-[10px] font-bold text-sky-800 bg-sky-50 px-1.5 py-0.2 rounded inline-block">
              FPO Margin: +₹{marginUnit}/{row.unit}
            </span>
          </div>
        );
      }
    },
    {
      header: 'Profit / Loss',
      accessor: 'sellingPrice',
      render: (row) => {
        const profitUnit = Number(row.sellingPrice || 0) - Number(row.baseCostPrice || 0);
        const qty = Number(row.quantity) || 1;
        const totalProfit = profitUnit * qty;
        const isProfit = profitUnit >= 0;
        return (
          <div className="text-xs space-y-0.5">
            <span className={`font-mono font-bold block ${isProfit ? 'text-emerald-700' : 'text-rose-600'}`}>
              {isProfit ? '+' : '-'}₹{Math.abs(profitUnit).toLocaleString('en-IN')}/{row.unit || 'Unit'}
            </span>
            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded inline-block ${isProfit ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
              {isProfit ? 'Profit' : 'Loss'} ({isProfit ? '+' : '-'}₹{Math.abs(totalProfit).toLocaleString('en-IN')})
            </span>
            {Number(row.transportCharges || 0) > 0 && (
              <span className="text-[10px] text-slate-500 block">
                Transport: ₹{Number(row.transportCharges).toLocaleString('en-IN')}
              </span>
            )}
          </div>
        );
      }
    },
    {
      header: 'Total Payable & Balance',
      accessor: 'creditAmount',
      render: (row) => (
        <div className="text-xs">
          <span className="font-mono font-bold text-slate-900 block">
            ₹{Number(row.creditAmount || 0).toLocaleString('en-IN')}
          </span>
          <span className={`text-[11px] font-bold ${row.balance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
            Due Bal: ₹{Number(row.balance || 0).toLocaleString('en-IN')}
          </span>
        </div>
      )
    },
    {
      header: 'Agreed Payment Cycle & Due Status',
      accessor: 'agreedPaymentCycle',
      render: (row) => (
        <div className="text-xs space-y-1">
          <span className="font-bold text-slate-800 flex items-center space-x-1">
            <CalendarClock size={12} className="text-sky-700" />
            <span>{row.agreedPaymentCycle}</span>
          </span>
          <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold ${row.dueMeta?.badgeClass}`}>
            {row.dueMeta?.label}
          </span>
        </div>
      )
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end space-x-1.5">
          {row.balance > 0 ? (
            <button
              onClick={() => handleOpenDisburse(row)}
              className={`px-2.5 py-1 text-white font-semibold text-xs rounded-lg transition ${row.dueMeta?.isDue ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-700 hover:bg-emerald-800'
                }`}
            >
              {row.dueMeta?.isDue ? 'Pay Due Now (F24)' : 'Pay Early (F24)'}
            </button>
          ) : (
            <button
              onClick={() => openPaymentAdviceComms(row)}
              className="px-2.5 py-1 bg-[#128C7E]/10 hover:bg-[#128C7E]/20 text-[#075E54] font-semibold text-xs rounded-lg transition flex items-center space-x-1"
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
      header: 'Gross Sales & Charges',
      accessor: 'salesAmount',
      render: (row) => {
        const linkedOrd = orders.find(o => o.id === row.orderId);
        const transport = Number(row.transportCharges ?? linkedOrd?.deliveryCharges ?? linkedOrd?.deliveryFee ?? 0);
        const gst = Number(row.gstAmount ?? linkedOrd?.gstAmount ?? 0);
        return (
          <div className="text-xs space-y-0.5">
            <span className="font-bold text-slate-900 font-mono block">
              ₹{Number(row.salesAmount || 0).toLocaleString('en-IN')}
            </span>
            <span className="text-[10px] text-sky-800 font-semibold block">
              Transport: ₹{transport.toLocaleString('en-IN')} • GST: ₹{gst.toLocaleString('en-IN')}
            </span>
          </div>
        );
      }
    },
    {
      header: 'Supplier Base Share',
      accessor: 'supplierPayable',
      render: (row) => (
        <span className="text-slate-500 text-xs">
          ₹{Number(row.supplierPayable || 0).toLocaleString()}
        </span>
      )
    },
    {
      header: 'FPO Commission Earned',
      accessor: 'commissionEarned',
      render: (row) => (
        <span className="text-sm font-bold text-emerald-900">
          ₹{Number(row.commissionEarned || 0).toLocaleString()}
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

  const tableConfig =
    activeLedgerTab === 'scenarioA'
      ? { columns: scenarioAColumns, data: scenarioAEntries, placeholder: 'Search Scenario A order, buyer, supplier...' }
      : activeLedgerTab === 'scenarioB'
        ? { columns: scenarioBColumns, data: scenarioBEntries, placeholder: 'Search Scenario B batch, supplier, cycle...' }
        : { columns: commissionColumns, data: rawCommissionEntries, placeholder: 'Search FPO commission income records...' };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Accounts & Supplier Ledgers</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Flows F14 & F24
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Scenario A buyer payment & commission audit vs Scenario B cost-to-selling comparison and seller agreed payment cycle tracking.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase text-slate-400">Outstanding Supplier Payables</span>
            <p className="text-2xl font-bold text-slate-900 mt-1">₹{totalSupplierPayables.toLocaleString()}</p>
            <p className="text-[11px] text-amber-700 mt-0.5">Across Scenario A & B settlements</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold text-lg">
            ₹
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase text-slate-400">FPO Commission Earned</span>
            <p className="text-2xl font-bold text-emerald-950 mt-1">₹{totalCommissionRealized.toLocaleString()}</p>
            <p className="text-[11px] text-emerald-700 mt-0.5">Realized commission income on sales</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-lg">
            %
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase text-slate-400">Delivery & GST Collected</span>
            <p className="text-2xl font-bold text-sky-900 mt-1">
              ₹{(totalTransportAll + totalGstAll).toLocaleString()}
            </p>
            <p className="text-[11px] text-sky-700 mt-0.5">
              Transport: ₹{totalTransportAll.toLocaleString()} • GST: ₹{totalGstAll.toLocaleString()}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center font-bold text-xs">
            GST
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase text-slate-400">Scenario B Cycle Dues Alert</span>
            <p className="text-2xl font-bold text-rose-700 mt-1">
              {scenarioBEntries.filter(r => r.dueMeta?.isDue).length} Due Now
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Suppliers reaching agreed payment cycle date</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertCircle size={20} />
          </div>
        </div>
      </div>

      {/* Tab switch directly above Ledger List View */}
      <div className="flex flex-wrap items-center p-1.5 bg-white border border-slate-200/80 rounded-2xl shadow-2xs gap-1.5 w-fit">
        <button
          onClick={() => setActiveLedgerTab('scenarioA')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${activeLedgerTab === 'scenarioA'
            ? 'bg-[#0f766e] text-white shadow-xs'
            : 'text-slate-600 hover:bg-[#f4f8f7] hover:text-slate-900'
            }`}
        >
          Scenario A Ledger ({scenarioAEntries.length})
        </button>
        <button
          onClick={() => setActiveLedgerTab('scenarioB')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${activeLedgerTab === 'scenarioB'
            ? 'bg-[#0f766e] text-white shadow-xs'
            : 'text-slate-600 hover:bg-[#f4f8f7] hover:text-slate-900'
            }`}
        >
          Scenario B Cost & Cycle ({scenarioBEntries.length})
        </button>
        <button
          onClick={() => setActiveLedgerTab('commission')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${activeLedgerTab === 'commission'
            ? 'bg-[#0f766e] text-white shadow-xs'
            : 'text-slate-600 hover:bg-[#f4f8f7] hover:text-slate-900'
            }`}
        >
          FPO Commission Ledger ({rawCommissionEntries.length})
        </button>
      </div>

      {/* Ledger Table */}
      <DataTable
        columns={tableConfig.columns}
        data={tableConfig.data}
        searchPlaceholder={tableConfig.placeholder}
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
              <span className="font-bold text-emerald-950 text-base">₹{Number(selectedEntry?.creditAmount || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Settlement Rule:</span>
              <span className="font-semibold text-slate-800">
                {selectedEntry?.scenario === 'Scenario A'
                  ? 'Agreed Supplier Price × Delivered Quantity'
                  : `Base Cost × Accepted Qty (${selectedEntry?.agreedPaymentCycle || 'Agreed Cycle'})`}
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

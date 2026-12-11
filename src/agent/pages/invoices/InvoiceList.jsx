import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FileText,
  Printer,
  Download,
  Eye,
  IndianRupee,
  CheckCircle2,
  Calendar,
  Building2,
  User,
  Edit3,
  Truck,
  Warehouse,
  Wallet,
  History
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { SupplierPayoutModal, SupplierPayoutHistoryModal } from '../../components/payments/SupplierPayoutModal';
import { SupplierDeliveryModal } from '../../components/payments/SupplierDeliveryModal';
import {
  resolveOrderPayables,
  getSupplierDispatch,
  dispatchBadgeClass,
  canPaySupplier
} from '../../../shared/utils/supplierPayables';

const isProforma = (inv) => inv?.invoiceType === 'Proforma Invoice';

const DELIVERY_STATUSES = ['Pending Dispatch', 'Dispatched', 'Partly Delivered', 'Delivered', 'Cancelled'];

// Filter dropdown: delivery status, supplier payout, and invoice type.
const INVOICE_FILTER_GROUPS = [
  {
    label: 'Delivery Status',
    options: DELIVERY_STATUSES.map(st => ({ value: `delivery:${st}`, label: st, match: (r) => r.deliveryStatus === st }))
  },
  {
    label: 'Supplier Payout (Scenario A)',
    options: [
      { value: 'payout:due', label: 'Supplier Payment Due', match: (r) => r.supplierPayout === 'Due' },
      { value: 'payout:awaiting', label: 'Awaiting Delivery', match: (r) => r.supplierPayout === 'Awaiting Delivery' },
      { value: 'payout:settled', label: 'Supplier Settled', match: (r) => r.supplierPayout === 'Settled' },
      { value: 'payout:warehouse', label: 'FPO Warehouse (Scenario B)', match: (r) => r.supplierPayout === 'Warehouse' }
    ]
  },
  {
    label: 'Invoice Type',
    options: [
      { value: 'type:tax', label: 'Tax Invoice', match: (r) => r.invoiceType !== 'Proforma Invoice' },
      { value: 'type:proforma', label: 'Proforma Invoice', match: (r) => r.invoiceType === 'Proforma Invoice' }
    ]
  }
];

// Scenario A payout state of an order: Due (delivered, balance open), Awaiting
// Delivery (balance open, not delivered), Settled, or Warehouse (Scenario B).
const supplierPayoutOf = (order, payables) => {
  if (payables.length === 0) return 'Warehouse';
  const open = payables.filter(p => Number(p.balance) > 0);
  if (open.length === 0) return 'Settled';
  return open.some(p => getSupplierDispatch(order, p.supplierKey).status === 'Delivered to Buyer')
    ? 'Due'
    : 'Awaiting Delivery';
};

// Delivery progress of the invoice's order. Scenario A follows each supplier's leg;
// FPO warehouse (Scenario B) orders follow the order status.
const deliveryStatusOf = (order, payables) => {
  if (!order) return 'Order Not Found';
  if (order.orderStatus === 'Cancelled') return 'Cancelled';
  if (order.orderStatus === 'Delivered') return 'Delivered';
  if (payables.length > 0) {
    const legs = payables.map(p => getSupplierDispatch(order, p.supplierKey).status);
    const delivered = legs.filter(st => st === 'Delivered to Buyer').length;
    if (delivered === legs.length) return 'Delivered';
    if (delivered > 0) return 'Partly Delivered';
    if (legs.includes('Dispatched')) return 'Dispatched';
    return 'Pending Dispatch';
  }
  if (order.deliveryChallanId || ['Order Fulfilled', 'Dispatched'].includes(order.orderStatus)) return 'Dispatched';
  return 'Pending Dispatch';
};

const deliveryBadgeClass = (status) => {
  if (status === 'Delivered') return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  if (status === 'Partly Delivered') return 'bg-teal-50 text-teal-800 border-teal-200';
  if (status === 'Dispatched') return 'bg-sky-50 text-sky-800 border-sky-200';
  if (status === 'Cancelled') return 'bg-rose-50 text-rose-800 border-rose-200';
  return 'bg-amber-50 text-amber-800 border-amber-200';
};

export const InvoiceList = () => {
  const { invoices, fpo, updateInvoice, orders = [], ledgers, suppliers = [], updateSupplierDispatch, showToast } = useApp();
  // ?order=<id> (from Orders → Mark Delivered) opens the supplier popup directly.
  const [searchParams, setSearchParams] = useSearchParams();
  const [supplierOrderId, setSupplierOrderId] = useState(() => searchParams.get('order'));
  const openSupplierPage = (orderId) => setSupplierOrderId(orderId);
  const closeSupplierPopup = () => {
    setSupplierOrderId(null);
    if (searchParams.get('order')) setSearchParams({}, { replace: true });
  };
  const [payEntry, setPayEntry] = useState(null);
  const [historyEntry, setHistoryEntry] = useState(null);

  // Scenario A suppliers on the invoice's order (payable, payout and delivery leg each).
  const payablesFor = (row) => {
    const order = orders.find(o => o.id === row.orderId);
    return { order, payables: order ? resolveOrderPayables(order, ledgers?.supplierLedger || [], suppliers) : [] };
  };
  const invoiceRows = invoices.map(inv => {
    const { order, payables } = payablesFor(inv);
    return {
      ...inv,
      deliveryStatus: deliveryStatusOf(order, payables),
      supplierPayout: supplierPayoutOf(order, payables),
      supplierNames: payables.map(p => p.supplierName).join(', ')
    };
  });
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    invoiceNumber: '',
    date: '',
    buyerName: '',
    buyerAddress: '',
    paymentStatus: 'Paid',
    subtotal: 0,
    deliveryCharge: 0,
    gstRate: 5,
    gstAmount: 0,
    igstRate: 0,
    igstAmount: 0,
    grandTotal: 0,
    notes: ''
  });

  const handleOpenEdit = (inv) => {
    const subtotal = Number(inv.subtotal ?? inv.grandTotal ?? 0);
    const deliveryCharge = Number(inv.deliveryCharge ?? 0);
    const gstAmount = Number(inv.gstAmount ?? 0);
    const gstRate = inv.gstRate ?? (subtotal > 0 ? Math.round((gstAmount / subtotal) * 100) : 5);
    const igstAmount = Number(inv.igstAmount ?? 0);
    const igstRate = inv.igstRate ?? (subtotal > 0 && igstAmount > 0 ? Math.round((igstAmount / subtotal) * 100) : 0);
    const grandTotal = Number(inv.grandTotal ?? (subtotal + gstAmount + igstAmount + deliveryCharge));
    setSelectedInvoice(inv);
    setEditForm({
      invoiceNumber: inv.invoiceNumber || '',
      date: inv.date || new Date().toISOString().split('T')[0],
      buyerName: inv.buyerDetails?.name || '',
      buyerAddress: inv.buyerDetails?.address || '',
      paymentStatus: inv.paymentStatus || 'Paid',
      subtotal,
      deliveryCharge,
      gstRate,
      gstAmount,
      igstRate,
      igstAmount,
      grandTotal,
      notes: inv.notes || ''
    });
    setIsEditModalOpen(true);
  };

  const recalcTotals = (next) => {
    const sub = Number(next.subtotal) || 0;
    const del = Number(next.deliveryCharge) || 0;
    const rate = Number(next.gstRate) || 0;
    const iRate = Number(next.igstRate) || 0;
    const gst = Math.round((sub * rate) / 100);
    const igst = Math.round((sub * iRate) / 100);
    return {
      ...next,
      gstAmount: gst,
      igstAmount: igst,
      grandTotal: sub + gst + igst + del
    };
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    updateInvoice(selectedInvoice.id || selectedInvoice.invoiceNumber, {
      invoiceNumber: editForm.invoiceNumber,
      date: editForm.date,
      paymentStatus: editForm.paymentStatus,
      subtotal: Number(editForm.subtotal) || 0,
      deliveryCharge: Number(editForm.deliveryCharge) || 0,
      gstRate: Number(editForm.gstRate) || 0,
      gstAmount: Number(editForm.gstAmount) || 0,
      igstRate: Number(editForm.igstRate) || 0,
      igstAmount: Number(editForm.igstAmount) || 0,
      grandTotal: Number(editForm.grandTotal) || 0,
      notes: editForm.notes || '',
      buyerDetails: {
        ...(selectedInvoice.buyerDetails || {}),
        name: editForm.buyerName,
        address: editForm.buyerAddress
      }
    });
    setIsEditModalOpen(false);
  };

  const handlePrint = () => {
    window.print();
  };

  // One-click delivery confirmation — no popup, status changes straight away.
  const confirmSupplierDelivery = (order, p) => {
    const leg = getSupplierDispatch(order, p.supplierKey);
    updateSupplierDispatch(order.id, p.supplierKey, { status: 'Delivered to Buyer', mode: leg.mode });
    showToast?.(`${p.supplierName}: marked Delivered to Buyer. Supplier payment is now unlocked.`);
  };

  const money = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`;

  const iconBtn = 'p-2 rounded-lg border transition inline-flex items-center justify-center';

  const columns = [
    {
      header: 'Invoice',
      accessor: 'invoiceNumber',
      render: (row) => (
        <div className="min-w-[150px] space-y-1">
          <p className="font-mono text-sm font-bold text-slate-900 whitespace-nowrap">
            {row.invoiceNumber || <span className="text-slate-400 font-sans font-normal text-xs">No number</span>}
          </p>
          <div className="flex items-center gap-1.5">
            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold whitespace-nowrap ${
              isProforma(row)
                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            }`}>
              {isProforma(row) ? 'Proforma' : 'Tax Invoice'}
            </span>
            <span className="text-[11px] text-slate-400 whitespace-nowrap">{row.date}</span>
          </div>
          <p className="text-[11px] text-slate-500 whitespace-nowrap">
            Order: <span className="font-mono font-semibold text-emerald-800">{row.orderId}</span>
          </p>
        </div>
      )
    },
    {
      header: 'Buyer',
      accessor: 'buyerDetails',
      render: (row) => (
        <div className="text-xs max-w-[200px]">
          <p className="font-semibold text-slate-800 truncate" title={row.buyerDetails?.name}>
            {row.buyerDetails?.name || '—'}
          </p>
          {row.buyerDetails?.address && (
            <p className="text-slate-500 truncate" title={row.buyerDetails.address}>{row.buyerDetails.address}</p>
          )}
        </div>
      )
    },
    {
      header: 'Amount',
      accessor: 'grandTotal',
      render: (row) => (
        <div className="whitespace-nowrap">
          <p className="font-bold text-slate-900 text-sm">{money(row.grandTotal)}</p>
          {Number(row.deliveryCharge) > 0 && (
            <p className="text-[11px] text-slate-400">incl. delivery {money(row.deliveryCharge)}</p>
          )}
        </div>
      )
    },
    {
      header: 'Delivery',
      accessor: 'deliveryStatus',
      render: (row) => (
        <span className={`px-2.5 py-1 rounded-full border text-xs font-bold whitespace-nowrap ${deliveryBadgeClass(row.deliveryStatus)}`}>
          {row.deliveryStatus}
        </span>
      )
    },
    {
      header: 'Supplier Payout',
      accessor: 'supplierNames',
      render: (row) => {
        const { order, payables } = payablesFor(row);
        if (!order) return <span className="text-xs text-slate-400">Order not found</span>;
        if (payables.length === 0) {
          return (
            <span className="inline-flex items-center gap-1 text-xs text-slate-500 whitespace-nowrap">
              <Warehouse size={13} /> FPO Warehouse
            </span>
          );
        }
        return (
          <div className="space-y-2 min-w-[210px]">
            {payables.map(p => {
              const leg = getSupplierDispatch(order, p.supplierKey);
              const settled = Number(p.balance) <= 0;
              const check = canPaySupplier(p);
              const needsDelivery = !settled && !check.ok && p.buyerPaymentCompleted && p.supplierDelivered === false;
              return (
                <div key={p.id} className="text-xs">
                  <div className="flex items-center gap-1.5">
                    <p className="font-semibold text-slate-800 truncate max-w-[140px]" title={p.supplierName}>{p.supplierName}</p>
                    <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold whitespace-nowrap ${dispatchBadgeClass(leg.status)}`}>
                      {leg.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    {settled ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <CheckCircle2 size={12} /> Paid {money(p.creditAmount)}
                      </span>
                    ) : (
                      <span className="text-amber-700 font-semibold whitespace-nowrap">{money(p.balance)} due</span>
                    )}
                    {needsDelivery && (
                      <button
                        type="button"
                        onClick={() => confirmSupplierDelivery(order, p)}
                        title="Mark this supplier's delivery as Delivered to Buyer"
                        className="px-2 py-1 rounded-md bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <Truck size={11} /> Confirm Delivery
                      </button>
                    )}
                    {!settled && !needsDelivery && (
                      <button
                        type="button"
                        disabled={!check.ok}
                        onClick={() => setPayEntry(p)}
                        title={check.ok ? 'Record a full or part payment to this supplier' : check.reason}
                        className="px-2 py-1 rounded-md bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <Wallet size={11} /> {check.ok ? 'Pay' : check.label}
                      </button>
                    )}
                    {(p.payments || []).length > 0 && (
                      <button
                        type="button"
                        onClick={() => setHistoryEntry(p)}
                        title="Supplier payment history"
                        className="p-1 rounded-md text-slate-500 hover:bg-slate-100 inline-flex items-center gap-0.5 text-[10px]"
                      >
                        <History size={12} /> {p.payments.length}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        );
      }
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          {payablesFor(row).payables.length > 0 && (
            <button
              onClick={() => openSupplierPage(row.orderId)}
              className={`${iconBtn} bg-white hover:bg-amber-50 text-amber-800 border-amber-200`}
              title="View supplier delivery & payout"
            >
              <Eye size={15} />
            </button>
          )}
          <button
            onClick={() => handleOpenEdit(row)}
            className={`${iconBtn} bg-white hover:bg-emerald-50 text-emerald-800 border-emerald-200`}
            title="Edit invoice"
          >
            <Edit3 size={15} />
          </button>
          <button
            onClick={() => {
              setSelectedInvoice(row);
              setIsPrintModalOpen(true);
            }}
            className={`${iconBtn} bg-white hover:bg-slate-100 text-slate-700 border-slate-200`}
            title={isProforma(row) ? 'Print Proforma Invoice' : 'Print Tax Invoice (F13)'}
          >
            <Printer size={15} />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Invoices & Supplier Payouts</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Flows F13 & F23
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            One invoice per order (Proforma at checkout, GST Tax Invoice on fulfilment). Scenario A orders: update each supplier's delivery, then pay the supplier balance.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value=""
            onChange={(e) => {
              const inv = invoices.find(
                (i) => (i.id || i.invoiceNumber) === e.target.value || i.invoiceNumber === e.target.value
              );
              if (inv) handleOpenEdit(inv);
            }}
            className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">Select Invoice to Edit...</option>
            {invoices.map((inv) => (
              <option key={inv.id || inv.invoiceNumber} value={inv.id || inv.invoiceNumber}>
                {inv.invoiceNumber || inv.orderId} — {inv.buyerDetails?.name || 'Buyer'} (₹{(inv.grandTotal || 0).toLocaleString()})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Invoices Table */}
      <DataTable
        columns={columns}
        data={invoiceRows}
        searchPlaceholder="Search invoice #, order ID, buyer, supplier..."
        filterGroups={INVOICE_FILTER_GROUPS}
      />

      <SupplierDeliveryModal orderId={supplierOrderId} isOpen={Boolean(supplierOrderId)} onClose={closeSupplierPopup} />
      <SupplierPayoutModal entry={payEntry} isOpen={Boolean(payEntry)} onClose={() => setPayEntry(null)} />
      <SupplierPayoutHistoryModal entry={historyEntry} isOpen={Boolean(historyEntry)} onClose={() => setHistoryEntry(null)} />

      {/* Printable Invoice Modal */}
      <Modal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        title={isProforma(selectedInvoice) ? 'Proforma Invoice Document' : 'Official Tax Invoice Document'}
        subtitle={`Invoice: ${selectedInvoice?.invoiceNumber} • Order: ${selectedInvoice?.orderId}`}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-6">
          <div className="flex justify-end no-print">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center space-x-1.5"
            >
              <Printer size={15} />
              <span>{isProforma(selectedInvoice) ? 'Print Proforma Invoice' : 'Print Official Tax Invoice'}</span>
            </button>
          </div>

          {/* Invoice Document Body */}
          <div className="print-container bg-white p-4 sm:p-8 rounded-2xl border border-slate-300 text-slate-800 font-sans space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-start justify-between gap-3 border-b pb-4 border-slate-300">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-3xl">🌾</span>
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold tracking-tight text-emerald-950">{fpo?.name}</h2>
                    <p className="text-[11px] text-slate-500">Reg: {fpo?.registrationNumber} • GST: {fpo?.gstNumber}</p>
                  </div>
                </div>
                <p className="text-xs text-slate-600 mt-2 max-w-md">{fpo?.address}</p>
                <p className="text-xs text-slate-600">Contact: {fpo?.contactNumber} • Email: {fpo?.email}</p>
              </div>

              <div className="sm:text-right">
                <span className="text-xs font-bold uppercase tracking-wider bg-emerald-100 text-emerald-950 px-3 py-1 rounded inline-block mb-2">
                  {isProforma(selectedInvoice) ? 'PROFORMA INVOICE' : 'TAX INVOICE'}
                </span>
                <p className="font-mono font-bold text-base text-slate-900">{selectedInvoice?.invoiceNumber}</p>
                <p className="text-xs text-slate-500 mt-0.5">Date: {selectedInvoice?.date}</p>
                <p className="text-xs text-slate-500 font-mono">Order Ref: {selectedInvoice?.orderId}</p>
              </div>
            </div>

            {/* Bill To */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs">
              <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Billed To (Customer):</span>
              <p className="font-bold text-slate-900 text-sm">{selectedInvoice?.buyerDetails?.name}</p>
              <p className="text-slate-600 leading-relaxed mt-0.5">{selectedInvoice?.buyerDetails?.address}</p>
              <p className="text-slate-600 font-mono mt-1">
                Phone: {selectedInvoice?.buyerDetails?.phone} • GSTIN: {selectedInvoice?.buyerDetails?.gst || 'Unregistered'}
              </p>
            </div>

            {/* Produce Items Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-300 min-w-[460px]">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-300">
                  <tr>
                    <th className="p-3">S.No</th>
                    <th className="p-3">Produce Item</th>
                    <th className="p-3">Quantity</th>
                    <th className="p-3">Rate</th>
                    <th className="p-3 text-right">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {selectedInvoice?.items?.map((item, idx) => {
                    const price = Number(item.unitPrice || item.price || 0);
                    const qty = Number(item.quantity) || 1;
                    const subtotal = Number(item.subtotal ?? item.total ?? (price * qty));
                    return (
                      <tr key={idx}>
                        <td className="p-3 font-mono">{idx + 1}</td>
                        <td className="p-3 font-semibold text-slate-900">{item.productName || item.name || 'Pure Agricultural Produce'}</td>
                        <td className="p-3">{qty} {item.unit || 'KG'}</td>
                        <td className="p-3">₹{price.toLocaleString()}/{item.unit || 'KG'}</td>
                        <td className="p-3 text-right font-bold text-slate-900">₹{subtotal.toLocaleString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Calculations & Payment Box */}
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4 text-xs">
              <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100 flex-1 space-y-1">
                <span className="font-bold text-emerald-950">Payment Status: {selectedInvoice?.paymentStatus}</span>
                <p className="text-slate-600">Mode: {selectedInvoice?.paymentMode}</p>
                <p className="text-[10px] text-slate-400">Thank you for supporting smallholder farmers of Velaan Bay.</p>
              </div>

              <div className="w-full sm:w-64 space-y-2">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal:</span>
                  <span className="font-semibold text-slate-800">₹{selectedInvoice?.subtotal?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Charges:</span>
                  <span className="font-semibold text-slate-800">₹{selectedInvoice?.deliveryCharge || 0}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>
                    GST ({selectedInvoice?.gstRate || 0}%{selectedInvoice?.gstAmount > 0 ? ` • CGST ₹${selectedInvoice?.cgst || (selectedInvoice.gstAmount / 2).toFixed(2)} + SGST ₹${selectedInvoice?.sgst || (selectedInvoice.gstAmount / 2).toFixed(2)}` : ' Agri Exempt'}):
                  </span>
                  <span className="font-semibold text-slate-800">₹{(selectedInvoice?.gstAmount || 0).toLocaleString()}</span>
                </div>
                {Number(selectedInvoice?.igstAmount || 0) > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>IGST ({selectedInvoice?.igstRate || 0}%):</span>
                    <span className="font-semibold text-slate-800">₹{Number(selectedInvoice.igstAmount).toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-300">
                  <span>Grand Total:</span>
                  <span className="text-emerald-950">₹{selectedInvoice?.grandTotal?.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Notes (if any) */}
            {selectedInvoice?.notes && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700">
                <p className="font-bold text-slate-800 uppercase tracking-wider text-[10px] mb-1">Note / Remarks</p>
                <p className="whitespace-pre-line">{selectedInvoice.notes}</p>
              </div>
            )}

            {/* Signature */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 pt-8 text-xs border-t border-slate-200">
              <p className="text-[10px] text-slate-400 max-w-xs">
                {isProforma(selectedInvoice)
                  ? 'This is a proforma invoice, not a GST tax invoice. The Tax Invoice is issued when the order is fulfilled.'
                  : 'This is a computer-generated tax invoice issued by Velaan Bay FPO Agent Portal under statutory FPO guidelines.'}
              </p>
              <div className="text-center">
                <p className="font-bold text-slate-900">For {fpo?.name}</p>
                <div className="h-10" />
                <p className="text-[10px] text-slate-500">Authorized Accounts Signatory</p>
              </div>
            </div>
          </div>
        </div>
      </Modal>

      {/* Edit Invoice Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={`Edit Invoice — ${editForm.invoiceNumber || selectedInvoice?.orderId}`}
        subtitle="Manually adjust invoice amount, GST, delivery charges, buyer details, or payment status."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Invoice Number</label>
              <input
                type="text"
                value={editForm.invoiceNumber}
                onChange={(e) => setEditForm({ ...editForm, invoiceNumber: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Invoice Date</label>
              <input
                type="date"
                value={editForm.date}
                onChange={(e) => setEditForm({ ...editForm, date: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Buyer Name</label>
              <input
                type="text"
                value={editForm.buyerName}
                onChange={(e) => setEditForm({ ...editForm, buyerName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Payment Status</label>
              <select
                value={editForm.paymentStatus}
                onChange={(e) => setEditForm({ ...editForm, paymentStatus: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Paid">Paid</option>
                <option value="COD">COD</option>
                <option value="Payment Pending">Payment Pending</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Buyer Address</label>
            <input
              type="text"
              value={editForm.buyerAddress}
              onChange={(e) => setEditForm({ ...editForm, buyerAddress: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Amount & GST Breakdown</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Subtotal (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={editForm.subtotal}
                  onChange={(e) => setEditForm(recalcTotals({ ...editForm, subtotal: Number(e.target.value) }))}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">GST %</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={editForm.gstRate}
                  onChange={(e) => setEditForm(recalcTotals({ ...editForm, gstRate: Number(e.target.value) }))}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">GST Amt (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={editForm.gstAmount}
                  onChange={(e) => {
                    const gst = Number(e.target.value) || 0;
                    setEditForm({
                      ...editForm,
                      gstAmount: gst,
                      grandTotal: (Number(editForm.subtotal) || 0) + gst + (Number(editForm.igstAmount) || 0) + (Number(editForm.deliveryCharge) || 0)
                    });
                  }}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">IGST %</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={editForm.igstRate}
                  onChange={(e) => setEditForm(recalcTotals({ ...editForm, igstRate: Number(e.target.value) }))}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">IGST Amt (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={editForm.igstAmount}
                  onChange={(e) => {
                    const igst = Number(e.target.value) || 0;
                    setEditForm({
                      ...editForm,
                      igstAmount: igst,
                      grandTotal: (Number(editForm.subtotal) || 0) + (Number(editForm.gstAmount) || 0) + igst + (Number(editForm.deliveryCharge) || 0)
                    });
                  }}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Delivery (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={editForm.deliveryCharge}
                  onChange={(e) => setEditForm(recalcTotals({ ...editForm, deliveryCharge: Number(e.target.value) }))}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200">
              <span className="text-xs font-bold text-slate-700">Grand Total (₹)</span>
              <input
                type="number"
                min="0"
                value={editForm.grandTotal}
                onChange={(e) => setEditForm({ ...editForm, grandTotal: Number(e.target.value) })}
                className="w-36 px-3 py-1.5 border border-emerald-300 bg-white rounded-lg text-right text-sm font-bold text-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Note / Remarks (Visible in Print)</label>
            <textarea
              rows={2}
              value={editForm.notes}
              onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
              placeholder="Add any invoice note, payment terms, or remarks..."
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition"
            >
              Save Invoice Changes
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

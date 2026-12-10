import React, { useEffect, useState } from 'react';
import { Truck, Package, CheckCircle2, Clock, Phone, History, Wallet } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../common/Modal';
import { SupplierPayoutModal, SupplierPayoutHistoryModal } from './SupplierPayoutModal';
import {
  resolveOrderPayables,
  getSupplierDispatch,
  canPaySupplier,
  dispatchBadgeClass,
  isBuyerPaymentComplete,
  SUPPLIER_DISPATCH_STEPS,
  SUPPLIER_DISPATCH_MODES
} from '../../../shared/utils/supplierPayables';

const STEP_ICONS = [Clock, Package, Truck, CheckCircle2];

// One supplier leg: who ships, dispatch progress, and what the FPO owes / has paid.
const SupplierLegCard = ({ order, payable, supplier, onPay, onHistory }) => {
  const { updateSupplierDispatch } = useApp();
  const leg = getSupplierDispatch(order, payable.supplierKey);
  const [mode, setMode] = useState(leg.mode);
  const [trackingNo, setTrackingNo] = useState(leg.trackingNo || '');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    setMode(leg.mode);
    setTrackingNo(leg.trackingNo || '');
  }, [leg.mode, leg.trackingNo]);

  const currentIdx = Math.max(0, SUPPLIER_DISPATCH_STEPS.indexOf(leg.status));
  const orderClosed = order.orderStatus === 'Cancelled';
  const check = canPaySupplier(payable);

  const setStep = (status) => {
    updateSupplierDispatch(order.id, payable.supplierKey, { status, mode, trackingNo, notes });
    setNotes('');
  };

  return (
    <div className="border border-slate-200 rounded-2xl p-4 space-y-3 bg-white">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-extrabold text-slate-900 text-sm">{payable.supplierName}</p>
          <p className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-2">
            {supplier?.mobile && (
              <span className="inline-flex items-center gap-1"><Phone size={10} />{supplier.mobile}</span>
            )}
            {supplier?.farmLocation && <span>{supplier.farmLocation}</span>}
          </p>
        </div>
        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${dispatchBadgeClass(leg.status)}`}>
          {leg.status}
        </span>
      </div>

      <div className="p-2.5 bg-slate-50 rounded-xl space-y-0.5">
        {(payable.lines || []).map((l, i) => (
          <p key={i} className="text-[11px] text-slate-700 font-mono">
            {l.quantity} {l.unit} {l.productName} • Sell ₹{l.sellRate} • Supplier ₹{l.costRate}
          </p>
        ))}
        {(!payable.lines || payable.lines.length === 0) && (
          <p className="text-[11px] text-slate-700">{payable.description}</p>
        )}
      </div>

      {/* Dispatch / delivery leg */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Delivery by</span>
          {SUPPLIER_DISPATCH_MODES.map(m => (
            <button
              key={m}
              type="button"
              disabled={orderClosed}
              onClick={() => setMode(m)}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition ${
                mode === m ? 'border-emerald-600 bg-emerald-50 text-emerald-900' : 'border-slate-200 text-slate-600 hover:border-slate-300'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {SUPPLIER_DISPATCH_STEPS.map((step, idx) => {
            const Icon = STEP_ICONS[idx];
            const done = idx <= currentIdx;
            return (
              <button
                key={step}
                type="button"
                disabled={orderClosed || idx === currentIdx}
                onClick={() => setStep(step)}
                title={idx === currentIdx ? 'Current status' : `Set: ${step}`}
                className={`p-2 rounded-xl border text-[10px] font-bold leading-tight flex flex-col items-center gap-1 transition disabled:cursor-default ${
                  idx === currentIdx
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : done
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      : 'border-slate-200 text-slate-500 hover:border-emerald-400 hover:text-emerald-800'
                }`}
              >
                <Icon size={14} />
                <span className="text-center">{step}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={trackingNo}
            disabled={orderClosed}
            onChange={(e) => setTrackingNo(e.target.value)}
            placeholder={mode === SUPPLIER_DISPATCH_MODES[0] ? 'Courier / vehicle / tracking no.' : 'FPO vehicle no.'}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-mono"
          />
          <input
            type="text"
            value={notes}
            disabled={orderClosed}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Note (optional)"
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px]"
          />
        </div>
        {(trackingNo !== (leg.trackingNo || '') || mode !== leg.mode || notes) && !orderClosed && (
          <button
            type="button"
            onClick={() => setStep(leg.status)}
            className="text-[11px] font-bold text-emerald-800 hover:underline"
          >
            Save delivery details
          </button>
        )}
        {(leg.history || []).length > 0 && (
          <p className="text-[10px] text-slate-400">
            Last update: {new Date(leg.updatedAt || leg.history[leg.history.length - 1].time).toLocaleString()}
          </p>
        )}
      </div>

      {/* Supplier payment — step 2, after delivery is confirmed */}
      {payable.balance > 0 && payable.buyerPaymentCompleted && payable.supplierDelivered === false && (
        <p className="p-2 rounded-lg bg-sky-50 border border-sky-200 text-[11px] text-sky-900 font-semibold">
          Step 1: update the delivery above to “Delivered to Buyer”. Step 2: pay the supplier balance.
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
        <div className="text-xs">
          <span className="text-slate-500">Supplier payable </span>
          <strong className="font-mono text-slate-900">₹{Number(payable.creditAmount || 0).toLocaleString('en-IN')}</strong>
          <span className="text-slate-400"> • </span>
          <span className="text-emerald-700 font-semibold">Paid ₹{Number(payable.debitAmount || 0).toLocaleString('en-IN')}</span>
          <span className="text-slate-400"> • </span>
          <span className={`font-bold ${payable.balance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
            {payable.balance > 0 ? `Bal ₹${Number(payable.balance).toLocaleString('en-IN')}` : 'Settled'}
          </span>
          <span className="block text-[10px] text-slate-500">{payable.status}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {(payable.payments || []).length > 0 && (
            <button
              type="button"
              onClick={() => onHistory(payable)}
              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1"
            >
              <History size={12} /> {payable.payments.length}
            </button>
          )}
          {payable.balance > 0 && (
            <button
              type="button"
              disabled={!check.ok}
              title={check.ok ? 'Record a full or part payment to this supplier' : check.reason}
              onClick={() => onPay(payable)}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg flex items-center gap-1"
            >
              <Wallet size={12} />
              {check.label}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * Scenario A order fulfilment from the Invoices page: every supplier on the order
 * with their delivery leg (supplier direct or FPO pickup) and payout.
 */
export const SupplierFulfilmentModal = ({ orderId, isOpen, onClose }) => {
  const { orders = [], ledgers, suppliers = [], markOrderDelivered } = useApp();
  const [payEntry, setPayEntry] = useState(null);
  const [historyEntry, setHistoryEntry] = useState(null);

  const order = orders.find(o => o.id === orderId);
  const payables = order ? resolveOrderPayables(order, ledgers?.supplierLedger || [], suppliers) : [];
  const allLegsDelivered = payables.length > 0 &&
    payables.every(p => getSupplierDispatch(order, p.supplierKey).status === 'Delivered to Buyer');
  const totals = payables.reduce(
    (acc, p) => ({
      payable: acc.payable + Number(p.creditAmount || 0),
      paid: acc.paid + Number(p.debitAmount || 0),
      commission: acc.commission + Number(p.commissionObtained || 0)
    }),
    { payable: 0, paid: 0, commission: 0 }
  );

  return (
    <>
      <Modal
        isOpen={isOpen && Boolean(order)}
        onClose={onClose}
        title="Scenario A: Suppliers, Delivery & Payout"
        subtitle={order ? `${order.id} • Buyer: ${order.buyer?.name || order.buyerName || order.customerName || '—'} • ${order.orderStatus}` : ''}
        maxWidth="max-w-3xl"
      >
        {order && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                <span className="block text-[10px] font-bold uppercase text-slate-500">Buyer Payment</span>
                <span className={`font-bold ${isBuyerPaymentComplete(order) ? 'text-emerald-800' : 'text-amber-700'}`}>
                  {order.paymentStatus || 'Pending'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                <span className="block text-[10px] font-bold uppercase text-slate-500">Supplier Payable</span>
                <span className="font-mono font-bold text-slate-900">₹{totals.payable.toLocaleString('en-IN')}</span>
              </div>
              <div className="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50">
                <span className="block text-[10px] font-bold uppercase text-emerald-700">Paid to Suppliers</span>
                <span className="font-mono font-bold text-emerald-900">₹{totals.paid.toLocaleString('en-IN')}</span>
              </div>
              <div className="p-2.5 rounded-xl border border-sky-200 bg-sky-50">
                <span className="block text-[10px] font-bold uppercase text-sky-700">FPO Commission</span>
                <span className="font-mono font-bold text-sky-900">₹{totals.commission.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {!isBuyerPaymentComplete(order) && (
              <p className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
                Buyer payment is not verified yet. Suppliers are paid only after the buyer payment is verified and their delivery is confirmed.
              </p>
            )}

            {payables.length === 0 ? (
              <p className="p-3 rounded-xl bg-slate-50 text-slate-600">
                This order has no Scenario A (supplier-site) items — FPO warehouse stock is paid to suppliers per batch in Accounts.
              </p>
            ) : (
              payables.map(p => (
                <SupplierLegCard
                  key={p.id}
                  order={order}
                  payable={p}
                  supplier={suppliers.find(s => s.id === p.supplierId || s.name === p.supplierName)}
                  onPay={setPayEntry}
                  onHistory={setHistoryEntry}
                />
              ))
            )}

            {allLegsDelivered && order.orderStatus !== 'Delivered' && order.orderStatus !== 'Cancelled' && (
              <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50 flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-emerald-900">
                  All suppliers report the goods delivered to the buyer.
                </span>
                {order.deliveryChallanId ? (
                  <button
                    type="button"
                    onClick={() => markOrderDelivered(order.id)}
                    className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg"
                  >
                    Mark Order Delivered
                  </button>
                ) : (
                  <span className="text-[11px] text-emerald-800">
                    Generate the Delivery Challan in Orders (Fulfil Order) to close the order.
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      <SupplierPayoutModal entry={payEntry} isOpen={Boolean(payEntry)} onClose={() => setPayEntry(null)} />
      <SupplierPayoutHistoryModal entry={historyEntry} isOpen={Boolean(historyEntry)} onClose={() => setHistoryEntry(null)} />
    </>
  );
};

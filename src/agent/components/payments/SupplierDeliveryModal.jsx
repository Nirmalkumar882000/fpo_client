import React, { useState } from 'react';
import { CheckCircle2, Phone, Wallet, Lock, History, Truck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../common/Modal';
import { SupplierPayoutModal, SupplierPayoutHistoryModal } from './SupplierPayoutModal';
import {
  resolveOrderPayables,
  getSupplierDispatch,
  dispatchBadgeClass,
  isBuyerPaymentComplete,
  SUPPLIER_DISPATCH_MODES
} from '../../../shared/utils/supplierPayables';

const DELIVERED = 'Delivered to Buyer';
const inr = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`;

/**
 * Scenario A order — supplier delivery & payout popup (View on Invoices & Payouts).
 * Per supplier: Mark Delivered → Pay Supplier. The order closes when all are delivered.
 */
export const SupplierDeliveryModal = ({ orderId, isOpen, onClose }) => {
  const { orders = [], ledgers, suppliers = [], updateSupplierDispatch, markOrderDelivered } = useApp();
  const [payEntry, setPayEntry] = useState(null);
  const [historyEntry, setHistoryEntry] = useState(null);
  const [confirmEntry, setConfirmEntry] = useState(null);

  const order = orders.find(o => o.id === orderId);
  const payables = order ? resolveOrderPayables(order, ledgers?.supplierLedger || [], suppliers) : [];
  const buyerPaid = isBuyerPaymentComplete(order);
  const allDelivered = payables.length > 0 &&
    payables.every(p => getSupplierDispatch(order, p.supplierKey).status === DELIVERED);

  const confirmDelivered = () => {
    if (!confirmEntry || !order) return;
    updateSupplierDispatch(order.id, confirmEntry.supplierKey, { status: DELIVERED, mode: SUPPLIER_DISPATCH_MODES[0] });
    setConfirmEntry(null);
  };

  return (
    <>
      <Modal
        isOpen={isOpen && Boolean(order)}
        onClose={onClose}
        title="Supplier Delivery & Payout"
        subtitle={order ? `${order.id} • ${order.buyer?.name || order.buyerName || order.customerName || '—'} • ${order.orderStatus}` : ''}
        maxWidth="max-w-lg"
      >
        {order && (
          <div className="space-y-3">
            <span className={`inline-block px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${
              buyerPaid ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}>
              Buyer payment: {order.paymentStatus || 'Pending'}
            </span>

            {payables.length === 0 && (
              <p className="p-3 rounded-xl bg-slate-50 text-xs text-slate-600">
                No supplier-site (Scenario A) items on this order.
              </p>
            )}

            {payables.map(p => {
              const leg = getSupplierDispatch(order, p.supplierKey);
              const delivered = leg.status === DELIVERED;
              const settled = p.balance <= 0;
              const supplier = suppliers.find(s => s.id === p.supplierId || s.name === p.supplierName);
              return (
                <div key={p.id} className="border border-slate-200 rounded-xl p-3 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-900">{p.supplierName}</p>
                      {supplier?.mobile && (
                        <p className="text-[11px] text-slate-500 inline-flex items-center gap-1"><Phone size={10} />{supplier.mobile}</p>
                      )}
                      <p className="text-[11px] text-slate-600 font-mono">
                        {(p.lines || []).map(l => `${l.quantity} ${l.unit} ${l.productName}`).join(', ') || p.description}
                      </p>
                    </div>
                    <span className={`shrink-0 px-2 py-0.5 rounded-full border text-[10px] font-bold ${dispatchBadgeClass(leg.status)}`}>
                      {leg.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                    <p className="text-xs">
                      <span className="text-slate-500">Payable </span>
                      <strong className="font-mono">{inr(p.creditAmount)}</strong>
                      <span className="text-slate-400"> • </span>
                      <span className="text-emerald-700 font-semibold">Paid {inr(p.debitAmount)}</span>
                      <span className="text-slate-400"> • </span>
                      <span className={`font-bold ${settled ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {settled ? 'Settled' : `Bal ${inr(p.balance)}`}
                      </span>
                    </p>

                    <div className="flex items-center gap-1.5">
                      {(p.payments || []).length > 0 && (
                        <button
                          type="button"
                          onClick={() => setHistoryEntry(p)}
                          title="Payment history"
                          className="px-2 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg inline-flex items-center gap-1"
                        >
                          <History size={12} /> {p.payments.length}
                        </button>
                      )}

                      {!delivered && order.orderStatus !== 'Cancelled' && (
                        <button
                          type="button"
                          onClick={() => setConfirmEntry(p)}
                          className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1"
                        >
                          <CheckCircle2 size={13} /> Mark Delivered
                        </button>
                      )}

                      {delivered && !settled && (
                        buyerPaid ? (
                          <button
                            type="button"
                            onClick={() => setPayEntry(p)}
                            className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1"
                          >
                            <Wallet size={13} /> Pay {inr(p.balance)}
                          </button>
                        ) : (
                          <span className="px-3 py-1.5 bg-slate-100 text-slate-500 text-xs font-semibold rounded-lg inline-flex items-center gap-1">
                            <Lock size={12} /> Awaiting buyer payment
                          </span>
                        )
                      )}

                      {delivered && settled && (
                        <span className="px-3 py-1.5 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-lg inline-flex items-center gap-1">
                          <CheckCircle2 size={13} /> Paid
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Mixed orders (with FPO warehouse items) are closed by hand once all suppliers delivered. */}
            {allDelivered && order.deliveryChallanId && !['Delivered', 'Cancelled'].includes(order.orderStatus) && (
              <button
                type="button"
                onClick={() => markOrderDelivered(order.id)}
                className="w-full px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg"
              >
                Mark Order Delivered
              </button>
            )}
          </div>
        )}
      </Modal>

      {/* Confirm: Mark Delivered to Buyer */}
      <Modal
        isOpen={Boolean(confirmEntry)}
        onClose={() => setConfirmEntry(null)}
        title="Confirm Delivery"
        subtitle={order ? `${order.id} • ${order.buyer?.name || order.buyerName || order.customerName || 'Buyer'}` : ''}
        maxWidth="max-w-sm"
      >
        {confirmEntry && (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <span className="shrink-0 w-10 h-10 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Truck size={18} />
              </span>
              <div className="text-sm text-slate-700">
                <p>
                  Mark <strong className="text-slate-900">{confirmEntry.supplierName}</strong>'s goods as{' '}
                  <strong className="text-emerald-800">Delivered to Buyer</strong>?
                </p>
                <p className="text-[11px] text-slate-500 font-mono mt-1">
                  {(confirmEntry.lines || []).map(l => `${l.quantity} ${l.unit} ${l.productName}`).join(', ') || confirmEntry.description}
                </p>
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
              After this, the supplier balance of <strong className="font-mono">{inr(confirmEntry.balance)}</strong>{' '}
              {buyerPaid ? 'can be paid.' : 'can be paid once the buyer payment is verified.'}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmEntry(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelivered}
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg inline-flex items-center gap-1"
              >
                <CheckCircle2 size={13} /> Yes, Delivered
              </button>
            </div>
          </div>
        )}
      </Modal>

      <SupplierPayoutModal entry={payEntry} isOpen={Boolean(payEntry)} onClose={() => setPayEntry(null)} />
      <SupplierPayoutHistoryModal entry={historyEntry} isOpen={Boolean(historyEntry)} onClose={() => setHistoryEntry(null)} />
    </>
  );
};

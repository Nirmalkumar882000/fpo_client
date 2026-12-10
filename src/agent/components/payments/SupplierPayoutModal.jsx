import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../common/Modal';
import { CommsDispatchModal } from '../common/CommsDispatchModal';
import { buildPaymentAdviceMessage } from '../../../shared/utils/communicationService';
import { SUPPLIER_PAYOUT_MODES } from '../../../shared/utils/supplierPayables';

const today = () => new Date().toISOString().split('T')[0];

/**
 * Pay Supplier (F14 / F24): records a full or part payout against a supplier
 * payable, then offers to send the payment advice by SMS / WhatsApp.
 * Used by the Invoices page (per order) and the Accounts ledger.
 */
export const SupplierPayoutModal = ({ entry, isOpen, onClose, onPaid }) => {
  const { suppliers = [], fpo, recordSupplierPayment } = useApp();
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState(SUPPLIER_PAYOUT_MODES[0]);
  const [reference, setReference] = useState('');
  const [paidOn, setPaidOn] = useState(today());
  const [notes, setNotes] = useState('');
  const [advice, setAdvice] = useState(null);

  useEffect(() => {
    if (isOpen && entry) {
      setAmount(String(Number(entry.balance) || 0));
      setMode(SUPPLIER_PAYOUT_MODES[0]);
      setReference('');
      setPaidOn(today());
      setNotes('');
    }
  }, [isOpen, entry]);

  const supplier = entry ? suppliers.find(s => s.id === entry.supplierId || s.name === entry.supplierName) : null;
  const balance = Number(entry?.balance) || 0;
  const amountNum = Number(amount) || 0;
  const needsRef = mode !== 'Cash';

  const handleSubmit = (e) => {
    e.preventDefault();
    const updated = recordSupplierPayment(entry, { amount, mode, reference, paidOn, notes });
    if (!updated) return;
    onClose();
    if (onPaid) onPaid(updated);
    setAdvice({
      recipientName: updated.supplierName,
      recipientPhone: supplier?.mobile || '',
      entityId: updated.id,
      message: buildPaymentAdviceMessage({
        entry: updated,
        supplier,
        payment: updated.lastPayment,
        fpoName: fpo?.shortTitle || fpo?.name
      })
    });
  };

  return (
    <>
      <Modal
        isOpen={isOpen && Boolean(entry)}
        onClose={onClose}
        title="Pay Supplier (F14 / F24)"
        subtitle={`${entry?.supplierName || ''} • ${entry?.scenario || ''} • ${entry?.orderId || entry?.id || ''}`}
        maxWidth="max-w-lg"
      >
        {entry && (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-600">Total Payable:</span>
                <span className="font-bold text-slate-900">₹{Number(entry.creditAmount || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Already Paid:</span>
                <span className="font-bold text-emerald-800">₹{Number(entry.debitAmount || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between border-t border-emerald-200 pt-1.5">
                <span className="text-slate-700 font-semibold">Balance Due:</span>
                <span className="font-extrabold text-emerald-950 text-base">₹{balance.toLocaleString('en-IN')}</span>
              </div>
              {Array.isArray(entry.lines) && entry.lines.length > 0 && (
                <div className="pt-1 space-y-0.5">
                  {entry.lines.map((l, i) => (
                    <p key={i} className="text-[10px] text-slate-600 font-mono">
                      {l.quantity} {l.unit} {l.productName} × ₹{l.costRate} = ₹{(l.quantity * l.costRate).toLocaleString('en-IN')}
                    </p>
                  ))}
                </div>
              )}
              <p className="text-[10px] text-slate-500 pt-1">
                {entry.scenario === 'Scenario A'
                  ? `Agreed supplier price × quantity sold. Buyer payment: ${entry.buyerPaymentStatus || '—'}.${entry.orderStatus && entry.orderStatus !== 'Delivered' ? ` Order status: ${entry.orderStatus}.` : ''}`
                  : `Purchase price × accepted quantity • Cycle: ${entry.agreedPaymentCycle || 'Agreed cycle'}.`}
              </p>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Pay To</span>
              <p className="font-bold text-slate-900">
                {entry.supplierName}{supplier?.mobile ? ` • ${supplier.mobile}` : ''}
              </p>
              {supplier?.upiId && (
                <p className="text-slate-700">UPI: <span className="font-mono font-semibold">{supplier.upiId}</span></p>
              )}
              {supplier?.bankDetails?.accountNumber && (
                <p className="text-slate-700">
                  A/c <span className="font-mono font-semibold">{supplier.bankDetails.accountNumber}</span> • IFSC{' '}
                  <span className="font-mono font-semibold">{supplier.bankDetails.ifsc}</span>
                  {supplier.bankDetails.bankName ? ` • ${supplier.bankDetails.bankName}` : ''}
                </p>
              )}
              {!supplier?.upiId && !supplier?.bankDetails?.accountNumber && (
                <p className="text-amber-700">No UPI / bank details on the supplier profile — add them in Suppliers.</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Amount Paid (₹) *</label>
                <input
                  type="number"
                  min="1"
                  max={balance}
                  step="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <span className={`text-[10px] mt-1 block ${amountNum > balance ? 'text-rose-600 font-semibold' : 'text-slate-400'}`}>
                  {amountNum > balance
                    ? 'More than the balance due'
                    : amountNum > 0 && amountNum < balance
                      ? `Part payment • ₹${(balance - amountNum).toLocaleString('en-IN')} stays due`
                      : 'Full balance'}
                </span>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Paid On *</label>
                <input
                  type="date"
                  required
                  value={paidOn}
                  onChange={(e) => setPaidOn(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Payment Mode *</label>
              <div className="grid grid-cols-2 gap-2">
                {SUPPLIER_PAYOUT_MODES.map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`px-3 py-2 rounded-xl border text-left font-semibold transition ${
                      mode === m ? 'border-emerald-600 bg-emerald-50 text-emerald-900' : 'border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                {mode === 'Cheque' ? 'Cheque Number' : 'UTR / Transaction Reference'}
                {needsRef ? ' *' : <span className="font-normal text-slate-400"> (optional for cash)</span>}
              </label>
              <input
                type="text"
                required={needsRef}
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder={mode === 'Cheque' ? 'e.g. 004512' : mode === 'Cash' ? 'Receipt no. (optional)' : 'e.g. 432198001244'}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Notes <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Paid after buyer UPI verification"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-200 text-slate-600 font-semibold rounded-xl hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!(amountNum > 0) || amountNum > balance}
                className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-sm transition"
              >
                Record Payment
              </button>
            </div>
          </form>
        )}
      </Modal>

      <CommsDispatchModal
        isOpen={Boolean(advice)}
        onClose={() => setAdvice(null)}
        title="Send Supplier Payment Advice (SMS / WhatsApp)"
        subtitle={advice ? `${advice.recipientName} • ${advice.entityId}` : ''}
        recipientName={advice?.recipientName || ''}
        recipientPhone={advice?.recipientPhone || ''}
        recipientRole="Supplier"
        defaultMessage={advice?.message || ''}
        flowTag="F14/F24 Payment Advice"
        entityId={advice?.entityId || ''}
      />
    </>
  );
};

/** Read-only list of payouts made against one payable. */
export const SupplierPayoutHistoryModal = ({ entry, isOpen, onClose }) => (
  <Modal
    isOpen={isOpen && Boolean(entry)}
    onClose={onClose}
    title="Supplier Payout History"
    subtitle={`${entry?.supplierName || ''} • ${entry?.orderId || entry?.id || ''}`}
    maxWidth="max-w-lg"
  >
    {entry && (
      <div className="space-y-3 text-xs">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
            <span className="block text-[10px] text-slate-500 uppercase font-bold">Payable</span>
            <span className="font-mono font-bold text-slate-900">₹{Number(entry.creditAmount || 0).toLocaleString('en-IN')}</span>
          </div>
          <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200">
            <span className="block text-[10px] text-emerald-700 uppercase font-bold">Paid</span>
            <span className="font-mono font-bold text-emerald-900">₹{Number(entry.debitAmount || 0).toLocaleString('en-IN')}</span>
          </div>
          <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200">
            <span className="block text-[10px] text-amber-700 uppercase font-bold">Balance</span>
            <span className="font-mono font-bold text-amber-900">₹{Number(entry.balance || 0).toLocaleString('en-IN')}</span>
          </div>
        </div>
        {(entry.payments || []).length === 0 ? (
          <p className="p-3 bg-slate-50 rounded-xl text-slate-600">
            {Number(entry.debitAmount) > 0
              ? `Settled earlier${entry.paymentMode ? ` via ${entry.paymentMode}` : ''}${entry.paymentRef ? ` (Ref ${entry.paymentRef})` : ''}.`
              : 'No payments recorded yet.'}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
            {[...entry.payments].reverse().map(pmt => (
              <div key={pmt.id} className="p-3 flex justify-between gap-3">
                <div>
                  <p className="font-bold text-slate-900">{pmt.mode}</p>
                  <p className="text-slate-500">
                    {pmt.paidOn}
                    {pmt.reference ? <> • Ref <span className="font-mono">{pmt.reference}</span></> : null}
                  </p>
                  {pmt.notes && <p className="text-slate-500 italic">{pmt.notes}</p>}
                  <p className="text-[10px] text-slate-400">Recorded by {pmt.recordedBy}</p>
                </div>
                <span className="font-mono font-extrabold text-emerald-800 whitespace-nowrap">
                  ₹{Number(pmt.amount).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    )}
  </Modal>
);

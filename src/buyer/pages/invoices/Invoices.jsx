import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  FileText,
  Printer,
  Hourglass,
  XCircle
} from 'lucide-react';
import { useBuyer } from '../../context/BuyerContext';

const isProforma = (inv) => inv?.invoiceType === 'Proforma Invoice';
const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export const Invoices = () => {
  const { orders = [], invoices = [], fpo } = useBuyer();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedId, setSelectedId] = useState(searchParams.get('invoice') || '');

  const orderIds = useMemo(() => new Set(orders.map(o => o.id)), [orders]);
  const myInvoices = useMemo(
    () => invoices.filter(inv => inv && orderIds.has(inv.orderId)),
    [invoices, orderIds]
  );
  const pendingOrders = orders.filter(o =>
    (o.paymentStatus === 'Payment Submitted - To Verify' || o.paymentStatus === 'Payment Rejected') &&
    !myInvoices.some(inv => inv.orderId === o.id)
  );

  useEffect(() => {
    const fromUrl = searchParams.get('invoice');
    if (fromUrl) setSelectedId(fromUrl);
  }, [searchParams]);

  const selectedInvoice = myInvoices.find(i => i.id === selectedId) || null;
  const selectedOrder = selectedInvoice ? orders.find(o => o.id === selectedInvoice.orderId) : null;
  const seller = selectedInvoice?.fpoDetails || fpo || {};

  const closeModal = () => {
    setSelectedId('');
    if (searchParams.get('invoice')) {
      searchParams.delete('invoice');
      setSearchParams(searchParams, { replace: true });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Tax Invoices Directory</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Invoices are issued by the FPO. For UPI QR payments, the Tax Invoice is generated once the agent verifies your payment.
        </p>
      </div>

      {/* Orders whose payment is still being verified */}
      {pendingOrders.length > 0 && (
        <div className="bg-amber-50/60 border border-amber-200 rounded-3xl p-4 sm:p-5 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
            <Hourglass size={14} /> Awaiting Payment Verification ({pendingOrders.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {pendingOrders.map(o => {
              const rejected = o.paymentStatus === 'Payment Rejected';
              return (
                <Link
                  key={o.id}
                  to={`/buyer/orders/${o.id}`}
                  className="bg-white rounded-2xl border border-amber-100 p-3 text-xs hover:shadow-sm transition space-y-1"
                >
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-slate-900">{o.id}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${rejected ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'}`}>
                      {rejected ? 'Rejected' : 'Verifying'}
                    </span>
                  </div>
                  <p className="text-slate-500">UTR: <span className="font-mono">{o.utrNumber || o.paymentReference || '-'}</span></p>
                  <p className="font-bold text-slate-900">{money(o.grandTotal || o.total)}</p>
                  <p className={`text-[11px] ${rejected ? 'text-rose-700' : 'text-amber-800'}`}>
                    {rejected ? 'Re-upload payment proof to get your invoice →' : 'Invoice will be generated after verification'}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {myInvoices.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
          <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="font-semibold text-slate-600">No invoices generated yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {myInvoices.map((inv) => (
            <div
              key={inv.id}
              className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4 hover:shadow-md transition flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 text-xs gap-2">
                  <span className="font-mono font-bold text-slate-900 truncate">{inv.invoiceNumber}</span>
                  <span className={`font-bold px-2 py-0.5 rounded text-[10px] shrink-0 ${
                    isProforma(inv) ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800'
                  }`}>
                    {isProforma(inv) ? 'Proforma' : 'Tax Invoice'}
                  </span>
                </div>

                <div className="text-xs space-y-1">
                  <p className="text-slate-400 text-[10px]">Order Reference</p>
                  <p className="font-bold text-slate-800 font-mono">{inv.orderId}</p>
                  <p className="text-slate-500">{inv.items?.length || 0} item(s) • {inv.date}</p>
                  <p className="text-slate-500">Payment: <strong className="text-slate-700">{inv.paymentStatus}</strong></p>
                </div>

                <div className="text-xs space-y-1">
                  <p className="text-slate-400 text-[10px]">Invoice Total</p>
                  <p className="text-lg font-extrabold text-emerald-950">{money(inv.grandTotal)}</p>
                </div>
              </div>

              <button
                onClick={() => setSelectedId(inv.id)}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition flex items-center justify-center space-x-1.5"
              >
                <Printer size={14} />
                <span>{isProforma(inv) ? 'View Proforma Invoice' : 'View & Print Tax Invoice'}</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Invoice Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-3xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl p-4 sm:p-8 overflow-y-auto max-h-[92vh] sm:max-h-[90vh] space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-2 no-print pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">
                {isProforma(selectedInvoice) ? 'Proforma Invoice' : 'Official Tax Invoice'}
              </h3>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-1.5 bg-emerald-700 text-white font-bold text-xs rounded-xl"
                >
                  Print / Save PDF
                </button>
                <button
                  onClick={closeModal}
                  className="px-3 py-1.5 border border-slate-200 text-slate-600 font-semibold text-xs rounded-xl hover:bg-slate-50 flex items-center gap-1"
                >
                  <XCircle size={13} /> Close
                </button>
              </div>
            </div>

            {/* Printable Invoice */}
            <div className="print-container space-y-6 text-xs text-slate-800 font-sans">
              <div className="flex flex-col sm:flex-row justify-between items-start gap-3 border-b pb-4">
                <div>
                  <span className="text-3xl">{seller.logo || '🌾'}</span>
                  <h2 className="text-lg font-bold text-emerald-950">{seller.name || 'Velaan Bay Farmers Producer Organisation'}</h2>
                  <p className="text-[11px] text-slate-500">
                    {seller.registrationNumber ? `Reg: ${seller.registrationNumber} • ` : ''}GST: {seller.gstNumber || '33AABCV1234F1Z8'}
                  </p>
                  <p className="text-[11px] text-slate-500">{seller.address || 'Udumalpet, Tiruppur, Tamil Nadu - 642126'}</p>
                </div>
                <div className="sm:text-right">
                  <span className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                    isProforma(selectedInvoice) ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-950'
                  }`}>
                    {isProforma(selectedInvoice) ? 'PROFORMA INVOICE' : 'TAX INVOICE'}
                  </span>
                  <p className="font-mono font-bold text-sm text-slate-900 mt-1">{selectedInvoice.invoiceNumber}</p>
                  {selectedInvoice.proformaNumber && !isProforma(selectedInvoice) && (
                    <p className="text-[10px] text-slate-400 font-mono">Proforma Ref: {selectedInvoice.proformaNumber}</p>
                  )}
                  <p className="text-[10px] text-slate-400">Date: {selectedInvoice.date}</p>
                  <p className="text-[10px] text-slate-400 font-mono">Order: {selectedInvoice.orderId}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-0.5">
                  <p className="text-[10px] uppercase font-bold text-slate-400">Bill To</p>
                  <p className="font-bold text-slate-900">{selectedInvoice.buyerDetails?.name || selectedOrder?.customerName}</p>
                  <p className="text-slate-600">{selectedInvoice.buyerDetails?.address || selectedOrder?.buyer?.address}</p>
                  <p className="text-slate-500 font-mono">{selectedInvoice.buyerDetails?.phone || selectedOrder?.customerMobile}</p>
                  {(selectedInvoice.buyerDetails?.gstNumber || selectedOrder?.buyerGstNumber) && (
                    <p className="text-slate-500 font-mono">GSTIN: {selectedInvoice.buyerDetails?.gstNumber || selectedOrder?.buyerGstNumber}</p>
                  )}
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-0.5">
                  <p className="text-[10px] uppercase font-bold text-slate-400">Payment</p>
                  <p className="text-slate-700">Mode: <strong>{selectedInvoice.paymentMode}</strong></p>
                  <p className="text-slate-700">Status: <strong>{selectedInvoice.paymentStatus}</strong></p>
                  {(selectedInvoice.paymentReference || selectedOrder?.utrNumber) && (
                    <p className="text-slate-700">UTR / Ref: <strong className="font-mono">{selectedInvoice.paymentReference || selectedOrder?.utrNumber}</strong></p>
                  )}
                  <p className="text-slate-700">Delivery: <strong>{selectedInvoice.deliveryMode || selectedOrder?.deliveryMode || '-'}</strong></p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border border-slate-200 min-w-[440px]">
                  <thead className="bg-slate-50 font-bold border-b">
                    <tr>
                      <th className="p-2.5 text-center w-12">S.No</th>
                      <th className="p-2.5">Produce Item</th>
                      <th className="p-2.5">Quantity</th>
                      <th className="p-2.5">Price</th>
                      <th className="p-2.5 text-right">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {(selectedInvoice.items || []).map((item, idx) => {
                      const price = Number(item.unitPrice || item.price || 0);
                      const qty = Number(item.quantity) || 1;
                      const subtotal = Number(item.subtotal ?? item.total ?? (price * qty));
                      return (
                        <tr key={idx}>
                          <td className="p-2.5 text-center w-12 text-slate-400 font-semibold">{idx + 1}</td>
                          <td className="p-2.5 font-bold">{item.productName || item.name || 'Pure Agricultural Produce'}</td>
                          <td className="p-2.5">{qty} {item.unit || 'KG'}</td>
                          <td className="p-2.5">{money(price)}</td>
                          <td className="p-2.5 text-right font-bold">{money(subtotal)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Items Subtotal:</span>
                  <span className="font-semibold">{money(selectedInvoice.subtotal)}</span>
                </div>
                {Number(selectedInvoice.discountAmount) > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span>Discount:</span>
                    <span className="font-semibold">-{money(selectedInvoice.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Charges:</span>
                  <span className="font-semibold">{money(selectedInvoice.deliveryCharge)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>
                    GST ({selectedInvoice.gstRate || 0}%)
                    {Number(selectedInvoice.gstAmount) > 0 ? ` = CGST ${money(selectedInvoice.cgst)} + SGST ${money(selectedInvoice.sgst)}` : ''}:
                  </span>
                  <span className="font-semibold">{money(selectedInvoice.gstAmount)}</span>
                </div>
                <div className="flex justify-end pt-2 border-t border-slate-200">
                  <span className="text-base font-extrabold text-emerald-950">
                    Grand Total: {money(selectedInvoice.grandTotal)}
                  </span>
                </div>
              </div>

              <p className="text-[10px] text-slate-400 text-center pt-2 border-t border-slate-100">
                {isProforma(selectedInvoice)
                  ? 'This is a proforma invoice, not a GST tax invoice.'
                  : 'Computer-generated Tax Invoice issued by the FPO after payment verification.'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Truck,
  CheckCircle2,
  FileText,
  AlertTriangle,
  Clock,
  MapPin,
  Camera,
  Hourglass,
  XCircle,
  ShieldCheck
} from 'lucide-react';
import { useBuyer } from '../../context/BuyerContext';
import { UpiPaymentPanel } from '../../components/payment/UpiPaymentPanel';

export const OrderDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { orders, complaints = [], invoices = [], fpo, resubmitPaymentProof } = useBuyer();
  const [showReupload, setShowReupload] = useState(false);

  const order = orders.find(o => o.id === id);
  const linkedComplaints = complaints.filter(c => c.orderId === id);
  const invoice = invoices.find(i => i.orderId === id || i.id === order?.invoiceId);

  if (!order) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center">
        <p className="font-bold text-slate-700">Order not found.</p>
        <Link to="/buyer/orders" className="text-xs text-emerald-700 font-bold mt-2 inline-block">
          Return to Orders
        </Link>
      </div>
    );
  }

  const buyerName = order.buyer?.name || order.buyerName || order.customerName || 'Customer';
  const buyerPhone = order.buyer?.phone || order.buyerPhone || order.customerMobile || '';
  const deliveryAddressStr = typeof order.deliveryAddress === 'string'
    ? order.deliveryAddress
    : (order.deliveryAddress?.addressLine1 ? `${order.deliveryAddress.addressLine1}, ${order.deliveryAddress.city}, ${order.deliveryAddress.state || 'TN'}` : (order.buyer?.address || 'Self Pickup'));
  const grandTotal = order.grandTotal || order.totalAmount || order.total || 0;
  const subtotal = order.itemsSubtotal || order.subtotal || grandTotal;
  const deliveryCharge = order.deliveryCharges || order.deliveryFee || 0;
  const currentStatus = order.orderStatus || order.status || 'Pending';
  const isUpiOrder = Boolean(order.paymentProofUrl || order.utrNumber);
  const awaitingVerification = order.paymentStatus === 'Payment Submitted - To Verify';
  const paymentRejected = order.paymentStatus === 'Payment Rejected';
  const usedUtrs = orders.filter(o => o.id !== order.id).map(o => o.utrNumber).filter(Boolean);

  const handleReupload = (proof) => {
    resubmitPaymentProof(order.id, proof);
    setShowReupload(false);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
      <Link
        to="/buyer/orders"
        className="text-xs font-semibold text-slate-500 hover:text-emerald-700 flex items-center space-x-1.5 transition"
      >
        <ArrowLeft size={14} />
        <span>Back to Orders List</span>
      </Link>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <h1 className="text-xl sm:text-2xl font-bold font-mono text-slate-900">{order.id}</h1>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
              currentStatus === 'Delivered'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : (currentStatus === 'DC Generated' || currentStatus === 'Order Fulfilled') || currentStatus === 'Dispatched'
                ? 'bg-purple-50 text-purple-800 border border-purple-200'
                : 'bg-blue-50 text-blue-800 border border-blue-200'
            }`}>
              {currentStatus}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Placed on {new Date(order.date || order.createdAt).toLocaleString()} • {order.scenario}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {invoice ? (
            <Link
              to={`/buyer/invoices?invoice=${invoice.id}`}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl transition flex items-center space-x-1"
            >
              <FileText size={14} />
              <span>{invoice.invoiceType === 'Proforma Invoice' ? 'Proforma Invoice' : 'View Tax Invoice'}</span>
            </Link>
          ) : (
            <span className="px-3 py-1.5 bg-slate-100 text-slate-500 text-xs font-bold rounded-xl flex items-center space-x-1" title="Invoice is generated after the agent verifies your payment">
              <FileText size={14} />
              <span>Invoice after payment verification</span>
            </span>
          )}
          <Link
            to={`/buyer/complaints?orderId=${order.id}`}
            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold rounded-xl transition flex items-center space-x-1"
          >
            <AlertTriangle size={14} />
            <span>Report Issue (F15/F25)</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Items & Fulfillment Tracking */}
        <div className="lg:col-span-2 space-y-6">
          {/* UPI Payment Verification (Courier Delivery / Agent QR) */}
          {isUpiOrder && (
            <div className={`p-4 sm:p-6 rounded-3xl border shadow-sm space-y-4 ${
              paymentRejected ? 'bg-rose-50/40 border-rose-200' : awaitingVerification ? 'bg-amber-50/40 border-amber-200' : 'bg-emerald-50/40 border-emerald-200'
            }`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                  {paymentRejected ? <XCircle size={15} className="text-rose-600" /> : awaitingVerification ? <Hourglass size={15} className="text-amber-600" /> : <ShieldCheck size={15} className="text-emerald-700" />}
                  <span>UPI Payment Verification</span>
                </h2>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  paymentRejected ? 'bg-rose-100 text-rose-800 border-rose-200' : awaitingVerification ? 'bg-amber-100 text-amber-800 border-amber-200' : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                }`}>
                  {paymentRejected ? 'Rejected - Re-upload Required' : awaitingVerification ? 'Awaiting Agent Verification' : 'Verified'}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 text-xs">
                {order.paymentProofUrl && (
                  <a href={order.paymentProofUrl} target="_blank" rel="noopener noreferrer" className="shrink-0">
                    <img src={order.paymentProofUrl} alt="Payment screenshot" className="w-24 h-24 rounded-xl object-cover border border-slate-200" />
                  </a>
                )}
                <div className="space-y-1.5 flex-1">
                  <p className="text-slate-600">UTR / UPI Ref: <strong className="font-mono text-slate-900">{order.utrNumber || order.paymentReference || '-'}</strong></p>
                  <p className="text-slate-600">Amount: <strong className="text-slate-900">₹{grandTotal.toLocaleString('en-IN')}</strong> • Paid to: <strong className="font-mono">{fpo?.upiId || 'FPO Agent UPI'}</strong></p>
                  {order.paymentSubmittedAt && (
                    <p className="text-slate-500 text-[11px]">Submitted: {new Date(order.paymentSubmittedAt).toLocaleString()}</p>
                  )}
                  {awaitingVerification && (
                    <p className="text-amber-800 font-semibold">The FPO agent is checking your payment against the bank statement. Your Tax Invoice will appear here once verified.</p>
                  )}
                  {paymentRejected && (
                    <p className="text-rose-800 font-semibold">Reason: {order.paymentRejectionReason || 'Payment could not be verified.'}</p>
                  )}
                  {!awaitingVerification && !paymentRejected && (
                    <p className="text-emerald-800 font-semibold">
                      Payment verified{order.paymentVerifiedAt ? ` on ${new Date(order.paymentVerifiedAt).toLocaleString()}` : ''}.
                      {invoice && <> Tax Invoice <span className="font-mono">{invoice.invoiceNumber}</span> generated.</>}
                    </p>
                  )}
                  {invoice && invoice.invoiceType !== 'Proforma Invoice' && (
                    <Link to={`/buyer/invoices?invoice=${invoice.id}`} className="inline-flex items-center gap-1 mt-1 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg">
                      <FileText size={13} /> View / Download Tax Invoice
                    </Link>
                  )}
                </div>
              </div>

              {paymentRejected && !showReupload && (
                <button
                  type="button"
                  onClick={() => setShowReupload(true)}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition"
                >
                  Re-upload Payment Screenshot & UTR
                </button>
              )}
              {paymentRejected && showReupload && (
                <div className="pt-3 border-t border-rose-200">
                  <UpiPaymentPanel
                    fpo={fpo}
                    amount={grandTotal}
                    referenceNote={`Velaan Bay order ${order.id}`}
                    usedUtrs={usedUtrs}
                    submitLabel="Re-submit for Verification"
                    onSubmit={handleReupload}
                    onCancel={() => setShowReupload(false)}
                  />
                </div>
              )}
            </div>
          )}

          {/* Order Items */}
          <div className="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Ordered Farm Produce
            </h2>
            <div className="divide-y divide-slate-100">
              {(order.items || []).map((item, idx) => {
                const itemName = (item.productName && item.productName !== 'Produce Item')
                  ? item.productName
                  : (item.name && item.name !== 'Produce Item' ? item.name : 'Pure Agricultural Produce');
                const qty = Number(item.quantity) || 1;
                const unit = item.unit || 'KG';
                let itemPrice = Number(item.unitPrice ?? item.price ?? 0);
                if (!itemPrice || isNaN(itemPrice)) {
                  itemPrice = Number(item.subtotal && qty ? item.subtotal / qty : (item.total && qty ? item.total / qty : 100));
                }
                const lineTotal = Number(item.subtotal ?? item.total ?? (itemPrice * qty));
                return (
                  <div key={idx} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">{itemName}</h3>
                      <p className="text-slate-500 text-[11px] mt-0.5">
                        {qty} {unit} × ₹{itemPrice.toLocaleString()} • Scenario: {item.scenario || order.scenario || 'A'}
                      </p>
                    </div>
                    <span className="font-bold text-slate-900 text-sm">
                      ₹{lineTotal.toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-200 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Items Subtotal:</span>
                <span className="font-semibold text-slate-800">₹{subtotal.toLocaleString()}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-rose-600 font-semibold">
                  <span>Coupon Discount ({order.couponCode || 'Promo'}):</span>
                  <span>-₹{Number(order.discountAmount).toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Delivery Charge ({order.deliveryMode || order.deliveryType || 'Standard'}):</span>
                <span className="font-semibold text-slate-800">₹{deliveryCharge.toLocaleString()}</span>
              </div>
              {order.courierDetails && (
                <div className="text-[11px] text-slate-500 bg-slate-50 border border-slate-100 rounded-lg px-2 py-1.5 space-y-0.5">
                  <p className="font-semibold text-slate-700">
                    {order.courierDetails.serviceLabel} · {order.courierDetails.zoneLabel} · {(order.courierDetails.chargeableWeightGrams / 1000).toFixed(2)} kg ({order.courierDetails.slabLabel})
                  </p>
                  <p>
                    PIN {order.courierDetails.originPincode} → {order.courierDetails.destPincode || '—'} · Tariff ₹{order.courierDetails.tariffAmount}
                    {order.courierDetails.gstAmount > 0 && ` + GST ₹${order.courierDetails.gstAmount}`}
                  </p>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Applicable GST ({order.gstRate || 0}%):</span>
                <span className="font-semibold text-slate-800">₹{(order.gstAmount || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
                <span>Grand Total:</span>
                <span className="text-emerald-950">₹{grandTotal.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Fulfilment Timeline (F11/F12/F23) */}
          <div className="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
              <Clock size={15} />
              <span>FPO Fulfilment Progress</span>
            </h2>

            <div className="space-y-4 pl-3 border-l-2 border-emerald-600/30 text-xs mt-3">
              <div className="relative pl-4">
                <span className="absolute -left-[23px] top-1 w-2.5 h-2.5 rounded-full bg-emerald-600 ring-4 ring-white" />
                <p className="font-bold text-slate-900">Order Placed & Stock Locked</p>
                <p className="text-[11px] text-slate-400 mt-0.5">{new Date(order.date || order.createdAt).toLocaleString()}</p>
                <p className="text-slate-500 mt-1">
                  Produce stock locked at origin to prevent double booking.
                </p>
              </div>

              <div className="relative pl-4">
                <span className={`absolute -left-[23px] top-1 w-2.5 h-2.5 rounded-full ${order.paymentStatus === 'Paid' ? 'bg-emerald-600' : paymentRejected ? 'bg-rose-500' : 'bg-amber-500'} ring-4 ring-white`} />
                <p className="font-bold text-slate-900">Payment Status: {order.paymentStatus || 'Paid'}</p>
                <p className="text-slate-500 mt-0.5">Mode: {order.paymentMode} {order.paymentReference ? `(${order.paymentReference})` : ''}</p>
              </div>

              {invoice && invoice.invoiceType !== 'Proforma Invoice' && (
                <div className="relative pl-4">
                  <span className="absolute -left-[23px] top-1 w-2.5 h-2.5 rounded-full bg-emerald-600 ring-4 ring-white" />
                  <p className="font-bold text-slate-900">Tax Invoice Generated ({invoice.invoiceNumber})</p>
                  <p className="text-slate-500 mt-0.5">Issued on {invoice.date} after payment verification.</p>
                </div>
              )}

              {(order.deliveryChallanId || (currentStatus === 'DC Generated' || currentStatus === 'Order Fulfilled') || currentStatus === 'Dispatched' || currentStatus === 'Delivered') && (
                <div className="relative pl-4">
                  <span className="absolute -left-[23px] top-1 w-2.5 h-2.5 rounded-full bg-purple-600 ring-4 ring-white" />
                  <p className="font-bold text-slate-900">Delivery Challan Issued ({order.deliveryDetails?.challanNumber || order.deliveryChallanId || 'DC Generated'})</p>
                  <p className="text-slate-500 mt-0.5">
                    Vehicle: <strong>{order.deliveryDetails?.vehicleNumber || 'TN-38-BZ-4102'}</strong> • Driver: <strong>{order.deliveryDetails?.driverName || 'S. Murugan'}</strong> ({order.deliveryDetails?.driverPhone || '+91 96299 55667'})
                  </p>
                </div>
              )}

              {currentStatus === 'Delivered' && (
                <div className="relative pl-4">
                  <span className="absolute -left-[23px] top-1 w-2.5 h-2.5 rounded-full bg-emerald-600 ring-4 ring-white" />
                  <p className="font-bold text-emerald-900">Delivered & Completed</p>
                  <p className="text-slate-500 mt-0.5">Goods successfully verified and received. Official tax invoice generated.</p>
                </div>
              )}
            </div>
          </div>

          {/* Recorded Complaint & Governance Status (F15 / F25) */}
          {linkedComplaints.length > 0 && (
            <div className="bg-white p-6 rounded-3xl border border-rose-200 shadow-xs space-y-3">
              <h2 className="text-xs font-bold text-rose-900 uppercase tracking-wider flex items-center space-x-1.5">
                <AlertTriangle size={15} className="text-rose-600" />
                <span>Complaint Investigation & Action Status (F15 / F25)</span>
              </h2>
              <div className="space-y-2 text-xs">
                {linkedComplaints.map(comp => (
                  <div key={comp.id} className="p-3 bg-rose-50/60 rounded-2xl border border-rose-100 space-y-1">
                    <div className="flex justify-between">
                      <span className="font-mono font-bold text-slate-900">{comp.id}</span>
                      <span className="px-2 py-0.5 rounded-full bg-white text-rose-800 font-bold text-[10px] border border-rose-200">
                        {comp.status}
                      </span>
                    </div>
                    <p className="font-semibold text-rose-900">{comp.category}</p>
                    <p className="text-slate-600">Resolution Outcome: <strong>{comp.outcome || 'Pending Review'}</strong></p>
                    {comp.tagActionTaken && (
                      <p className="text-[11px] text-rose-700 font-semibold">Governance: {comp.tagActionTaken}</p>
                    )}
                    {comp.investigationNotes && (
                      <p className="text-[11px] text-slate-500">FPO Remarks: {comp.investigationNotes}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Delivery Information */}
        <div className="space-y-6">
          <div className="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3 text-xs">
            <h2 className="font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
              <MapPin size={15} className="text-emerald-700" />
              <span>Live Delivery & Dispatch</span>
            </h2>
            <div className="space-y-2 text-slate-600">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Recipient</span>
                <p className="font-bold text-slate-900">{buyerName}</p>
                <p className="font-mono text-slate-500">{buyerPhone}</p>
              </div>

              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Destination / Address</span>
                <p>{deliveryAddressStr}</p>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Delivery Method</span>
                <span className="text-emerald-800 font-bold block">{order.deliveryMode || order.deliveryType || 'FPO Logistics'}</span>
                {(order.deliveryMode?.includes('Pickup') || order.deliveryType?.includes('Pickup')) && (
                  <span className="inline-block mt-1 px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded text-[10px]">
                    ✓ ₹0 Farm Pickup Applied
                  </span>
                )}
              </div>

              {(order.deliveryDetails || order.deliveryChallanId) && (
                <div className="pt-2 border-t border-slate-100 space-y-1 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-purple-700 block">Assigned Transport</span>
                  <p className="font-semibold text-slate-800">Vehicle: {order.deliveryDetails?.vehicleNumber || 'TN-38-BZ-4102'}</p>
                  <p className="text-slate-600">Driver: {order.deliveryDetails?.driverName || 'S. Murugan'}</p>
                  <p className="font-mono text-slate-500 text-[11px]">{order.deliveryDetails?.driverPhone || '+91 96299 55667'}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

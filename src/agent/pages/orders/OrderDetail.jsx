import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CreditCard,
  ShoppingCart,
  User,
  MapPin,
  Truck,
  Clock,
  CheckCircle2,
  XCircle,
  Printer,
  AlertTriangle,
  TrendingUp,
  Check,
  Send,
  MessageSquare,
  Lock,
  Unlock,
  PhoneCall
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../../components/common/Modal';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { CommsDispatchModal } from '../../components/common/CommsDispatchModal';
import { CommSendButton, useCommLookup, useCommViewer } from '../../components/common/CommDetailModal';
import { resolveProduceImage } from '../../../shared/utils/produceImageResolver';
import { getOrderDisplayStatus } from '../../../shared/utils/supplierPayables';
import { buildDeliveryChallanMessage, buildSellerCourierDispatchMessage } from '../../../shared/utils/communicationService';

export const OrderDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    orders,
    verifyPayment,
    cancelOrder,
    confirmOrder,
    toggleOrderStockLock,
    generateDeliveryChallan,
    shareDeliveryChallan,
    markOrderDelivered,
    products,
    suppliers = [],
    deliveries,
    invoices,
    complaints,
    fpo
  } = useApp();
  const findSent = useCommLookup();
  const commViewer = useCommViewer();

  // Active Order & Linked Records
  const order = orders.find(o => o.id === id);
  const deliveryChallan = deliveries.find(d => d.orderId === id || d.id === order?.deliveryChallanId);
  const taxInvoice = invoices.find(i => i.orderId === id || i.id === order?.invoiceId);
  const linkedComplaints = complaints.filter(c => c.orderId === id);

  // Modal States
  const [isDcModalOpen, setIsDcModalOpen] = useState(false);
  const [isDcPrintModalOpen, setIsDcPrintModalOpen] = useState(false);
  const [isInvoicePrintModalOpen, setIsInvoicePrintModalOpen] = useState(false);
  const [showAllActivity, setShowAllActivity] = useState(false);
  const [isProofOpen, setIsProofOpen] = useState(false);
  // In-app confirmations: 'verify' | 'reject' | 'cancel' | null
  const [confirmAction, setConfirmAction] = useState(null);

  // Comms modal for SMS / WhatsApp DC Sharing
  const [commsConfig, setCommsConfig] = useState({
    isOpen: false,
    title: '',
    subtitle: '',
    recipientName: '',
    recipientPhone: '',
    recipientRole: 'Buyer',
    defaultMessage: '',
    dcId: '',
    entityId: ''
  });

  const openShareDcModal = (targetRole, dcObj = deliveryChallan) => {
    if (!order) return;
    const item = order.items?.[0] || {};
    const matchedSupplier = suppliers.find(
      s => s.id === item.supplierId || s.name === item.supplierName || s.name === item.sellerName
    );
    const isSupplier = targetRole === 'supplier';
    const recipientName = isSupplier
      ? (matchedSupplier?.name || item.supplierName || item.sellerName || 'Supplier')
      : (order.buyer?.name || order.customerName || 'Buyer');
    const recipientPhone = isSupplier
      ? (matchedSupplier?.mobile || '+91 94431 82740')
      : (order.buyer?.phone || order.customerMobile || '+91 98433 12901');

    setCommsConfig({
      isOpen: true,
      title: isSupplier
        ? 'F12: Share Delivery Challan with Supplier (SMS / WhatsApp)'
        : 'F12: Send Delivery Challan to Buyer (SMS / WhatsApp)',
      subtitle: `${dcObj?.challanNumber || order.id} • Delivery Mode: ${dcObj?.deliveryMethod || order.deliveryMode}`,
      recipientName,
      recipientPhone,
      recipientRole: isSupplier ? 'Supplier' : 'Buyer',
      defaultMessage: buildDeliveryChallanMessage({
        dc: dcObj,
        order,
        targetRole,
        supplier: matchedSupplier,
        fpoName: fpo?.shortTitle || fpo?.name
      }),
      dcId: dcObj?.id || order.deliveryChallanId,
      entityId: dcObj?.challanNumber || order.id
    });
  };

  // Delivery Challan Form State
  const [dcForm, setDcForm] = useState({
    vehicleNumber: deliveryChallan?.vehicleNumber || 'TN-38-BZ-4102',
    driverName: deliveryChallan?.driverName || 'S. Murugan (FPO Logistics)',
    driverPhone: deliveryChallan?.driverPhone || '+91 96299 55667',
    deliveryMethod: order?.deliveryMode || 'FPO Fleet Dispatch',
    notes: 'Direct farm dispatch with temperature & moisture protection.'
  });

  if (!order) {
    return (
      <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
        <p className="text-slate-500 font-semibold">Order not found.</p>
        <button
          onClick={() => navigate('/agent/orders')}
          className="mt-3 px-4 py-2 bg-emerald-700 text-white text-xs font-semibold rounded-xl"
        >
          Back to Orders
        </button>
      </div>
    );
  }

  // Financial Calculations & Flow F14 / F24 Commercial Model Breakdown
  let grossSupplierPayout = 0;
  let totalFpoCommission = 0;

  (order.items || []).forEach(item => {
    const matchedProd = (products || []).find(p => p.id === (item.productId || item.id)) || {};
    const qty = Number(item.quantity) || 1;
    let unitPrice = Number(item.unitPrice ?? item.price ?? matchedProd.salesPrice ?? matchedProd.price ?? 100);
    let supplierRate = Number(item.supplierPrice ?? matchedProd.supplierPrice ?? matchedProd.purchasePrice ?? (unitPrice * 0.8));
    
    grossSupplierPayout += supplierRate * qty;
    totalFpoCommission += (unitPrice - supplierRate) * qty;
  });

  const handleIssueDcSubmit = (e) => {
    e.preventDefault();
    const res = generateDeliveryChallan(order.id, {
      vehicleNumber: dcForm.vehicleNumber,
      driverName: dcForm.driverName,
      driverPhone: dcForm.driverPhone,
      deliveryMethod: dcForm.deliveryMethod,
      notes: dcForm.notes
    });
    setIsDcModalOpen(false);
    // Automatically prompt DC share according to delivery mode!
    if (res?.dc) {
      const m = (dcForm.deliveryMethod || '').toLowerCase();
      const target = m.includes('supplier') && !m.includes('pickup') ? 'supplier' : 'buyer';
      openShareDcModal(target, res.dc);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleRejectPayment = () => setConfirmAction('reject');
  const handleVerifyPayment = () => setConfirmAction('verify');

  const orderAmount = `₹${Number(order.grandTotal || order.total || 0).toLocaleString('en-IN')}`;
  const orderUtr = order.utrNumber || order.transactionId || order.paymentReference || '';
  const fmtDateTime = (v) => (v ? new Date(v).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '-');
  const activity = [...(order.timeline || [{ status: 'Order Created', time: order.date, note: 'Order placed by buyer' }])].reverse();
  const orderBuyer = order.buyer?.name || order.buyerName || order.customerName || 'Buyer';
  const paymentDetails = [
    { label: 'Buyer', value: orderBuyer },
    { label: 'Amount', value: orderAmount },
    { label: 'UTR / Transaction ID', value: orderUtr || 'Not provided' },
    { label: 'Payment Mode', value: order.paymentMode || order.paymentMethod || 'UPI' }
  ];

  // ---- Display helpers ----
  const money = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`;
  const card = 'bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col';
  const cardTitle = 'text-sm font-bold text-slate-800 flex items-center gap-2';

  const status = order.orderStatus;
  const isClosed = status === 'Delivered' || status === 'Cancelled';
  const isScenarioA = order.scenario === 'Scenario A';
  const canToggleLock = !order.stockReduced && !isClosed;
  const deliveryMode = order.deliveryMode || order.deliveryType || 'Courier Delivery';
  const isPickup = deliveryMode.toLowerCase().includes('pickup');
  const buyerPhone = order.buyer?.phone || order.customerMobile || '';

  const firstItem = order.items?.[0] || {};
  const seller = suppliers.find(
    s => s.id === firstItem.supplierId || s.name === firstItem.supplierName || s.name === firstItem.sellerName
  );
  const sellerName = seller?.name || firstItem.supplierName || firstItem.sellerName || 'Member Farmer';
  const sellerPhone = seller?.mobile || '+91 94432 77101';

  const displayStatus = getOrderDisplayStatus(order, suppliers);
  const orderStatusClass =
    displayStatus.inTransit ? 'bg-sky-50 text-sky-800 border-sky-200'
    : status === 'Delivered' ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
    : status === 'Cancelled' ? 'bg-rose-50 text-rose-800 border-rose-200'
    : status === 'Order Fulfilled' ? 'bg-purple-50 text-purple-800 border-purple-200'
    : 'bg-sky-50 text-sky-800 border-sky-200';
  const paymentStatusClass =
    order.paymentStatus === 'Paid' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : order.paymentStatus === 'Payment Rejected' ? 'bg-rose-50 text-rose-700 border-rose-200'
    : 'bg-amber-50 text-amber-800 border-amber-200';

  // ---- Progress tracker ----
  const isPaid = ['Paid', 'Credit Approved - Due Net 30'].includes(order.paymentStatus) ||
    ['Payment Verified', 'Order Fulfilled', 'Delivered'].includes(status);
  const steps = [
    { label: 'Placed', done: true },
    { label: 'Paid', done: isPaid },
    { label: 'Confirmed', done: ['Confirmed', 'Payment Verified', 'Order Fulfilled', 'Delivered'].includes(status) },
    { label: 'Dispatched', done: ['Order Fulfilled', 'Delivered'].includes(status) || Boolean(order.deliveryChallanId) },
    { label: 'Delivered', done: status === 'Delivered' }
  ];
  const currentStep = steps.findIndex(s => !s.done);

  // ---- The single next action for this order ----
  const primaryBtn = 'px-4 py-2 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5';
  const nextStep = (() => {
    if (isClosed) return null;
    if (order.paymentStatus === 'Payment Submitted - To Verify') {
      return {
        text: 'Check the buyer\'s payment proof against the bank statement.',
        actions: (
          <>
            <button onClick={handleRejectPayment} className="px-3 py-2 border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 font-bold text-xs rounded-xl transition">
              Reject
            </button>
            <button onClick={handleVerifyPayment} className={`${primaryBtn} bg-emerald-700 hover:bg-emerald-800`}>
              <CheckCircle2 size={14} /> Verify Payment
            </button>
          </>
        )
      };
    }
    if (order.paymentStatus === 'Payment Rejected') {
      return { text: 'Payment was rejected. Waiting for the buyer to upload new proof.' };
    }
    if (status === 'Pending') {
      return {
        text: 'Confirm the order to reserve the produce.',
        actions: (
          <button onClick={() => confirmOrder(order.id)} className={`${primaryBtn} bg-blue-600 hover:bg-blue-700`}>
            <CheckCircle2 size={14} /> Confirm Order
          </button>
        )
      };
    }
    if (status === 'Confirmed' || status === 'Payment Verified') {
      return {
        text: 'Issue the delivery challan to dispatch the order.',
        actions: (
          <button onClick={() => setIsDcModalOpen(true)} className={`${primaryBtn} bg-purple-700 hover:bg-purple-800`}>
            <Truck size={14} /> Issue Delivery Challan
          </button>
        )
      };
    }
    if (status === 'Order Fulfilled') {
      // Scenario A: read-only. Each supplier's delivery is confirmed on Invoices & Payouts.
      if (displayStatus.isSupplierRouted) {
        return {
          text: 'In transit from the supplier. Delivery is confirmed per supplier on Invoices & Payouts.',
          actions: (
            <span className="px-3 py-2 bg-sky-50 text-sky-800 border border-sky-200 font-bold text-xs rounded-xl inline-flex items-center gap-1.5 cursor-default">
              <Truck size={14} /> {displayStatus.label}
            </span>
          )
        };
      }
      return {
        text: 'Mark the order delivered once the buyer receives it.',
        actions: (
          <button onClick={() => markOrderDelivered(order.id)} className={`${primaryBtn} bg-emerald-700 hover:bg-emerald-800`}>
            <CheckCircle2 size={14} /> Mark as Delivered
          </button>
        )
      };
    }
    return null;
  })();

  return (
    <div className="space-y-6">
      <ConfirmModal
        isOpen={confirmAction === 'verify'}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => {
          verifyPayment(order.id, true);
          setConfirmAction(null);
        }}
        tone="success"
        title="Verify Payment"
        subtitle={order.id}
        message={<>Confirm <strong className="text-slate-900">{orderAmount}</strong> has been received in the FPO account?</>}
        details={paymentDetails}
        note="Check the UTR against the bank statement. On confirm, the GST Tax Invoice is generated and shared with the buyer."
        confirmLabel="Yes, Payment Received"
      />
      <ConfirmModal
        isOpen={confirmAction === 'reject'}
        onClose={() => setConfirmAction(null)}
        onConfirm={(reason) => {
          verifyPayment(order.id, false, reason);
          setConfirmAction(null);
        }}
        tone="danger"
        title="Reject Payment"
        subtitle={order.id}
        message={<>Reject the UPI payment of <strong className="text-slate-900">{orderAmount}</strong>?</>}
        details={paymentDetails}
        input={{
          label: 'Reason (shown to the buyer, who can re-upload proof)',
          placeholder: 'e.g. UTR not found in bank statement / amount mismatch',
          defaultValue: 'UTR not found in bank statement / amount mismatch.',
          required: true
        }}
        confirmLabel="Reject Payment"
      />
      <ConfirmModal
        isOpen={confirmAction === 'cancel'}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => {
          cancelOrder(order.id);
          setConfirmAction(null);
        }}
        tone="danger"
        title="Cancel Order"
        subtitle={order.id}
        message={<>Cancel order <strong className="text-slate-900">{order.id}</strong>?</>}
        details={[
          { label: 'Buyer', value: orderBuyer },
          { label: 'Order Value', value: orderAmount },
          { label: 'Status', value: order.orderStatus }
        ]}
        note="Locked stock is released back to the available pool. This cannot be undone."
        confirmLabel="Yes, Cancel Order"
        cancelLabel="Keep Order"
      />
      {/* Header: order summary, progress and the one next action */}
      <div>
        <button
          onClick={() => navigate('/agent/orders')}
          className="text-xs font-semibold text-slate-500 hover:text-emerald-700 flex items-center gap-1.5 mb-2 transition"
        >
          <ArrowLeft size={14} />
          <span>Back to Orders</span>
        </button>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs">
          <div className="p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight font-mono">{order.id}</h1>
                <span className={`px-2.5 py-0.5 rounded-full border text-xs font-bold ${orderStatusClass}`}>
                  {displayStatus.label}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full border text-xs font-semibold ${paymentStatusClass}`}>
                  Payment: {order.paymentStatus || 'Pending'}
                </span>
              </div>
              <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>{fmtDateTime(order.date)}</span>
                <span className="text-slate-300">|</span>
                <span className="font-semibold text-slate-700">{orderBuyer}</span>
                <span className="text-slate-300">|</span>
                <span>{deliveryMode}</span>
                <span className="text-slate-300">|</span>
                <span className="font-bold text-slate-900">{orderAmount}</span>
              </p>
            </div>

            {/* Secondary actions */}
            <div className="flex flex-wrap items-center gap-2">
              {canToggleLock && (
                <button
                  type="button"
                  onClick={() => toggleOrderStockLock(order.id)}
                  className={`px-3 py-2 text-xs font-semibold rounded-xl border transition flex items-center gap-1.5 ${
                    order.stockLocked
                      ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      : 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                  }`}
                  title={order.stockLocked ? 'Stock is reserved for this order. Click to release it.' : 'Reserve stock for this order'}
                >
                  {order.stockLocked ? <Lock size={14} /> : <Unlock size={14} />}
                  <span>{order.stockLocked ? 'Stock Locked' : 'Lock Stock'}</span>
                </button>
              )}
              {order.deliveryChallanId && (
                <button
                  onClick={() => setIsDcPrintModalOpen(true)}
                  className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl transition flex items-center gap-1.5"
                >
                  <Truck size={14} />
                  <span>Print DC</span>
                </button>
              )}
              {order.invoiceId && (
                <button
                  onClick={() => setIsInvoicePrintModalOpen(true)}
                  className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl transition flex items-center gap-1.5"
                >
                  <Printer size={14} />
                  <span>Print Invoice</span>
                </button>
              )}
              {!isClosed && (
                <button
                  onClick={() => setConfirmAction('cancel')}
                  className="px-3 py-2 text-rose-700 hover:bg-rose-50 text-xs font-semibold rounded-xl transition flex items-center gap-1"
                  title="Cancel order and release reserved stock"
                >
                  <XCircle size={14} />
                  <span>Cancel Order</span>
                </button>
              )}
            </div>
          </div>

          {/* Progress tracker */}
          {order.orderStatus !== 'Cancelled' && (
            <div className="px-5 pb-4">
              <ol className="flex items-center">
                {steps.map((step, idx) => {
                  const isCurrent = idx === currentStep;
                  return (
                    <li key={step.label} className={`flex items-center ${idx < steps.length - 1 ? 'flex-1' : ''}`}>
                      <div className="flex flex-col items-center gap-1 min-w-[64px]">
                        <span className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold border-2 ${
                          step.done
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : isCurrent
                            ? 'bg-white border-amber-500 text-amber-600'
                            : 'bg-white border-slate-200 text-slate-400'
                        }`}>
                          {step.done ? <Check size={14} /> : idx + 1}
                        </span>
                        <span className={`text-[11px] text-center whitespace-nowrap ${
                          step.done ? 'text-emerald-800 font-semibold' : isCurrent ? 'text-amber-700 font-bold' : 'text-slate-400'
                        }`}>
                          {step.label}
                        </span>
                      </div>
                      {idx < steps.length - 1 && (
                        <div className={`flex-1 h-0.5 mx-1 mb-5 ${step.done ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {/* Next step */}
          {nextStep && (
            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/70 rounded-b-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-slate-700">
                <span className="font-bold text-slate-900">Next step: </span>
                {nextStep.text}
              </p>
              {nextStep.actions && <div className="flex items-center gap-2">{nextStep.actions}</div>}
            </div>
          )}
        </div>
      </div>

      {/* Quality complaints */}
      {linkedComplaints.length > 0 && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-900">
          <div className="flex items-start gap-2.5">
            <AlertTriangle size={18} className="text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">
                {linkedComplaints.length === 1 ? '1 quality complaint' : `${linkedComplaints.length} quality complaints`} on this order
              </p>
              {linkedComplaints.map(comp => (
                <p key={comp.id} className="text-rose-800">
                  <span className="font-mono font-semibold">{comp.id}</span> · {comp.category} · <strong>{comp.status}</strong>
                  {comp.outcome && comp.outcome !== 'Pending' ? ` · ${comp.outcome}` : ''}
                </p>
              ))}
            </div>
          </div>
          <button
            onClick={() => navigate('/agent/complaints')}
            className="px-3 py-1.5 bg-rose-700 text-white font-bold rounded-xl hover:bg-rose-800 transition shrink-0"
          >
            Open Complaints
          </button>
        </div>
      )}

      {/* Summary cards: who, payment, delivery */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
          {/* Buyer */}
          <section className={card}>
            <h2 className={`${cardTitle} mb-3`}>
              <User size={15} className="text-emerald-700" />
              Buyer
            </h2>
            <div className="space-y-2 text-xs">
              <p className="font-bold text-slate-900 text-sm">{orderBuyer}</p>
              {buyerPhone && (
                <a href={`tel:${buyerPhone.replace(/\s+/g, '')}`} className="flex items-center gap-2 text-slate-700 hover:text-emerald-700">
                  <PhoneCall size={13} className="text-slate-400" />
                  <span className="font-mono">{buyerPhone}</span>
                </a>
              )}
              {(order.buyer?.email || order.customerEmail) && (
                <p className="flex items-center gap-2 text-slate-700 break-all">
                  <Send size={13} className="text-slate-400 shrink-0" />
                  {order.buyer?.email || order.customerEmail}
                </p>
              )}
              {order.buyer?.address && (
                <p className="flex items-start gap-2 text-slate-700 leading-relaxed">
                  <MapPin size={13} className="text-slate-400 shrink-0 mt-0.5" />
                  <span>
                    {order.buyer.address}
                    {order.buyer?.pincode && !String(order.buyer.address).includes(order.buyer.pincode) ? ` - ${order.buyer.pincode}` : ''}
                  </span>
                </p>
              )}
            </div>

            {/* Quick contact, pinned to the bottom so it lines up with the other cards */}
            {(buyerPhone || order.buyer?.email || order.customerEmail) && (
              <div className="mt-auto pt-4 grid grid-cols-2 gap-2">
                {buyerPhone && (
                  <a
                    href={`tel:${buyerPhone.replace(/\s+/g, '')}`}
                    className="py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <PhoneCall size={13} /> Call Buyer
                  </a>
                )}
                {(order.buyer?.email || order.customerEmail) && (
                  <a
                    href={`mailto:${order.buyer?.email || order.customerEmail}?subject=${encodeURIComponent(`Order ${order.id}`)}`}
                    className="py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <Send size={13} /> Email Buyer
                  </a>
                )}
              </div>
            )}
          </section>

          {/* Payment */}
          <section className={card}>
            <div className="flex items-center justify-between mb-3">
              <h2 className={cardTitle}>
                <CreditCard size={15} className="text-emerald-700" />
                Payment
              </h2>
              <span className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${paymentStatusClass}`}>
                {order.paymentStatus || 'Pending'}
              </span>
            </div>

            <dl className="text-xs space-y-2">
              {[
                ['Amount', <span className="font-bold text-slate-900">{orderAmount}</span>],
                ['Mode', order.paymentMode || order.paymentMethod || 'UPI'],
                ['UTR / Txn ID', orderUtr ? <span className="font-mono">{orderUtr}</span> : <span className="text-slate-400 font-normal">Not provided</span>],
                fpo?.upiId && ['Paid to', <span className="font-mono">{fpo.upiId}</span>],
                order.paymentSubmittedAt && ['Submitted', fmtDateTime(order.paymentSubmittedAt)],
                order.paymentVerifiedAt && ['Verified', fmtDateTime(order.paymentVerifiedAt)]
              ].filter(Boolean).map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3">
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="font-semibold text-slate-800 text-right">{value}</dd>
                </div>
              ))}
            </dl>

            {/* While awaiting verification, show the proof large enough to read. */}
            {order.paymentProofUrl && order.paymentStatus === 'Payment Submitted - To Verify' && (
              <button type="button" onClick={() => setIsProofOpen(true)} className="mt-3 block w-full cursor-zoom-in" title="View full size">
                <img
                  src={order.paymentProofUrl}
                  alt="Payment proof"
                  className="w-full max-h-64 object-contain rounded-xl border border-slate-200 bg-slate-50"
                />
              </button>
            )}
            {order.paymentProofUrl && order.paymentStatus !== 'Payment Submitted - To Verify' && (
              <button
                type="button"
                onClick={() => setIsProofOpen(true)}
                className="mt-3 w-full text-left flex items-center gap-3 p-2 rounded-xl border border-slate-200 hover:bg-slate-50 transition"
                title="View payment proof"
              >
                <img
                  src={order.paymentProofUrl}
                  alt="Payment proof"
                  className="w-12 h-12 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                />
                <span className="text-xs">
                  <span className="block font-semibold text-slate-800">Payment screenshot</span>
                  <span className="text-emerald-700 font-semibold">View full size →</span>
                </span>
              </button>
            )}

            {order.paymentStatus === 'Payment Rejected' && (
              <p className="mt-3 p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-semibold">
                Rejected: {order.paymentRejectionReason || 'Payment could not be verified.'}
              </p>
            )}
            {taxInvoice && (
              <div className="mt-auto pt-3">
              <button
                type="button"
                onClick={() => setIsInvoicePrintModalOpen(true)}
                className="w-full p-2.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl text-xs text-emerald-900 font-semibold flex items-center justify-between gap-2 transition"
              >
                <span>
                  {taxInvoice.invoiceType === 'Proforma Invoice' ? 'Proforma' : 'Tax invoice'}{' '}
                  <span className="font-mono">{taxInvoice.invoiceNumber}</span>
                </span>
                <span className="inline-flex items-center gap-1"><Printer size={12} /> View</span>
              </button>
              </div>
            )}
          </section>

          {/* Delivery */}
          <section className={card}>
            <div className="flex items-center justify-between mb-3">
              <h2 className={cardTitle}>
                <Truck size={15} className="text-emerald-700" />
                Delivery
              </h2>
              {deliveryChallan && (
                <span className="font-mono text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-bold">
                  {deliveryChallan.challanNumber}
                </span>
              )}
            </div>

            <dl className="text-xs space-y-2">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Mode</dt>
                <dd className="font-semibold text-slate-800 text-right">{deliveryMode}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Charges</dt>
                <dd className="font-semibold text-slate-800">{Number(order.deliveryCharges) === 0 ? 'Free' : money(order.deliveryCharges)}</dd>
              </div>
              {order.courierDetails && (
                <>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">India Post Service</dt>
                    <dd className="font-semibold text-slate-800 text-right">{order.courierDetails.serviceLabel}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">Zone</dt>
                    <dd className="font-semibold text-slate-800 text-right">
                      {order.courierDetails.zoneLabel}
                      <span className="block text-[10px] font-normal text-slate-500">
                        PIN {order.courierDetails.originPincode} → {order.courierDetails.destPincode || '—'} · {order.courierDetails.zoneReason}
                      </span>
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">Parcel Weight</dt>
                    <dd className="font-semibold text-slate-800 text-right">
                      {(order.courierDetails.chargeableWeightGrams / 1000).toFixed(2)} kg
                      <span className="block text-[10px] font-normal text-slate-500">{order.courierDetails.slabLabel}</span>
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">Tariff + GST</dt>
                    <dd className="font-mono font-semibold text-slate-800">
                      {money(order.courierDetails.tariffAmount)} + {money(order.courierDetails.gstAmount)}
                    </dd>
                  </div>
                </>
              )}
              {deliveryChallan && (
                <>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">Vehicle</dt>
                    <dd className="font-mono font-semibold text-slate-800">{deliveryChallan.vehicleNumber || '-'}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">Driver</dt>
                    <dd className="font-semibold text-slate-800 text-right">
                      {deliveryChallan.driverName || '-'}
                      {deliveryChallan.driverPhone && <span className="block font-mono font-normal text-slate-500">{deliveryChallan.driverPhone}</span>}
                    </dd>
                  </div>
                </>
              )}
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Stock</dt>
                <dd className={`font-semibold ${order.stockReduced ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {order.stockReduced ? 'Reduced from inventory' : order.stockLocked ? 'Reserved (locked)' : 'Not reserved'}
                </dd>
              </div>
            </dl>

            {/* Seller contact for courier dispatch */}
            {!isPickup && !isClosed && (
              <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                <p className="text-xs text-slate-500">
                  Seller: <span className="font-semibold text-slate-800">{sellerName}</span>{' '}
                  <span className="font-mono">{sellerPhone}</span>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={`tel:${sellerPhone.replace(/\s+/g, '')}`}
                    className="py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <PhoneCall size={13} /> Call Seller
                  </a>
                  <CommSendButton
                    sent={findSent(order.id, { flowTag: 'Seller Courier Dispatch' })}
                    onView={(rec) => commViewer.open(rec)}
                    label="Seller"
                    className="py-2 rounded-xl"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setCommsConfig({
                          isOpen: true,
                          title: `Ask Seller to Send Courier (${order.id})`,
                          subtitle: `Seller: ${sellerName} • ${sellerPhone}`,
                          recipientName: sellerName,
                          recipientPhone: sellerPhone,
                          recipientRole: 'Supplier',
                          defaultMessage: buildSellerCourierDispatchMessage({
                            order,
                            supplier: seller,
                            fpoName: fpo?.shortTitle || fpo?.name
                          }),
                          dcId: deliveryChallan?.id || '',
                          flowTag: 'Seller Courier Dispatch',
                          entityId: order.id
                        })
                      }
                      className="py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 transition"
                    >
                      <MessageSquare size={13} /> Message Seller
                    </button>
                  </CommSendButton>
                </div>
              </div>
            )}

            <div className="grow" />
            {/* Delivery challan sharing */}
            {order.deliveryChallanId && (
              <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                <p className="text-xs font-semibold text-slate-700">Share delivery challan</p>
                <div className="grid grid-cols-2 gap-2">
                  <CommSendButton
                    sent={findSent(deliveryChallan?.challanNumber || order.id, { role: 'Buyer' })}
                    onView={(rec) => commViewer.open(rec, () => openShareDcModal('buyer'))}
                    label="DC to Buyer"
                    className="py-2 rounded-xl"
                  >
                    <button
                      onClick={() => openShareDcModal('buyer')}
                      className="py-2 bg-[#128C7E] hover:bg-[#075E54] text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 transition"
                    >
                      <MessageSquare size={13} /> To Buyer
                    </button>
                  </CommSendButton>
                  <CommSendButton
                    sent={findSent(deliveryChallan?.challanNumber || order.id, { role: 'Supplier' })}
                    onView={(rec) => commViewer.open(rec, () => openShareDcModal('supplier'))}
                    label="DC to Supplier"
                    className="py-2 rounded-xl"
                  >
                    <button
                      onClick={() => openShareDcModal('supplier')}
                      className="py-2 bg-[#128C7E] hover:bg-[#075E54] text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 transition"
                    >
                      <MessageSquare size={13} /> To Supplier
                    </button>
                  </CommSendButton>
                </div>
                {deliveryChallan?.shareHistory?.length > 0 && (
                  <p className="text-[11px] text-emerald-700 font-semibold text-center">
                    ✓ Last sent to {deliveryChallan.shareHistory[0].recipientRole} via {deliveryChallan.shareHistory[0].channel}
                  </p>
                )}
              </div>
            )}
          </section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Items & bill */}
          <section className={card}>
            <div className="flex items-center justify-between mb-2">
              <h2 className={cardTitle}>
                <ShoppingCart size={15} className="text-emerald-700" />
                Items
              </h2>
              <span className="text-xs text-slate-400">{order.items?.length || 0} item(s)</span>
            </div>

            <div className="divide-y divide-slate-100">
              {order.items?.map((item, idx) => {
                const matchedProd = (products || []).find(p => p.id === (item.productId || item.id)) || {};
                const rawName = item.productName || item.name;
                const itemName = (rawName && rawName !== 'Produce Item')
                  ? rawName
                  : (matchedProd.name || 'Produce');
                const itemSeller = (item.supplierName && item.supplierName !== 'Velaan Bay FPO')
                  ? item.supplierName
                  : (item.sellerName || matchedProd.sellerName || matchedProd.supplierName || 'Velaan Bay Farmers Collective');
                const qty = Number(item.quantity) || 1;
                const unit = item.unit || matchedProd.unit || 'KG';

                let unitPrice = Number(
                  item.unitPrice ?? item.price ?? (item.total && qty ? item.total / qty : 0) ?? (item.subtotal && qty ? item.subtotal / qty : 0)
                );
                if (!unitPrice || isNaN(unitPrice)) {
                  unitPrice = Number(matchedProd.salesPrice || matchedProd.price || 100);
                }
                const itemTotal = Number(item.subtotal ?? item.total ?? (unitPrice * qty));
                const itemImg = resolveProduceImage(matchedProd?.name ? matchedProd : itemName, matchedProd?.category);

                return (
                  <div key={idx} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={itemImg}
                        alt={itemName}
                        className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-50"
                        onError={(e) => {
                          e.currentTarget.src = 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=150&q=80';
                        }}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-slate-900 text-sm truncate">{itemName}</h3>
                          {matchedProd.giTag && (
                            <span className="text-[10px] bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded-full shrink-0">GI Tag</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 truncate">Supplier: {itemSeller}</p>
                        <p className="text-xs text-slate-600">
                          {qty} {unit} × {money(unitPrice)}
                        </p>
                      </div>
                    </div>
                    <span className="font-bold text-slate-900 text-sm whitespace-nowrap">{money(itemTotal)}</span>
                  </div>
                );
              })}
            </div>

            <div className="mt-2 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-semibold text-slate-800">{money(order.itemsSubtotal || order.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery</span>
                <span className="font-semibold text-slate-800">
                  {Number(order.deliveryCharges) === 0 ? 'Free' : money(order.deliveryCharges)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>GST{order.gstRate ? ` (${order.gstRate}%)` : ''}</span>
                <span className="font-semibold text-slate-800">{money(order.gstAmount)}</span>
              </div>
              {order.gatewayFee > 0 && (
                <div className="flex justify-between">
                  <span>Gateway fee</span>
                  <span className="font-semibold text-slate-800">{money(order.gatewayFee)}</span>
                </div>
              )}
              <div className="flex justify-between items-center pt-2 border-t border-slate-200 text-slate-900">
                <span className="font-bold text-sm">Total</span>
                <span className="font-extrabold text-lg">{orderAmount}</span>
              </div>
            </div>

            <div className="grow" />
            {/* Where the money goes */}
            <div className="mt-4 p-3 bg-slate-50 rounded-xl text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <TrendingUp size={13} className="text-emerald-700" />
                  {isScenarioA ? 'Supplier site (commission)' : 'FPO warehouse (direct purchase)'}
                </span>
                <span className={`font-semibold ${order.orderStatus === 'Delivered' ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {order.orderStatus === 'Delivered' ? 'Settled' : isScenarioA ? 'Paid after delivery' : 'Paid on agreed terms'}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Supplier gets</span>
                <span className="font-semibold text-slate-800">{money(Math.round(grossSupplierPayout))}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{isScenarioA ? 'FPO commission' : 'FPO margin'}</span>
                <span className="font-bold text-emerald-700">{money(Math.round(totalFpoCommission))}</span>
              </div>
            </div>
          </section>

          {/* Activity */}
          <section className={card}>
            <div className="flex items-center justify-between mb-4">
              <h2 className={cardTitle}>
                <Clock size={15} className="text-emerald-700" />
                Activity
              </h2>
              <span className="text-xs text-slate-400">{activity.length} update(s)</span>
            </div>
            <div className="space-y-4 pl-2 border-l-2 border-emerald-600/20 text-xs">
              {(showAllActivity ? activity : activity.slice(0, 3)).map((step, idx) => (
                <div key={idx} className="relative pl-5">
                  <span className={`absolute -left-[23px] top-1 w-3 h-3 rounded-full ring-4 ring-white ${idx === 0 ? 'bg-emerald-600' : 'bg-emerald-300'}`} />
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-slate-900">{step.status}</p>
                    <span className="text-[11px] text-slate-400 whitespace-nowrap">{fmtDateTime(step.time)}</span>
                  </div>
                  {step.note && <p className="text-slate-500 mt-0.5 leading-relaxed">{step.note}</p>}
                </div>
              ))}
            </div>
            <div className="grow" />
            {activity.length > 3 && (
              <button
                type="button"
                onClick={() => setShowAllActivity(v => !v)}
                className="mt-4 w-full py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 rounded-xl transition"
              >
                {showAllActivity ? 'Show less' : `Show all ${activity.length} updates`}
              </button>
            )}
          </section>
      </div>

      {/* Payment proof viewer */}
      <Modal
        isOpen={isProofOpen && Boolean(order.paymentProofUrl)}
        onClose={() => setIsProofOpen(false)}
        title="Payment Proof"
        subtitle={`${order.id} • ${orderBuyer} • ${orderAmount}`}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-2 flex items-center justify-center">
            <img
              src={order.paymentProofUrl}
              alt="Buyer payment proof"
              className="max-h-[65vh] w-auto max-w-full object-contain rounded-lg"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {[
              ['Amount', orderAmount],
              ['UTR / Txn ID', orderUtr || 'Not provided'],
              ['Mode', order.paymentMode || order.paymentMethod || 'UPI'],
              ['Status', order.paymentStatus || 'Pending']
            ].map(([label, value]) => (
              <div key={label} className="p-2.5 bg-slate-50 rounded-lg">
                <p className="text-slate-500">{label}</p>
                <p className="font-semibold text-slate-900 break-all">{value}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <a
              href={order.paymentProofUrl}
              download={`payment-proof-${order.id}`}
              className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl transition"
            >
              Download
            </a>
            {order.paymentStatus === 'Payment Submitted - To Verify' ? (
              <>
                <button
                  type="button"
                  onClick={() => { setIsProofOpen(false); handleRejectPayment(); }}
                  className="px-3 py-2 border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 font-bold text-xs rounded-xl transition"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => { setIsProofOpen(false); handleVerifyPayment(); }}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5"
                >
                  <CheckCircle2 size={14} /> Verify Payment
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setIsProofOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-semibold text-xs rounded-xl transition"
              >
                Close
              </button>
            )}
          </div>
        </div>
      </Modal>

      {/* MODAL 1: Issue Delivery Challan Form Modal */}
      <Modal
        isOpen={isDcModalOpen}
        onClose={() => setIsDcModalOpen(false)}
        title={`Issue Delivery Challan - ${order.id}`}
        subtitle="Flow F12 / F23: Assign logistics dispatch details and permanently reduce inventory stock."
      >
        <form onSubmit={handleIssueDcSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Delivery Method</label>
            <select
              value={dcForm.deliveryMethod}
              onChange={(e) => setDcForm({ ...dcForm, deliveryMethod: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-purple-600"
            >
              <option value="FPO Delivery Vehicle">FPO Delivery Vehicle (Fleet Dispatch)</option>
              <option value="Supplier Direct Delivery">Supplier Direct Delivery</option>
              <option value="Buyer Pickup from Supplier Site">Buyer Pickup from Supplier Site</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Vehicle Registration #</label>
              <input
                type="text"
                required
                value={dcForm.vehicleNumber}
                onChange={(e) => setDcForm({ ...dcForm, vehicleNumber: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-purple-600"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Driver / Logistics Agent Name</label>
              <input
                type="text"
                required
                value={dcForm.driverName}
                onChange={(e) => setDcForm({ ...dcForm, driverName: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-600"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Driver Contact Phone</label>
            <input
              type="text"
              required
              value={dcForm.driverPhone}
              onChange={(e) => setDcForm({ ...dcForm, driverPhone: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-purple-600"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Special Handling Instructions / Notes</label>
            <textarea
              rows={2}
              value={dcForm.notes}
              onChange={(e) => setDcForm({ ...dcForm, notes: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-600"
            />
          </div>

          <div className="p-3 bg-purple-50 rounded-xl text-purple-900 text-[11px] space-y-1">
            <p className="font-bold">Automated Flow Actions on Submit:</p>
            <p>1. Permanent stock deduction from collective inventory (Decision D14/C14).</p>
            <p>2. Creation of Tax Invoice with automatic GST calculation (Flow F13).</p>
            <p>3. Real-time delivery tracking enabled on Buyer Portal.</p>
          </div>

          <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsDcModalOpen(false)}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 font-semibold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-xl shadow-xs"
            >
              Confirm & Issue DC (F12)
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: Print Delivery Challan Modal */}
      <Modal
        isOpen={isDcPrintModalOpen}
        onClose={() => setIsDcPrintModalOpen(false)}
        title="Delivery Challan Document"
        subtitle={`Reference: ${deliveryChallan?.challanNumber || 'DC-PENDING'}`}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-6 text-xs text-slate-800">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-3 border-b border-slate-200 pb-4">
            <div>
              <span className="text-2xl block">🌾</span>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">{fpo?.name || 'Velaan Bay Farmers Producer Organisation'}</h2>
              <p className="text-slate-500 text-[11px]">Reg: {fpo?.regNo || 'CIN-U01100TZ2024PTC031201'}</p>
              <p className="text-slate-500 text-[11px]">{fpo?.address || 'Plot 12, Agri Business Hub, Udumalpet, Tiruppur'}</p>
            </div>
            <div className="sm:text-right">
              <span className="text-base font-extrabold text-purple-900 block font-mono">
                {deliveryChallan?.challanNumber || 'DC-2026-001'}
              </span>
              <p className="text-slate-500 text-[11px]">Date: {deliveryChallan?.date || new Date().toISOString().split('T')[0]}</p>
              <p className="text-slate-500 text-[11px]">Order: {order.id}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50 rounded-xl">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase">Consignee (Buyer)</span>
              <p className="font-bold text-slate-900 text-sm mt-0.5">{order.buyer?.name}</p>
              <p className="text-slate-600">{order.buyer?.address}</p>
              <p className="font-mono text-slate-600">{order.buyer?.phone}</p>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase">Logistics & Vehicle</span>
              <p className="font-bold text-slate-900 text-sm mt-0.5 font-mono">
                {deliveryChallan?.vehicleNumber || dcForm.vehicleNumber}
              </p>
              <p className="text-slate-600">Driver: {deliveryChallan?.driverName || dcForm.driverName}</p>
              <p className="text-slate-600">Mode: {deliveryChallan?.deliveryMethod || order.deliveryMode}</p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left min-w-[440px]">
              <thead className="bg-slate-100 text-slate-700 text-[11px]">
                <tr>
                  <th className="p-3">S.No</th>
                  <th className="p-3">Produce Item</th>
                  <th className="p-3">Quantity</th>
                  <th className="p-3">Seller / Supplier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {order.items?.map((item, idx) => {
                  const matchedProd = (products || []).find(p => p.id === (item.productId || item.id)) || {};
                  const rawName = item.productName || item.name;
                  const name = (rawName && rawName !== 'Produce Item') ? rawName : (matchedProd.name || 'Pure Agricultural Produce');
                  const unit = item.unit || matchedProd.unit || 'KG';
                  const supplier = item.supplierName || item.sellerName || matchedProd.supplierName || matchedProd.sellerName || 'Velaan Bay Farmers Collective';
                  return (
                    <tr key={idx}>
                      <td className="p-3 font-mono">{idx + 1}</td>
                      <td className="p-3 font-bold text-slate-900">{name}</td>
                      <td className="p-3">{item.quantity} {unit}</td>
                      <td className="p-3 text-slate-600">{supplier}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 pt-8 border-t border-slate-200 text-slate-500 text-[11px]">
            <div>
              <p>Received produce in good sound condition.</p>
              <div className="mt-8 pt-2 border-t border-slate-300 w-44 text-center font-semibold text-slate-800">
                Buyer Signature / POD
              </div>
            </div>
            <div className="text-right">
              <div className="mt-8 pt-2 border-t border-slate-300 w-44 text-center font-semibold text-slate-800">
                Authorized FPO Dispatcher
              </div>
            </div>
          </div>

          <div className="flex flex-wrap justify-between items-center gap-2 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <CommSendButton
                sent={findSent(deliveryChallan?.challanNumber || order.id, { role: 'Buyer' })}
                onView={(rec) => commViewer.open(rec, () => openShareDcModal('buyer'))}
                label="DC to Buyer"
                className="py-2 rounded-xl"
              >
                <button
                  type="button"
                  onClick={() => openShareDcModal('buyer')}
                  className="px-3.5 py-2 bg-[#128C7E] hover:bg-[#075E54] text-white font-bold rounded-xl flex items-center space-x-1.5 shadow-xs"
                >
                  <MessageSquare size={13} />
                  <span>Send to Buyer (SMS / WhatsApp Web)</span>
                </button>
              </CommSendButton>
              <CommSendButton
                sent={findSent(deliveryChallan?.challanNumber || order.id, { role: 'Supplier' })}
                onView={(rec) => commViewer.open(rec, () => openShareDcModal('supplier'))}
                label="DC to Supplier"
                className="py-2 rounded-xl"
              >
                <button
                  type="button"
                  onClick={() => openShareDcModal('supplier')}
                  className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center space-x-1.5 shadow-xs"
                >
                  <Send size={13} />
                  <span>Share with Supplier (SMS / WhatsApp Web)</span>
                </button>
              </CommSendButton>
            </div>
            <button
              onClick={handlePrint}
              className="px-5 py-2 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-xl flex items-center space-x-1.5 shadow-xs"
            >
              <Printer size={14} />
              <span>Print Delivery Challan</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* MODAL 3: Print Tax Invoice Modal */}
      <Modal
        isOpen={isInvoicePrintModalOpen}
        onClose={() => setIsInvoicePrintModalOpen(false)}
        title="Official Tax Invoice (GST)"
        subtitle={`Invoice Ref: ${taxInvoice?.invoiceNumber || 'INV-PENDING'}`}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-6 text-xs text-slate-800">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-3 border-b border-slate-200 pb-4">
            <div>
              <span className="text-2xl block">🌾</span>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">{fpo?.name || 'Velaan Bay Farmers Producer Organisation'}</h2>
              <p className="text-slate-500 text-[11px]">GSTIN: {fpo?.gstNo || '33AAACV0123P1Z5'}</p>
              <p className="text-slate-500 text-[11px]">{fpo?.address || 'Udumalpet, Tiruppur, Tamil Nadu'}</p>
            </div>
            <div className="sm:text-right">
              <span className="text-base font-extrabold text-emerald-950 block font-mono">
                {taxInvoice?.invoiceNumber || `INV/VB/2026/${Math.floor(1000 + Math.random() * 9000)}`}
              </span>
              <p className="text-slate-500 text-[11px]">Date: {taxInvoice?.date || new Date().toISOString().split('T')[0]}</p>
              <p className="text-slate-500 text-[11px]">Order Ref: {order.id}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50 rounded-xl">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase">Billed To (Customer)</span>
              <p className="font-bold text-slate-900 text-sm mt-0.5">{order.buyer?.name}</p>
              <p className="text-slate-600">{order.buyer?.address}</p>
              <p className="font-mono text-slate-600">{order.buyer?.phone}</p>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase">Payment & Fulfillment</span>
              <p className="font-semibold text-slate-900 mt-0.5">Mode: {order.paymentMode}</p>
              <p className="text-slate-600">Status: {order.paymentStatus}</p>
              <p className="text-slate-600">Delivery: {order.deliveryMode}</p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left min-w-[460px]">
              <thead className="bg-slate-100 text-slate-700 text-[11px]">
                <tr>
                  <th className="p-3">S.No</th>
                  <th className="p-3">Description</th>
                  <th className="p-3">Qty</th>
                  <th className="p-3">Rate</th>
                  <th className="p-3 text-right">Taxable Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {order.items?.map((item, idx) => {
                  const matchedProd = (products || []).find(p => p.id === (item.productId || item.id)) || {};
                  const rawName = item.productName || item.name;
                  const name = (rawName && rawName !== 'Produce Item') ? rawName : (matchedProd.name || 'Pure Agricultural Produce');
                  const qty = Number(item.quantity) || 1;
                  const unit = item.unit || matchedProd.unit || 'KG';
                  let price = Number(item.unitPrice || item.price || 0);
                  if (!price || isNaN(price)) {
                    price = Number(matchedProd.salesPrice || matchedProd.price || 100);
                  }
                  const subtotal = Number(item.subtotal ?? item.total ?? (price * qty));
                  return (
                    <tr key={idx}>
                      <td className="p-3 font-mono">{idx + 1}</td>
                      <td className="p-3 font-semibold text-slate-900">{name}</td>
                      <td className="p-3">{qty} {unit}</td>
                      <td className="p-3">₹{price.toLocaleString()}/{unit}</td>
                      <td className="p-3 text-right font-bold text-slate-900">₹{subtotal.toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pt-2 border-t border-slate-200">
            <div className="space-y-1 text-[11px] text-slate-500">
              <p>Bank: {fpo?.bankDetails?.bankName || 'State Bank of India'}</p>
              <p>A/C: {fpo?.bankDetails?.accountNumber || '41209938102'}</p>
              <p>IFSC: {fpo?.bankDetails?.ifscCode || 'SBIN0001234'}</p>
            </div>

            <div className="space-y-1.5 text-xs text-right w-full sm:w-64">
              <div className="flex justify-between text-slate-600">
                <span>Items Subtotal:</span>
                <span className="font-semibold text-slate-800">
                  ₹{(order.itemsSubtotal || order.subtotal || 0).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery Charge:</span>
                <span className="font-semibold text-slate-800">₹{order.deliveryCharges || 0}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST ({order.gstRate || taxInvoice?.gstRate || 0}%):</span>
                <span className="font-semibold text-slate-800">₹{(order.gstAmount || taxInvoice?.gstAmount || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                <span>Total Invoice Value:</span>
                <span className="text-emerald-950 font-mono">
                  ₹{(order.grandTotal || order.total || 0).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-slate-500 text-[11px] pt-1">
                <span>Payment:</span>
                <span className="font-semibold">
                  {order.paymentMode} • {order.paymentStatus}
                  {(order.utrNumber || order.paymentReference) ? ` • UTR ${order.utrNumber || order.paymentReference}` : ''}
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <button
              onClick={handlePrint}
              className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl flex items-center space-x-1.5 shadow-xs"
            >
              <Printer size={14} />
              <span>Print Tax Invoice</span>
            </button>
          </div>
        </div>
      </Modal>

      {commViewer.modal}

      <CommsDispatchModal
        isOpen={commsConfig.isOpen}
        onClose={() => setCommsConfig(prev => ({ ...prev, isOpen: false }))}
        title={commsConfig.title}
        subtitle={commsConfig.subtitle}
        recipientName={commsConfig.recipientName}
        recipientPhone={commsConfig.recipientPhone}
        recipientRole={commsConfig.recipientRole}
        defaultMessage={commsConfig.defaultMessage}
        flowTag={commsConfig.flowTag || 'F12 DC Share'}
        entityId={commsConfig.entityId}
        onDispatched={({ channel, recipientRole, recipientName, phone, message }) => {
          if (commsConfig.dcId) {
            shareDeliveryChallan(commsConfig.dcId, {
              channel,
              targetRole: recipientRole.toLowerCase(),
              recipientName,
              recipientPhone: phone,
              message
            });
          }
        }}
      />
    </div>
  );
};

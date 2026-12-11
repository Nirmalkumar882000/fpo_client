import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ShoppingCart,
  User,
  MapPin,
  CreditCard,
  Truck,
  FileText,
  Clock,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Eye,
  Camera,
  Printer,
  AlertTriangle,
  HelpCircle,
  Building2,
  TrendingUp,
  Percent,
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
import { resolveProduceImage } from '../../../shared/utils/produceImageResolver';
import { buildScenarioAPayables } from '../../../shared/utils/supplierPayables';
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

  // Active Order & Linked Records
  const order = orders.find(o => o.id === id);
  const deliveryChallan = deliveries.find(d => d.orderId === id || d.id === order?.deliveryChallanId);
  const taxInvoice = invoices.find(i => i.orderId === id || i.id === order?.invoiceId);
  const linkedComplaints = complaints.filter(c => c.orderId === id);

  // Modal States
  const [isDcModalOpen, setIsDcModalOpen] = useState(false);
  const [isDcPrintModalOpen, setIsDcPrintModalOpen] = useState(false);
  const [isInvoicePrintModalOpen, setIsInvoicePrintModalOpen] = useState(false);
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
  const orderUtr = order.utrNumber || order.transactionId || 'Not provided';
  const orderBuyer = order.buyer?.name || order.buyerName || order.customerName || 'Buyer';
  const paymentDetails = [
    { label: 'Buyer', value: orderBuyer },
    { label: 'Amount', value: orderAmount },
    { label: 'UTR / Transaction ID', value: orderUtr },
    { label: 'Payment Mode', value: order.paymentMode || order.paymentMethod || 'UPI' }
  ];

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
        title="Verify Payment (D27)"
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
        title="Cancel Order (D12)"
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
      {/* Top Header & Breadcrumb */}
      <div>
        <button
          onClick={() => navigate('/agent/orders')}
          className="text-xs font-semibold text-slate-500 hover:text-emerald-700 flex items-center space-x-1.5 mb-2 transition"
        >
          <ArrowLeft size={14} />
          <span>Back to Orders Queue</span>
        </button>

        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight font-mono">{order.id}</h1>
              
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                order.orderStatus === 'Delivered'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : order.orderStatus === 'Order Fulfilled'
                  ? 'bg-purple-50 text-purple-800 border border-purple-200'
                  : order.orderStatus === 'Cancelled'
                  ? 'bg-rose-50 text-rose-800 border border-rose-200'
                  : 'bg-blue-50 text-blue-800 border border-blue-200'
              }`}>
                ● {order.orderStatus}
              </span>

              <span className={`px-2.5 py-0.5 rounded text-xs font-bold ${
                order.scenario === 'Scenario A'
                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                  : 'bg-sky-100 text-sky-900 border border-sky-300'
              }`}>
                {order.scenario === 'Scenario A' ? 'Scenario A (Commission Model)' : 'Scenario B (FPO Direct Purchase)'}
              </span>

              <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                order.paymentStatus === 'Paid'
                  ? 'bg-emerald-50 text-emerald-700'
                  : order.paymentStatus === 'Payment Submitted - To Verify'
                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                  : 'bg-slate-100 text-slate-700'
              }`}>
                Payment: {order.paymentStatus}
              </span>
            </div>

            <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-2">
              <span>Order Date: {new Date(order.date).toLocaleString()}</span>
              <span>•</span>
              <span className={`font-bold inline-flex items-center space-x-1 ${order.stockLocked ? 'text-emerald-800' : 'text-amber-700'}`}>
                {order.stockLocked ? <Lock size={12} /> : <Unlock size={12} />}
                <span>{order.stockLocked ? 'Order Stock Locked (D11/D25)' : 'Stock Unlocked'}</span>
              </span>
              {!order.stockReduced && order.orderStatus !== 'Delivered' && order.orderStatus !== 'Cancelled' && (
                <button
                  type="button"
                  onClick={() => toggleOrderStockLock(order.id)}
                  className="px-2 py-0.5 bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold rounded text-[11px] transition"
                >
                  {order.stockLocked ? 'Release Lock' : 'Lock Stock Now'}
                </button>
              )}
              <span>•</span>
              <span className="font-semibold text-slate-700">
                Delivery: {order.deliveryMode || order.deliveryType || 'Courier Delivery'}
              </span>
              <span>•</span>
              <span className="font-semibold text-slate-700">
                {order.stockReduced ? 'Stock Reduced at DC (D14/C14)' : 'Pending DC Reduction'}
              </span>
            </p>
          </div>

          {/* Lifecycle Action Buttons Toolbar (Flows F11, F12, F13, F14, F23) */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Payment Verification for Scenario B Agent QR (Flow F22/F23 & Decision D27) */}
            {order.paymentStatus === 'Payment Submitted - To Verify' && (
              <div className="flex items-center space-x-1.5">
                <button
                  onClick={handleVerifyPayment}
                  className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center space-x-1"
                  title="Verify Bank Statement and Confirm Payment (D27 Yes)"
                >
                  <CheckCircle2 size={14} />
                  <span>Verify Payment (D27)</span>
                </button>
                <button
                  onClick={handleRejectPayment}
                  className="px-3 py-2 border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold text-xs rounded-xl transition"
                  title="Reject Payment Receipt"
                >
                  <XCircle size={14} />
                  <span>Reject</span>
                </button>
              </div>
            )}

            {/* Confirm Order (Flow F11 / F23 Step 4) */}
            {order.orderStatus === 'Pending' && !['Payment Submitted - To Verify', 'Payment Rejected'].includes(order.paymentStatus) && (
              <button
                onClick={() => confirmOrder(order.id)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center space-x-1.5"
                title="Confirm Produce Allocation & Customer Order (Flow F11)"
              >
                <CheckCircle2 size={14} />
                <span>Confirm Order (F11/F23)</span>
              </button>
            )}

            {/* Lock / Unlock Order Stock Control */}
            {!order.stockReduced && order.orderStatus !== 'Delivered' && order.orderStatus !== 'Cancelled' && (
              <button
                type="button"
                onClick={() => toggleOrderStockLock(order.id)}
                className={`px-3.5 py-2 text-xs font-bold rounded-xl border transition flex items-center space-x-1.5 ${
                  order.stockLocked
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100'
                    : 'bg-amber-400 border-amber-500 text-slate-950 hover:bg-amber-500'
                }`}
                title="Lock or unlock stock reserved for this order"
              >
                {order.stockLocked ? <Lock size={14} /> : <Unlock size={14} />}
                <span>{order.stockLocked ? 'Order Locked (Release)' : 'Lock Order Stock'}</span>
              </button>
            )}

            {/* Issue Delivery Challan (Flow F12 / F23 Step 5) */}
            {(order.orderStatus === 'Confirmed' || order.orderStatus === 'Payment Verified') && (
              <button
                onClick={() => setIsDcModalOpen(true)}
                className="px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center space-x-1.5"
                title="Generate Delivery Challan and Reduce Inventory (Flow F12/F13)"
              >
                <Truck size={14} />
                <span>Issue Delivery Challan (F12)</span>
              </button>
            )}

            {/* Mark Delivered & Trigger Settlement (Flow F12 Step 6 / F13 / F14) */}
            {order.orderStatus === 'Order Fulfilled' && (
              <button
                onClick={() => (
                  buildScenarioAPayables(order, suppliers).length > 0
                    ? navigate(`/agent/invoices?order=${order.id}`)
                    : markOrderDelivered(order.id)
                )}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center space-x-1.5"
                title="Confirm Delivery Handover and Trigger Supplier Settlement Ledger (Flow F13/F14)"
              >
                <CheckCircle2 size={14} />
                <span>Mark Delivered & Settle (F13/F14)</span>
              </button>
            )}

            {/* View / Print Delivery Challan */}
            {order.deliveryChallanId && (
              <button
                onClick={() => setIsDcPrintModalOpen(true)}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl transition flex items-center space-x-1.5"
                title="Print Delivery Challan Document"
              >
                <Truck size={14} className="text-purple-700" />
                <span>Print DC</span>
              </button>
            )}

            {/* View / Print Tax Invoice */}
            {order.invoiceId && (
              <button
                onClick={() => setIsInvoicePrintModalOpen(true)}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl transition flex items-center space-x-1.5"
                title="Print Official GST Tax Invoice"
              >
                <FileText size={14} className="text-emerald-700" />
                <span>Print Invoice</span>
              </button>
            )}

            {/* Cancel Order (Flow F10 / Decision D12) */}
            {order.orderStatus !== 'Delivered' && order.orderStatus !== 'Cancelled' && (
              <button
                onClick={() => setConfirmAction('cancel')}
                className="px-3 py-2 border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold rounded-xl transition flex items-center space-x-1"
                title="Cancel Order and Release Reserved Inventory"
              >
                <XCircle size={14} />
                <span>Cancel (D12)</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Quality Complaints Alert & Recorded Actions (Flow F15 / F25 Step 6) */}
      {linkedComplaints.length > 0 && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl space-y-3 text-xs text-rose-900">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center space-x-2.5">
              <AlertTriangle size={18} className="text-rose-600 shrink-0" />
              <div>
                <span className="font-bold">
                  Quality Complaint Governance Record ({linkedComplaints.length})
                </span>
                <p className="text-[11px] text-rose-700 mt-0.5">
                  {linkedComplaints[0].category} — {linkedComplaints[0].description}
                </p>
              </div>
            </div>
            <button
              onClick={() => navigate('/agent/complaints')}
              className="px-3 py-1.5 bg-rose-700 text-white font-bold rounded-xl hover:bg-rose-800 transition shrink-0"
            >
              Open Complaints Center (F15/F25) →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2 border-t border-rose-200/70">
            {linkedComplaints.map(comp => (
              <div key={comp.id} className="p-3 bg-white rounded-xl border border-rose-200 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-slate-900">{comp.id}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                    {comp.status}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Tag Governance Action: <strong className="text-rose-800">{comp.tagActionTaken || 'Under Investigation'}</strong>
                </p>
                {comp.outcome && comp.outcome !== 'Pending' && (
                  <p className="text-[11px] text-emerald-800 font-semibold">
                    Buyer Outcome: {comp.outcome}
                  </p>
                )}
                {comp.investigationNotes && (
                  <p className="text-[10px] text-slate-500">Notes: {comp.investigationNotes}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Grid: Left 2 Cols & Right 1 Col */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column: Items, Payout & Financials, Evidence, Timeline */}
        <div className="lg:col-span-2 space-y-6">
          {/* Purchased Produce Table Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
                <ShoppingCart size={16} className="text-emerald-700" />
                <span>Purchased Agricultural Produce Items</span>
              </h2>
              <span className="text-xs text-slate-500 font-medium">
                {order.items?.length || 0} produce batch(es)
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {order.items?.map((item, idx) => {
                const matchedProd = (products || []).find(p => p.id === (item.productId || item.id)) || {};
                const rawName = item.productName || item.name;
                const itemName = (rawName && rawName !== 'Produce Item')
                  ? rawName
                  : (matchedProd.name || 'Pure Agricultural Produce');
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
                  <div key={idx} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center space-x-3">
                      <img
                        src={itemImg}
                        alt={itemName}
                        className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-50"
                        onError={(e) => {
                          e.currentTarget.src = 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=150&q=80';
                        }}
                      />
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-bold text-slate-900 text-sm">{itemName}</h3>
                          {matchedProd.giTag && (
                            <span className="text-[10px] bg-amber-100 text-amber-900 font-bold px-2 py-0.2 rounded-full">
                              GI Tag Certified
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">
                          Origin / Sourced: <strong className="text-slate-700">{itemSeller}</strong>
                        </p>
                        <p className="text-xs font-mono text-emerald-800 font-semibold">
                          {qty} {unit} × ₹{unitPrice.toLocaleString()}/{unit}
                        </p>
                      </div>
                    </div>

                    <div className="text-right sm:self-center">
                      <span className="font-bold text-slate-900 text-base">
                        ₹{itemTotal.toLocaleString()}
                      </span>
                      <p className="text-[10px] text-slate-400">
                        Base Agreed: ₹{(item.supplierPrice || Math.round(unitPrice * 0.8))}/{unit}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Financial Summary */}
            <div className="pt-4 border-t border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Items Subtotal:</span>
                <span className="font-semibold text-slate-800">₹{(order.itemsSubtotal || order.subtotal || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>
                  Delivery Charges ({order.deliveryMode || 'FPO Delivery'} - Decision D10):
                </span>
                <span className="font-semibold text-slate-800">
                  {order.deliveryCharges === 0 ? '₹0 (Free Buyer Pickup)' : `₹${order.deliveryCharges || 0}`}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>
                  Applicable GST ({order.gstRate || 0}%{order.gstAmount > 0 ? ` • CGST ₹${order.cgst || (order.gstAmount / 2).toFixed(2)} + SGST ₹${order.sgst || (order.gstAmount / 2).toFixed(2)}` : ' Agri Produce'}):
                </span>
                <span className="font-semibold text-slate-800">
                  ₹{(order.gstAmount || 0).toLocaleString()}
                </span>
              </div>
              {order.gatewayFee > 0 && (
                <div className="flex justify-between text-slate-500">
                  <span>Simulated Razorpay Gateway Fee (2% - Decision D07):</span>
                  <span>₹{order.gatewayFee}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-900 font-extrabold text-base pt-2.5 border-t border-slate-200">
                <span>Grand Total (Buyer Invoice Value):</span>
                <span className="text-emerald-950 font-mono text-lg">
                  ₹{(order.grandTotal || order.total || 0).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* FPO Commercial Breakdown & Supplier Settlement Card (Flow F14 & Flow F24) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <TrendingUp size={16} className="text-emerald-700" />
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                  FPO Commercial Model & Supplier Settlement Analysis (Flow F14 / F24)
                </h2>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800">
                {order.scenario}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-3.5 bg-slate-50 rounded-xl space-y-1">
                <span className="text-slate-500 text-[11px] block">
                  {order.scenario === 'Scenario A' ? 'Agreed Supplier Value (A-O7)' : 'FPO Purchase Cost (B-I4)'}
                </span>
                <p className="text-base font-extrabold text-slate-900 font-mono">
                  ₹{Math.round(grossSupplierPayout).toLocaleString()}
                </p>
                <p className="text-[10px] text-slate-400">Payable to farmer supplier</p>
              </div>

              <div className="p-3.5 bg-emerald-50/70 rounded-xl space-y-1 border border-emerald-100">
                <span className="text-emerald-800 text-[11px] font-bold block">
                  {order.scenario === 'Scenario A' ? 'FPO Commission Earned (A-O8)' : 'FPO Gross Trading Margin (B-H)'}
                </span>
                <p className="text-base font-extrabold text-emerald-950 font-mono">
                  ₹{Math.round(totalFpoCommission).toLocaleString()}
                </p>
                <p className="text-[10px] text-emerald-700">FPO collective retained income</p>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl space-y-1">
                <span className="text-slate-500 text-[11px] block">Settlement Schedule (C15)</span>
                <p className="font-bold text-slate-800">
                  {order.scenario === 'Scenario A'
                    ? 'Upon Buyer Payment Clearance'
                    : 'On Receipt Terms (F24)'}
                </p>
                <p className="text-[10px] text-slate-400">
                  Status: {order.orderStatus === 'Delivered' ? '✓ Settled in Ledger' : 'Pending Delivery'}
                </p>
              </div>
            </div>

            <div className="p-3 bg-slate-50/80 rounded-xl text-slate-600 text-[11px] leading-relaxed">
              <strong>Process Rule (Slide 21 / 31):</strong>{' '}
              {order.scenario === 'Scenario A'
                ? 'Under Scenario A, produce remains supplier property until delivery. FPO remits the agreed supplier price after receiving buyer settlement, recording commission as operating income.'
                : 'Under Scenario B, FPO purchased and holds goods in FPO warehouse. Supplier is paid on agreed credit terms regardless of buyer resale timing.'}
            </div>
          </div>

          {/* Payment Evidence Card (Flow F22 / Scenario B Agent QR) */}
          {(order.paymentProofUrl || order.utrNumber) && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center space-x-2">
                  <Camera size={16} className="text-emerald-700" />
                  <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                    Agent QR UPI Payment Evidence (Flow F22 & Decision D26)
                  </h2>
                </div>
                <span className="text-xs font-mono font-bold bg-amber-50 text-amber-800 px-2 py-0.5 rounded border border-amber-200">
                  UTR / Txn: {order.utrNumber || order.transactionId || 'None'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                {!order.paymentProofUrl ? (
                  <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 h-40 flex flex-col items-center justify-center text-center p-4 text-xs text-slate-500">
                    <Camera size={20} className="text-slate-300 mb-1" />
                    <span className="font-bold text-slate-700">No screenshot uploaded</span>
                    <span>Buyer gave UTR <strong className="font-mono text-slate-900">{order.utrNumber}</strong> — match it in the bank statement.</span>
                  </div>
                ) : (
                <div className="relative group">
                  <img
                    src={order.paymentProofUrl}
                    alt="Buyer UPI Payment Proof"
                    className="rounded-xl border border-slate-200 max-h-56 w-full object-cover shadow-xs"
                  />
                  <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition rounded-xl flex items-center justify-center">
                    <a
                      href={order.paymentProofUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 bg-white text-slate-900 text-xs font-bold rounded-lg shadow-sm"
                    >
                      View Full Size
                    </a>
                  </div>
                </div>
                )}

                <div className="space-y-3 text-xs">
                  <p className="text-slate-600 leading-relaxed">
                    Buyer submitted {order.paymentProofUrl && order.utrNumber ? 'a screenshot and UTR' : order.paymentProofUrl ? 'a screenshot (no UTR)' : 'a UTR (no screenshot)'} after scanning the official FPO Agent UPI QR code. Accounts team verifies transaction in bank statement before authorizing delivery.
                  </p>
                  <div className="p-3 bg-slate-50 rounded-xl space-y-1.5 border border-slate-100">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Payment Mode:</span>
                      <strong className="text-slate-800">{order.paymentMode}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Payment Status:</span>
                      <strong className="text-emerald-800">{order.paymentStatus}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Amount Transferred:</span>
                      <strong className="text-slate-900 font-mono">₹{(order.grandTotal || order.total || 0).toLocaleString()}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Paid To (UPI):</span>
                      <strong className="text-slate-800 font-mono">{fpo?.upiId || '-'}</strong>
                    </div>
                    {order.paymentSubmittedAt && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">Submitted:</span>
                        <strong className="text-slate-800">{new Date(order.paymentSubmittedAt).toLocaleString()}</strong>
                      </div>
                    )}
                    {order.paymentVerifiedAt && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">Verified:</span>
                        <strong className="text-emerald-800">{new Date(order.paymentVerifiedAt).toLocaleString()}</strong>
                      </div>
                    )}
                  </div>

                  {order.paymentStatus === 'Payment Rejected' && (
                    <p className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 font-semibold">
                      Rejected: {order.paymentRejectionReason || 'Payment could not be verified.'} Waiting for buyer to re-upload proof.
                    </p>
                  )}

                  {order.paymentStatus === 'Paid' && taxInvoice && (
                    <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-2">
                      <span className="text-emerald-900 font-semibold">
                        {taxInvoice.invoiceType === 'Proforma Invoice' ? 'Proforma' : 'Tax Invoice'} <span className="font-mono">{taxInvoice.invoiceNumber}</span> generated
                      </span>
                      <button
                        onClick={() => setIsInvoicePrintModalOpen(true)}
                        className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg flex items-center gap-1"
                      >
                        <FileText size={12} /> View
                      </button>
                    </div>
                  )}

                  {order.paymentStatus === 'Payment Submitted - To Verify' && (
                    <div className="flex space-x-2 pt-1">
                      <button
                        onClick={handleVerifyPayment}
                        className="flex-1 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl transition flex items-center justify-center space-x-1"
                      >
                        <CheckCircle2 size={14} />
                        <span>Confirm Receipt (D27 Yes)</span>
                      </button>
                      <button
                        onClick={handleRejectPayment}
                        className="py-2 px-3 border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold rounded-xl transition"
                        title="Reject Payment Receipt"
                      >
                        <XCircle size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Fulfilment Timeline & Audit Trail (Flows F11–F14 / F23) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
              <Clock size={14} />
              <span>Full Order Fulfilment Lifecycle Timeline</span>
            </h2>

            <div className="space-y-4 pl-2 border-l-2 border-emerald-600/30 text-xs mt-3">
              {(order.timeline || [
                { status: 'Order Created', time: order.date, note: 'Order placed by buyer in portal' }
              ]).map((step, idx) => (
                <div key={idx} className="relative pl-5">
                  <span className="absolute -left-[23px] top-1 w-3 h-3 rounded-full bg-emerald-600 ring-4 ring-white" />
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-slate-900">{step.status}</p>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(step.time).toLocaleTimeString()} • {new Date(step.time).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-slate-500 text-[11px] mt-0.5">{step.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Buyer Details, Logistics, Decision Checks */}
        <div className="space-y-6">
          {/* Buyer Details Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
              <User size={14} />
              <span>Buyer Details</span>
            </h2>

            <div className="space-y-2.5 text-xs">
              <div>
                <span className="text-slate-400 text-[10px] block">Customer Name</span>
                <p className="font-bold text-slate-900 text-sm">{order.buyer?.name || order.customerName || 'Velaan Buyer'}</p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block">Contact Phone</span>
                <p className="font-mono text-slate-800">{order.buyer?.phone || order.customerMobile || '+91 98432 00000'}</p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block">Email</span>
                <p className="text-slate-700">{order.buyer?.email || order.customerEmail || 'orders@velaanbay.com'}</p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block">Delivery Address</span>
                <p className="text-slate-800 leading-relaxed font-medium">
                  {order.buyer?.address || 'Tamil Nadu Agri Hub'}
                </p>
                <span className="text-[11px] text-emerald-800 font-semibold block mt-0.5">
                  District: {order.buyer?.district || 'Coimbatore'} - {order.buyer?.pincode || '641001'}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center space-x-2 text-[11px] text-slate-500">
              <Send size={12} className="text-emerald-700" />
              <span>SMS & Email confirmation dispatched (F01/F11)</span>
            </div>
          </div>

          {/* Logistics & Dispatch Card (Flow F12 / F23) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
                <Truck size={14} />
                <span>Logistics & Delivery Dispatch</span>
              </h2>
              {deliveryChallan && (
                <span className="font-mono text-[10px] bg-purple-50 text-purple-700 px-2 py-0.5 rounded font-bold">
                  {deliveryChallan.challanNumber}
                </span>
              )}
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <span className="text-slate-400 text-[10px] block">Selected Delivery Mode</span>
                <span className="inline-block px-2.5 py-1 bg-sky-50 border border-sky-200 text-sky-950 font-bold rounded-lg mt-0.5">
                  {order.deliveryMode || order.deliveryType || 'Courier Delivery'}
                </span>
              </div>

              {!(order.deliveryMode || order.deliveryType || '').toLowerCase().includes('pickup') && (
                (() => {
                  const firstItem = order.items?.[0] || {};
                  const sup = suppliers.find(
                    s => s.id === firstItem.supplierId || s.name === firstItem.supplierName || s.name === firstItem.sellerName
                  );
                  const sName = sup?.name || firstItem.supplierName || firstItem.sellerName || 'Member Farmer';
                  const sPhone = sup?.mobile || '+91 94432 77101';
                  return (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
                      <span className="text-[10px] font-extrabold uppercase text-amber-800 block">
                        FPO Dispatch Action: Call Seller to Send Courier
                      </span>
                      <p className="text-xs text-slate-800 font-semibold">
                        Seller: {sName} (<span className="font-mono">{sPhone}</span>)
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <a
                          href={`tel:${sPhone.replace(/\s+/g, '')}`}
                          className="flex-1 py-1.5 px-2.5 bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold rounded-lg text-[11px] flex items-center justify-center space-x-1 transition"
                        >
                          <PhoneCall size={12} />
                          <span>Call Seller Now</span>
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            setCommsConfig({
                              isOpen: true,
                              title: `Notify Seller to Send Courier (${order.id})`,
                              subtitle: `Seller: ${sName} • ${sPhone}`,
                              recipientName: sName,
                              recipientPhone: sPhone,
                              recipientRole: 'Supplier',
                              defaultMessage: buildSellerCourierDispatchMessage({
                                order,
                                supplier: sup,
                                fpoName: fpo?.shortTitle || fpo?.name
                              }),
                              dcId: deliveryChallan?.id || '',
                              entityId: order.id
                            })
                          }
                          className="flex-1 py-1.5 px-2.5 bg-[#128C7E] hover:bg-[#075E54] text-white font-bold rounded-lg text-[11px] flex items-center justify-center space-x-1 transition"
                        >
                          <MessageSquare size={12} />
                          <span>SMS / WA Courier</span>
                        </button>
                      </div>
                    </div>
                  );
                })()
              )}

              <div>
                <span className="text-slate-400 text-[10px] block">Delivery Charges (Decision D10)</span>
                <p className="font-semibold text-slate-800">
                  {order.deliveryCharges === 0 ? '₹0 (Free Buyer Pickup)' : `₹${order.deliveryCharges}`}
                </p>
              </div>

              <div>
                <span className="text-slate-400 text-[10px] block">Assigned Transport Vehicle</span>
                <p className="font-mono font-semibold text-slate-800">
                  {deliveryChallan?.vehicleNumber || dcForm.vehicleNumber}
                </p>
              </div>

              <div>
                <span className="text-slate-400 text-[10px] block">Driver / Field Officer</span>
                <p className="text-slate-800 font-medium">
                  {deliveryChallan?.driverName || dcForm.driverName} ({deliveryChallan?.driverPhone || dcForm.driverPhone})
                </p>
              </div>

              <div>
                <span className="text-slate-400 text-[10px] block">Stock Reduction Status</span>
                <p className={`font-semibold ${order.stockReduced ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {order.stockReduced
                    ? '✓ Permanently Reduced from Inventory (Flow F13 / C14)'
                    : 'Pending DC Generation (Stock Locked)'}
                </p>
              </div>
            </div>

            {order.deliveryChallanId && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => setIsDcPrintModalOpen(true)}
                  className="w-full py-2 bg-purple-50 hover:bg-purple-100 text-purple-800 font-bold text-xs rounded-xl transition flex items-center justify-center space-x-1.5"
                >
                  <Printer size={13} />
                  <span>View / Print Delivery Challan</span>
                </button>

                {/* Delivery Mode-aware DC Share buttons (SMS / WhatsApp Web) */}
                {(order.deliveryMode || '').toLowerCase().includes('supplier') && !(order.deliveryMode || '').toLowerCase().includes('pickup') ? (
                  <button
                    onClick={() => openShareDcModal('supplier')}
                    className="w-full py-2 bg-[#128C7E] hover:bg-[#075E54] text-white font-bold text-xs rounded-xl transition flex items-center justify-center space-x-1.5 shadow-2xs"
                  >
                    <MessageSquare size={13} />
                    <span>Share DC with Supplier (SMS / WhatsApp Web)</span>
                  </button>
                ) : (
                  <button
                    onClick={() => openShareDcModal('buyer')}
                    className="w-full py-2 bg-[#128C7E] hover:bg-[#075E54] text-white font-bold text-xs rounded-xl transition flex items-center justify-center space-x-1.5 shadow-2xs"
                  >
                    <MessageSquare size={13} />
                    <span>
                      {(order.deliveryMode || '').toLowerCase().includes('pickup')
                        ? 'Send Pickup DC to Buyer (SMS / WhatsApp Web)'
                        : 'Send DC to Buyer (SMS / WhatsApp Web)'}
                    </span>
                  </button>
                )}

                <button
                  onClick={() =>
                    openShareDcModal(
                      (order.deliveryMode || '').toLowerCase().includes('supplier') &&
                        !(order.deliveryMode || '').toLowerCase().includes('pickup')
                        ? 'buyer'
                        : 'supplier'
                    )
                  }
                  className="w-full py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] rounded-xl transition"
                >
                  {(order.deliveryMode || '').toLowerCase().includes('supplier') &&
                  !(order.deliveryMode || '').toLowerCase().includes('pickup')
                    ? 'Also Send DC Copy to Buyer (SMS / WhatsApp)'
                    : 'Also Share Handover DC with Supplier (SMS / WhatsApp)'}
                </button>

                {deliveryChallan?.shareHistory?.length > 0 && (
                  <p className="text-[10px] text-emerald-700 font-semibold text-center">
                    ✓ Last shared to {deliveryChallan.shareHistory[0].recipientRole} via {deliveryChallan.shareHistory[0].channel}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Process Decision Checks & Governance Box (Slides 6-7, 33-36) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
              <ShieldCheck size={14} />
              <span>Process Flow Governance Checks</span>
            </h2>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50">
                <span className="text-slate-600">D11/D25 Stock Lock</span>
                <span className="font-bold text-emerald-700">✓ Active</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50">
                <span className="text-slate-600">D14 Stock Deduct</span>
                <span className="font-bold text-slate-800">
                  {order.stockReduced ? '✓ Complete' : 'At DC Issue'}
                </span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50">
                <span className="text-slate-600">D15 Supplier Payout</span>
                <span className="font-bold text-slate-800">
                  {order.scenario === 'Scenario A' ? 'Post Buyer Pay' : 'On Receipt'}
                </span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50">
                <span className="text-slate-600">C11 Quality Risk</span>
                <span className={`font-bold ${
                  linkedComplaints.some(c => c.isValid && c.scenario === 'Scenario A')
                    ? 'text-rose-700'
                    : 'text-emerald-700'
                }`}>
                  {linkedComplaints.some(c => c.isValid && c.scenario === 'Scenario A')
                    ? '⚠ Tag Penalty Recorded'
                    : linkedComplaints.length > 0
                    ? '● Complaint Logged'
                    : '✓ No Tag Removed'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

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
                  <th className="p-3">#</th>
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
              <button
                type="button"
                onClick={() => openShareDcModal('buyer')}
                className="px-3.5 py-2 bg-[#128C7E] hover:bg-[#075E54] text-white font-bold rounded-xl flex items-center space-x-1.5 shadow-xs"
              >
                <MessageSquare size={13} />
                <span>Send to Buyer (SMS / WhatsApp Web)</span>
              </button>
              <button
                type="button"
                onClick={() => openShareDcModal('supplier')}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center space-x-1.5 shadow-xs"
              >
                <Send size={13} />
                <span>Share with Supplier (SMS / WhatsApp Web)</span>
              </button>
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
                  <th className="p-3">#</th>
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

      <CommsDispatchModal
        isOpen={commsConfig.isOpen}
        onClose={() => setCommsConfig(prev => ({ ...prev, isOpen: false }))}
        title={commsConfig.title}
        subtitle={commsConfig.subtitle}
        recipientName={commsConfig.recipientName}
        recipientPhone={commsConfig.recipientPhone}
        recipientRole={commsConfig.recipientRole}
        defaultMessage={commsConfig.defaultMessage}
        flowTag="F12 DC Share"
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

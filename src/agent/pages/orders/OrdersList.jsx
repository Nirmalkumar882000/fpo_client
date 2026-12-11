import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  Plus,
  Eye,
  CheckCircle2,
  XCircle,
  Truck,
  FileText,
  IndianRupee,
  Clock,
  ShieldCheck,
  AlertCircle,
  MessageSquare,
  Building2,
  Lock,
  Unlock,
  PhoneCall,
  Printer
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { CommsDispatchModal } from '../../components/common/CommsDispatchModal';
import { formatDate } from '../../../shared/utils/dateFormat';
import {
  buildWholesaleOrderConfirmationMessage,
  buildWholesaleCreditSettlementMessage,
  buildSellerCourierDispatchMessage
} from '../../../shared/utils/communicationService';
import { buildScenarioAPayables } from '../../../shared/utils/supplierPayables';

export const OrdersList = () => {
  const {
    orders,
    suppliers = [],
    fpo,
    confirmOrder,
    toggleOrderStockLock,
    verifyPayment,
    cancelOrder,
    generateDeliveryChallan,
    markOrderDelivered,
    settleWholesaleCreditOrder
  } = useApp();
  const navigate = useNavigate();

  const [channelFilter, setChannelFilter] = useState('All'); // 'All' | 'Wholesale B2B' | 'Retail' | 'Credit Due'
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isDcModalOpen, setIsDcModalOpen] = useState(false);
  const [vehicleNumber, setVehicleNumber] = useState('TN-38-BZ-4102');
  const [driverName, setDriverName] = useState('S. Murugan (FPO Field Team)');
  const [driverPhone, setDriverPhone] = useState('+91 96299 55667');
  const [deliveryMethod, setDeliveryMethod] = useState('Third Party Express Courier');
  const [courierCompany, setCourierCompany] = useState('ST Courier');
  const [courierEta, setCourierEta] = useState('2-3 Business Days');

  // Wholesale Credit Settlement modal & Comms Modal
  const [settleModalOrder, setSettleModalOrder] = useState(null);
  const [settleRef, setSettleRef] = useState('');
  const [settleMethod, setSettleMethod] = useState('NEFT / RTGS Bank Transfer');
  const [commsConfig, setCommsConfig] = useState({
    isOpen: false,
    title: '',
    subtitle: '',
    recipientName: '',
    recipientPhone: '',
    defaultMessage: '',
    flowTag: 'Wholesale Order',
    entityId: ''
  });

  const filteredByChannelOrders = orders.filter(o => {
    const isWs = o.orderCategory === 'Wholesale B2B' || (o.orderType || '').toLowerCase().includes('wholesale') || Boolean(o.poNumber);
    const isCreditDue = o.paymentStatus === 'Credit Approved - Due Net 30';
    if (channelFilter === 'Wholesale B2B') return isWs;
    if (channelFilter === 'Retail') return !isWs;
    if (channelFilter === 'Credit Due') return isCreditDue;
    return true;
  });

  const handleOpenDcModal = (order) => {
    setSelectedOrder(order);
    const modeStr = (order.deliveryMode || '').toLowerCase();
    setDeliveryMethod(
      modeStr.includes('pickup')
        ? 'Buyer Pickup from Supplier Site'
        : modeStr.includes('courier')
          ? 'Third Party Express Courier'
          : 'FPO Delivery Vehicle'
    );
    setCourierCompany(order.courierCompany || 'ST Courier');
    setCourierEta(order.courierEta || '2-3 Business Days');
    setIsDcModalOpen(true);
  };

  const handleConfirmDc = (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    generateDeliveryChallan(selectedOrder.id, {
      vehicleNumber: deliveryMethod === 'FPO Delivery Vehicle' ? vehicleNumber : '',
      driverName: deliveryMethod === 'FPO Delivery Vehicle' ? driverName : '',
      driverPhone: deliveryMethod === 'FPO Delivery Vehicle' ? driverPhone : '',
      deliveryMethod,
      courierCompany: deliveryMethod === 'Third Party Express Courier' ? courierCompany : '',
      courierEta: deliveryMethod === 'Third Party Express Courier' ? courierEta : ''
    });
    setIsDcModalOpen(false);
  };

  const getOrderSupplier = (order) => {
    const firstItem = order?.items?.[0] || {};
    return (
      suppliers.find(
        s => s.id === firstItem.supplierId || s.name === firstItem.supplierName || s.name === firstItem.sellerName
      ) || suppliers[0]
    );
  };

  const openSellerCourierComms = (order) => {
    const sup = getOrderSupplier(order);
    setCommsConfig({
      isOpen: true,
      title: `Call / Notify Seller to Send Courier (${order.id})`,
      subtitle: `Seller: ${sup?.name || order.items?.[0]?.sellerName || 'Supplier'} • Mode: ${order.deliveryMode || 'Courier Delivery'}`,
      recipientName: sup?.name || order.items?.[0]?.sellerName || 'Seller',
      recipientPhone: sup?.mobile || '+91 97512 33412',
      recipientRole: 'Supplier',
      defaultMessage: buildSellerCourierDispatchMessage({
        order,
        supplier: sup,
        fpoName: fpo?.shortTitle || fpo?.name
      }),
      flowTag: 'Seller Courier Dispatch',
      entityId: order.id
    });
  };

  const columns = [
    {
      header: 'Order ID & Date',
      accessor: 'id',
      render: (row) => {
        const isWs = row.orderCategory === 'Wholesale B2B' || (row.orderType || '').toLowerCase().includes('wholesale') || Boolean(row.poNumber);
        return (
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="font-mono font-bold text-slate-900">{row.id}</span>
              {isWs && (
                <span className="px-1.5 py-0.2 bg-indigo-100 text-indigo-800 rounded text-[9px] font-extrabold uppercase">
                  Wholesale
                </span>
              )}
            </div>
            {row.poNumber && (
              <span className="block text-[10px] font-mono text-indigo-700 font-semibold">PO: {row.poNumber}</span>
            )}
            <p className="text-[11px] text-slate-400 mt-0.5">
              {new Date(row.date).toLocaleDateString()}
            </p>
          </div>
        );
      }
    },
    {
      header: 'Buyer Information',
      accessor: 'buyer',
      render: (row) => (
        <div>
          <span className="font-semibold text-slate-800">{row.buyer?.name}</span>
          <p className="text-[11px] text-slate-500">{row.buyer?.district || 'Tamil Nadu'}</p>
        </div>
      )
    },
    {
      header: 'Produce Items',
      accessor: 'items',
      render: (row) => (
        <div className="text-xs">
          {row.items?.map((item, idx) => (
            <div key={idx} className="font-medium text-slate-800 truncate max-w-[190px]" title={`${item.quantity} ${item.unit} × ${item.productName}`}>
              {item.quantity} {item.unit} × {item.productName}
            </div>
          ))}
          <span className={`inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold ${
            row.scenario === 'Scenario A' ? 'bg-emerald-50 text-emerald-800' : 'bg-sky-50 text-sky-800'
          }`}>
            {row.scenario}
          </span>
        </div>
      )
    },
    {
      header: 'Grand Total & Mode',
      accessor: 'grandTotal',
      render: (row) => (
        <div className="text-xs">
          <span className="font-bold text-slate-900 text-sm">₹{row.grandTotal?.toLocaleString()}</span>
          <p className="text-[10px] text-slate-500 mt-0.5">{row.paymentMode}</p>
        </div>
      )
    },
    {
      header: 'Payment Status',
      accessor: 'paymentStatus',
      render: (row) => {
        let badge = 'bg-slate-100 text-slate-700';
        if (row.paymentStatus === 'Paid') badge = 'bg-emerald-50 text-emerald-800 border border-emerald-200';
        if (row.paymentStatus === 'Payment Submitted - To Verify') badge = 'bg-amber-50 text-amber-800 border border-amber-200';
        if (row.paymentStatus === 'Credit Approved - Due Net 30') badge = 'bg-indigo-50 text-indigo-800 border border-indigo-200';
        if (row.paymentStatus === 'COD') badge = 'bg-blue-50 text-blue-800 border border-blue-200';

        return (
          <div>
            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${badge}`}>
              {row.paymentStatus}
            </span>
            {row.creditDueDate && row.paymentStatus === 'Credit Approved - Due Net 30' && (
              <span className="block text-[10px] text-indigo-700 font-semibold mt-0.5">
                Due: {formatDate(row.creditDueDate)}
              </span>
            )}
          </div>
        );
      }
    },
    {
      header: 'Order Lifecycle & Lock Status',
      accessor: 'orderStatus',
      render: (row) => {
        let badge = 'bg-slate-100 text-slate-700';
        if (row.orderStatus === 'Confirmed' || row.orderStatus === 'Payment Verified') badge = 'bg-blue-50 text-blue-800';
        if (row.orderStatus === 'Order Fulfilled') badge = 'bg-purple-50 text-purple-800';
        if (row.orderStatus === 'Delivered') badge = 'bg-emerald-50 text-emerald-800';
        if (row.orderStatus === 'Cancelled') badge = 'bg-rose-50 text-rose-800';

        const isDone = row.orderStatus === 'Delivered' || row.orderStatus === 'Cancelled';
        return (
          <div className="space-y-1">
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${badge}`}>
              {row.orderStatus}
            </span>
            <div>
              {row.stockReduced ? (
                <span className="inline-flex items-center space-x-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                  <Lock size={10} />
                  <span>Deducted (Proforma Invoice)</span>
                </span>
              ) : (
                <button
                  type="button"
                  disabled={isDone}
                  onClick={() => toggleOrderStockLock(row.id)}
                  className={`inline-flex items-center space-x-1 text-[10px] font-bold px-2 py-0.5 rounded border transition ${
                    row.stockLocked
                      ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                      : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                  } ${isDone ? 'opacity-60 cursor-default' : 'cursor-pointer'}`}
                  title={isDone ? 'Order finalized' : 'Click to Lock or Release Reserved Stock for this Order'}
                >
                  {row.stockLocked ? <Lock size={10} /> : <Unlock size={10} />}
                  <span>{row.stockLocked ? 'Stock Locked' : 'Unlocked • Lock Now'}</span>
                </button>
              )}
            </div>
          </div>
        );
      }
    },
    {
      header: 'Delivery Mode & Seller Courier',
      accessor: 'deliveryMode',
      render: (row) => {
        const modeText = row.deliveryMode || row.deliveryType || 'Courier Delivery';
        const isPickup = modeText.toLowerCase().includes('pickup');
        const firstItem = row.items?.[0] || {};
        const sup = suppliers.find(
          s => s.id === firstItem.supplierId || s.name === firstItem.supplierName || s.name === firstItem.sellerName
        );
        const sellerPhone = sup?.mobile || '+91 94432 77101';
        const sellerName = sup?.name || firstItem.supplierName || firstItem.sellerName || 'Member Farmer';

        return (
          <div className="text-xs space-y-1">
            <span className={`inline-block px-2 py-0.5 rounded font-bold text-[10px] ${
              isPickup
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-sky-50 text-sky-900 border border-sky-200'
            }`}>
              {isPickup ? 'Self Pickup (₹0)' : modeText}
            </span>

            {!isPickup && row.orderStatus !== 'Cancelled' && (
              <div className="grid grid-cols-2 gap-1 pt-0.5 w-max">
                <a
                  href={`tel:${sellerPhone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center justify-center space-x-1 px-2 py-0.5 bg-amber-100 hover:bg-amber-200 text-amber-950 rounded text-[10px] font-bold transition whitespace-nowrap"
                  title={`Call ${sellerName} (${sellerPhone}) to send courier`}
                >
                  <PhoneCall size={10} />
                  <span>Call</span>
                </a>
                <button
                  type="button"
                  onClick={() =>
                    setCommsConfig({
                      isOpen: true,
                      title: `Send Courier Dispatch Request to Seller (${row.id})`,
                      subtitle: `Seller: ${sellerName} (${sellerPhone}) • Mode: ${modeText}`,
                      recipientName: sellerName,
                      recipientPhone: sellerPhone,
                      defaultMessage: buildSellerCourierDispatchMessage({
                        order: row,
                        supplier: sup,
                        fpoName: fpo?.shortTitle || fpo?.name
                      }),
                      flowTag: 'Seller Courier Dispatch',
                      entityId: row.id
                    })
                  }
                  className="inline-flex items-center justify-center space-x-1 px-2 py-0.5 bg-[#128C7E]/15 hover:bg-[#128C7E]/25 text-[#075E54] rounded text-[10px] font-bold transition whitespace-nowrap"
                  title="Send Courier Dispatch SMS / WhatsApp to Seller"
                >
                  <Truck size={10} />
                  <span>Courier</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const buyerName = row.buyer?.name || row.buyerName || 'Valued Buyer';
                    const buyerPhone = row.buyer?.phone || row.buyerPhone || '+91 98422 11009';
                    const courierCo = row.courierCompany || 'ST Courier / Professional Couriers';
                    const eta = row.courierEta || '2-3 Business Days';
                    setCommsConfig({
                      isOpen: true,
                      title: `Send Courier Details SMS to Buyer (${row.id})`,
                      subtitle: `Buyer: ${buyerName} (${buyerPhone}) • Courier: ${courierCo}`,
                      recipientName: buyerName,
                      recipientPhone: buyerPhone,
                      defaultMessage: `[${fpo?.shortTitle || fpo?.name || 'Velaan Bay FPO'} - Courier Dispatched]\nDear ${buyerName},\nYour order ${row.id} has been dispatched via ${courierCo}.\nEstimated Delivery (ETA): ${eta}.\nDelivery Address: ${row.buyer?.address || row.deliveryAddress || 'As per order'}.\nThank you for shopping with us!`,
                      flowTag: 'Buyer Courier SMS',
                      entityId: row.id
                    });
                  }}
                  className="inline-flex items-center justify-center space-x-1 px-2 py-0.5 bg-sky-100 hover:bg-sky-200 text-sky-900 rounded text-[10px] font-bold transition whitespace-nowrap"
                  title="Send Courier Company & ETA SMS to Buyer"
                >
                  <MessageSquare size={10} />
                  <span>SMS</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const win = window.open('', '_blank', 'width=680,height=560');
                    if (!win) return;
                    const bName = row.buyer?.name || row.buyerName || 'Valued Buyer';
                    const bPhone = row.buyer?.phone || row.buyerPhone || 'N/A';
                    const bAddr = [row.buyer?.address || row.deliveryAddress, row.buyer?.district, row.buyer?.pincode].filter(Boolean).join(', ') || 'Address on file';
                    const itemsSummary = (row.items || []).map(i => `${i.quantity} ${i.unit} × ${i.productName}`).join(', ');
                    win.document.write(`
                      <html><head><title>Courier Shipping Label - ${row.id}</title>
                      <style>
                        @page { size: A5 landscape; margin: 12mm; }
                        body{font-family:system-ui,-apple-system,sans-serif;padding:24px;color:#0f172a;margin:0}
                        .label{border:2px solid #0f766e;border-radius:14px;padding:24px;max-width:560px;margin:0 auto}
                        .hdr{display:flex;justify-content:space-between;align-items:center;border-bottom:2px dashed #cbd5e1;padding-bottom:12px;margin-bottom:16px}
                        .tag{background:#0f766e;color:#fff;padding:4px 10px;border-radius:8px;font-size:12px;font-weight:700}
                        .ord{font-family:monospace;font-size:14px;font-weight:700;color:#0f172a}
                        h2{margin:0 0 6px 0;font-size:20px;color:#042428}
                        p{margin:4px 0;font-size:14px;line-height:1.45}
                        .meta{margin-top:14px;padding-top:12px;border-top:1px solid #e2e8f0;font-size:12px;color:#475569}
                      </style></head><body>
                        <div class="label">
                          <div class="hdr">
                            <span class="tag">${modeText}</span>
                            <span class="ord">${row.id} • ${formatDate(row.orderDate || row.createdAt)}</span>
                          </div>
                          <p style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#0f766e;font-weight:700;margin-bottom:4px">Deliver To:</p>
                          <h2>${bName}</h2>
                          <p><strong>Phone:</strong> ${bPhone}</p>
                          <p><strong>Address:</strong> ${bAddr}</p>
                          <div class="meta">
                            <p><strong>Items:</strong> ${itemsSummary || 'Farm Produce'}</p>
                            <p><strong>From:</strong> ${fpo?.name || 'Velaan Bay FPO'} ${fpo?.phone ? `(${fpo.phone})` : ''}</p>
                          </div>
                        </div>
                        <script>window.onload = () => window.print();</script>
                      </body></html>
                    `);
                    win.document.close();
                  }}
                  className="inline-flex items-center justify-center space-x-1 px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded text-[10px] font-bold transition"
                  title="Print Buyer Address Label"
                >
                  <Printer size={10} />
                  <span>Label</span>
                </button>
              </div>
            )}
          </div>
        );
      }
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end space-x-1.5">
          <button
            onClick={() => navigate(`/agent/orders/${row.id}`)}
            className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
            title="View Order Details"
          >
            <Eye size={15} />
          </button>

          {/* Payment Verification for Scenario B Agent QR (F23 / D27) */}
          {row.paymentStatus === 'Payment Submitted - To Verify' && (
            <button
              onClick={() => navigate(`/agent/orders/${row.id}`)}
              className="px-2 py-1 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-lg transition"
              title={`Review UPI screenshot & UTR ${row.utrNumber || row.transactionId || ''} and verify payment`}
            >
              Verify Pay
            </button>
          )}

          {/* Confirm Order (F11) */}
          {row.orderStatus === 'Pending' && !['Payment Submitted - To Verify', 'Payment Rejected'].includes(row.paymentStatus) && (
            <button
              onClick={() => confirmOrder(row.id)}
              className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg transition"
            >
              Confirm (F11)
            </button>
          )}

          {/* Generate Delivery Challan (F12) */}
          {(row.orderStatus === 'Confirmed' || row.orderStatus === 'Payment Verified') && (
            <button
              onClick={() => handleOpenDcModal(row)}
              className="px-2.5 py-1 bg-[#0f766e] hover:bg-[#0d5f59] text-white font-semibold text-xs rounded-xl transition flex items-center space-x-1"
              title="Dispatch Courier & Generate Delivery Challan"
            >
              <Truck size={13} />
              <span>Courier Dispatch</span>
            </button>
          )}

          {/* Mark Delivered (F13/F14) */}
          {/* Scenario A: each supplier's delivery is confirmed (then paid) on the
              Invoices & Payouts supplier page — the order closes when all are delivered. */}
          {row.orderStatus === 'Order Fulfilled' && (
            buildScenarioAPayables(row, suppliers).length > 0 ? (
              <button
                onClick={() => navigate(`/agent/invoices?order=${row.id}`)}
                className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-lg transition"
                title="Scenario A: confirm each supplier's delivery, then pay the supplier"
              >
                Mark Delivered
              </button>
            ) : (
              <button
                onClick={() => markOrderDelivered(row.id)}
                className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-lg transition"
              >
                Mark Delivered
              </button>
            )
          )}

          {/* Settle Net-30 Wholesale Credit Due */}
          {row.paymentStatus === 'Credit Approved - Due Net 30' && (
            <button
              onClick={() => {
                setSettleModalOrder(row);
                setSettleRef(`NEFT-${Math.floor(1000000 + Math.random() * 9000000)}`);
              }}
              className="px-2 py-1 bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs rounded-lg transition"
              title="Record Net-30 Wholesale Credit Payment"
            >
              Settle Credit
            </button>
          )}

          {/* Share Order / Proforma Confirmation via SMS or WhatsApp Web */}
          <button
            onClick={() =>
              setCommsConfig({
                isOpen: true,
                title: `Send Order & GST Confirmation (${row.id})`,
                subtitle: `Buyer: ${row.buyer?.name} • ${row.orderCategory || 'Standard Order'}`,
                recipientName: row.buyer?.name || 'Buyer',
                recipientPhone: row.buyer?.phone || '+91 98432 55410',
                defaultMessage: buildWholesaleOrderConfirmationMessage({
                  order: row,
                  fpoName: fpo?.shortTitle || fpo?.name
                }),
                flowTag: 'Wholesale Order Confirmation',
                entityId: row.id
              })
            }
            className="p-1.5 text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg transition"
            title="Send Order / Proforma SMS or WhatsApp Web"
          >
            <MessageSquare size={15} />
          </button>

          {/* Cancel & Release Stock (D12) */}
          {row.orderStatus !== 'Delivered' && row.orderStatus !== 'Cancelled' && (
            <button
              onClick={() => {
                if (window.confirm(`Cancel order ${row.id} and release locked stock?`)) {
                  cancelOrder(row.id);
                }
              }}
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
              title="Cancel Order & Release Stock (D12)"
            >
              <XCircle size={15} />
            </button>
          )}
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
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Order Fulfilment Pipeline</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Flows F08 - F14 & F21 - F23
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Manage incoming online and manual orders, verify payments, lock stock, generate Delivery Challans, and execute stock reduction.
          </p>
        </div>

        <button
          onClick={() => navigate('/agent/manual-orders')}
          className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center space-x-1.5"
        >
          <Plus size={16} />
          <span>New Manual Order (F09)</span>
        </button>
      </div>

      {/* Order Filter Strip */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: 'All', label: `All Orders (${orders.length})` }
        ].map(tab => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setChannelFilter(tab.key)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
              channelFilter === tab.key
                ? 'bg-emerald-800 text-white border-emerald-800 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Orders Table */}
      <DataTable
        columns={columns}
        data={filteredByChannelOrders}
        searchPlaceholder="Search order ID, buyer, produce, status..."
        filterKey="orderStatus"
        filterOptions={['Pending', 'Confirmed', 'Payment Verified', 'Order Fulfilled', 'Delivered', 'Cancelled']}
      />

      {/* Courier Dispatch / Generate Delivery Challan Modal */}
      <Modal
        isOpen={isDcModalOpen}
        onClose={() => setIsDcModalOpen(false)}
        title={`Courier Dispatch & Delivery Challan - ${selectedOrder?.id}`}
        subtitle={`Buyer: ${selectedOrder?.buyer?.name || selectedOrder?.buyerName || 'Customer'} • Destination: ${selectedOrder?.buyer?.district || selectedOrder?.buyer?.address || 'Tamil Nadu'}`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleConfirmDc} className="space-y-4">
          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-950 space-y-1">
            <p className="font-bold">Important Flow Rule (Flow F12 & Slide 20 / C14):</p>
            <p>
              Generating this Delivery Challan will <strong>permanently reduce physical stock</strong> by the ordered quantity and automatically generate Invoice #{selectedOrder?.id} for the buyer.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Delivery Method</label>
            <select
              value={deliveryMethod}
              onChange={(e) => setDeliveryMethod(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold"
            >
              <option value="FPO Delivery Vehicle">FPO Delivery Vehicle</option>
              <option value="Supplier Direct Delivery">Supplier Direct Delivery</option>
              <option value="Buyer Pickup from Supplier Site">Buyer Pickup from Supplier Site (₹0 delivery charge)</option>
              <option value="Third Party Express Courier">Third Party Express Courier</option>
            </select>
          </div>

          {deliveryMethod === 'Third Party Express Courier' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-sky-50/70 border border-sky-200">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Courier Company *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ST Courier / DTDC"
                  value={courierCompany}
                  onChange={(e) => setCourierCompany(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-sky-200 rounded-lg text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Expected Delivery (ETA)</label>
                <input
                  type="text"
                  placeholder="e.g. 2-3 Business Days"
                  value={courierEta}
                  onChange={(e) => setCourierEta(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-sky-200 rounded-lg text-xs font-semibold"
                />
              </div>
            </div>
          )}

          {deliveryMethod === 'FPO Delivery Vehicle' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-emerald-50/60 border border-emerald-200">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Number *</label>
                  <input
                    type="text"
                    required
                    value={vehicleNumber}
                    onChange={(e) => setVehicleNumber(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-emerald-200 rounded-xl text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Driver / Logistics Staff *</label>
                  <input
                    type="text"
                    required
                    value={driverName}
                    onChange={(e) => setDriverName(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-emerald-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Driver Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={driverPhone}
                    onChange={(e) => setDriverPhone(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-emerald-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            </>
          )}

          <div className="flex flex-wrap justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsDcModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-semibold rounded-xl hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center space-x-1.5"
            >
              <Truck size={15} />
              <span>
                {deliveryMethod === 'Third Party Express Courier'
                  ? 'Confirm Courier Dispatch'
                  : deliveryMethod === 'Supplier Direct Delivery'
                    ? 'Confirm Supplier Direct Dispatch'
                    : deliveryMethod === 'Buyer Pickup from Supplier Site'
                      ? 'Confirm Buyer Self Pickup'
                      : 'Dispatch FPO Vehicle & Issue DC'}
              </span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Settle Net-30 Wholesale Credit Modal */}
      <Modal
        isOpen={Boolean(settleModalOrder)}
        onClose={() => setSettleModalOrder(null)}
        title={`Settle Wholesale Credit (Net 30) - ${settleModalOrder?.id}`}
        subtitle={`Buyer: ${settleModalOrder?.buyer?.name} • Amount Due: ₹${settleModalOrder?.grandTotal?.toLocaleString('en-IN')}`}
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!settleModalOrder) return;
            const settled = settleWholesaleCreditOrder(settleModalOrder.id, {
              settledAmount: settleModalOrder.grandTotal,
              paymentRef: settleRef,
              paymentMethod: settleMethod
            });
            const settledOrder = settled || settleModalOrder;
            setSettleModalOrder(null);
            setCommsConfig({
              isOpen: true,
              title: `Send Credit Settlement Receipt (${settledOrder.id})`,
              subtitle: `Buyer: ${settledOrder.buyer?.name}`,
              recipientName: settledOrder.buyer?.name || 'Wholesale Partner',
              recipientPhone: settledOrder.buyer?.phone || '+91 98432 55410',
              defaultMessage: buildWholesaleCreditSettlementMessage({
                order: settledOrder,
                settledAmount: settledOrder.grandTotal,
                paymentRef: settleRef,
                fpoName: fpo?.shortTitle || fpo?.name
              }),
              flowTag: 'Wholesale Credit Settlement',
              entityId: settledOrder.id
            });
          }}
          className="space-y-4 text-xs"
        >
          <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl space-y-1">
            <p className="font-bold text-indigo-950">
              Net-30 Due Clearance: ₹{settleModalOrder?.grandTotal?.toLocaleString('en-IN')}
            </p>
            <p className="text-indigo-800">
              Recording this receipt marks the order <strong>Paid</strong> and immediately restores the buyer's B2B credit limit.
            </p>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Settlement Channel</label>
            <select
              value={settleMethod}
              onChange={(e) => setSettleMethod(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
            >
              <option value="NEFT / RTGS Bank Transfer">NEFT / RTGS Bank Transfer</option>
              <option value="Cheque / DD Cleared">Corporate Cheque / DD Cleared</option>
              <option value="Corporate UPI">Corporate UPI Transfer</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Bank UTR / Settlement Reference *</label>
            <input
              type="text"
              required
              value={settleRef}
              onChange={(e) => setSettleRef(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
            />
          </div>
          <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
            <button type="button" onClick={() => setSettleModalOrder(null)} className="px-4 py-2 text-slate-600 rounded-xl">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 bg-indigo-700 hover:bg-indigo-800 text-white font-bold rounded-xl">
              Record Payment & Send Receipt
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
        recipientRole={commsConfig.recipientRole || 'Buyer'}
        defaultMessage={commsConfig.defaultMessage}
        flowTag={commsConfig.flowTag}
        entityId={commsConfig.entityId}
      />
    </div>
  );
};

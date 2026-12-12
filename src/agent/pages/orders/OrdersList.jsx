import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Eye,
  XCircle,
  Truck,
  MessageSquare,
  Lock,
  Unlock,
  PhoneCall,
  Printer,
  Send
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { CommsDispatchModal } from '../../components/common/CommsDispatchModal';
import { CommSendButton, useCommLookup, useCommViewer } from '../../components/common/CommDetailModal';
import { formatDate } from '../../../shared/utils/dateFormat';
import {
  buildWholesaleOrderConfirmationMessage,
  buildWholesaleCreditSettlementMessage,
  buildSellerCourierDispatchMessage
} from '../../../shared/utils/communicationService';
import { getOrderDisplayStatus } from '../../../shared/utils/supplierPayables';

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
  const findSent = useCommLookup();
  const commViewer = useCommViewer();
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

  const sendBuyerCourierSms = (row) => {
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
  };

  const sendOrderConfirmation = (row) => {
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
    });
  };

  const printAddressLabel = (row) => {
    const modeText = row.deliveryMode || row.deliveryType || 'Courier Delivery';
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
  };

  // Short, readable payment labels for the table.
  const PAYMENT_LABELS = {
    'Payment Submitted - To Verify': 'To Verify',
    'Credit Approved - Due Net 30': 'Credit (Net 30)'
  };
  const paymentBadgeClass = (st) => {
    if (st === 'Paid' || st === 'Verified') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (st === 'Payment Submitted - To Verify') return 'bg-amber-50 text-amber-800 border-amber-200';
    if (st === 'Payment Rejected') return 'bg-rose-50 text-rose-700 border-rose-200';
    if (st === 'Credit Approved - Due Net 30') return 'bg-indigo-50 text-indigo-800 border-indigo-200';
    return 'bg-slate-50 text-slate-600 border-slate-200';
  };
  const orderBadgeClass = (row, display) => {
    if (display.inTransit) return 'bg-sky-50 text-sky-800 border-sky-200';
    if (row.orderStatus === 'Delivered') return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    if (row.orderStatus === 'Cancelled') return 'bg-rose-50 text-rose-800 border-rose-200';
    if (row.orderStatus === 'Order Fulfilled') return 'bg-purple-50 text-purple-800 border-purple-200';
    if (row.orderStatus === 'Confirmed' || row.orderStatus === 'Payment Verified') return 'bg-blue-50 text-blue-800 border-blue-200';
    return 'bg-slate-50 text-slate-700 border-slate-200';
  };

  const iconBtn = 'p-1.5 rounded-lg transition inline-flex items-center justify-center';
  const actionBtn = 'px-3 py-1.5 text-white font-semibold text-xs rounded-lg transition whitespace-nowrap inline-flex items-center gap-1';

  const columns = [
    {
      header: 'Order',
      accessor: 'id',
      render: (row) => {
        const isWs = row.orderCategory === 'Wholesale B2B' || (row.orderType || '').toLowerCase().includes('wholesale') || Boolean(row.poNumber);
        return (
          <div className="min-w-[150px]">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-sm font-bold text-slate-900 whitespace-nowrap">{row.id}</span>
              {isWs && (
                <span className="px-1.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded text-[10px] font-bold">
                  Wholesale
                </span>
              )}
            </div>
            <p className="text-xs font-semibold text-slate-700 truncate max-w-[180px]" title={row.buyer?.name}>
              {row.buyer?.name || row.buyerName || '—'}
            </p>
            <p className="text-[11px] text-slate-400 whitespace-nowrap">
              {formatDate(row.date)}
              {row.buyer?.district ? ` · ${row.buyer.district}` : ''}
              {row.poNumber ? ` · PO ${row.poNumber}` : ''}
            </p>
          </div>
        );
      }
    },
    {
      header: 'Items',
      accessor: 'items',
      render: (row) => {
        const items = row.items || [];
        const first = items[0];
        const isA = String(row.scenario || '').trim().toUpperCase().endsWith('A');
        return (
          <div className="text-xs max-w-[220px]">
            {first && (
              <p
                className="font-medium text-slate-800 truncate"
                title={items.map(i => `${i.quantity} ${i.unit} × ${i.productName}`).join('\n')}
              >
                {first.quantity} {first.unit} × {first.productName}
              </p>
            )}
            <div className="flex items-center gap-1.5 mt-0.5">
              {items.length > 1 && (
                <span className="text-[11px] text-slate-500">+{items.length - 1} more</span>
              )}
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${isA ? 'bg-emerald-50 text-emerald-800' : 'bg-sky-50 text-sky-800'}`}
                title={isA ? 'Scenario A: shipped from supplier site' : 'Scenario B: from FPO warehouse'}
              >
                {isA ? 'Supplier site' : 'FPO warehouse'}
              </span>
            </div>
          </div>
        );
      }
    },
    {
      header: 'Amount',
      accessor: 'grandTotal',
      render: (row) => (
        <div className="whitespace-nowrap space-y-1">
          <p className="font-bold text-slate-900 text-sm">₹{Number(row.grandTotal || 0).toLocaleString('en-IN')}</p>
          <span
            className={`inline-block px-2 py-0.5 rounded-full border text-[11px] font-semibold ${paymentBadgeClass(row.paymentStatus)}`}
            title={row.paymentMode}
          >
            {PAYMENT_LABELS[row.paymentStatus] || row.paymentStatus || 'Pending'}
          </span>
          {row.creditDueDate && row.paymentStatus === 'Credit Approved - Due Net 30' && (
            <p className="text-[10px] text-indigo-700 font-semibold">Due {formatDate(row.creditDueDate)}</p>
          )}
        </div>
      )
    },
    {
      header: 'Status',
      accessor: 'orderStatus',
      render: (row) => {
        const display = getOrderDisplayStatus(row, suppliers);
        const isDone = row.orderStatus === 'Delivered' || row.orderStatus === 'Cancelled';
        return (
          <div className="space-y-1 whitespace-nowrap">
            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-bold ${orderBadgeClass(row, display)}`}>
              {display.inTransit && <Truck size={11} />}
              {display.label}
            </span>
            <div>
              {row.stockReduced ? (
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                  <Lock size={10} /> Stock deducted
                </span>
              ) : isDone ? null : (
                <button
                  type="button"
                  onClick={() => toggleOrderStockLock(row.id)}
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold hover:underline ${
                    row.stockLocked ? 'text-amber-700' : 'text-slate-500'
                  }`}
                  title={row.stockLocked ? 'Stock is reserved. Click to release.' : 'Click to reserve stock for this order'}
                >
                  {row.stockLocked ? <Lock size={10} /> : <Unlock size={10} />}
                  {row.stockLocked ? 'Stock locked' : 'Lock stock'}
                </button>
              )}
            </div>
          </div>
        );
      }
    },
    {
      header: 'Delivery',
      accessor: 'deliveryMode',
      render: (row) => {
        const modeText = row.deliveryMode || row.deliveryType || 'Courier Delivery';
        const isPickup = modeText.toLowerCase().includes('pickup');
        const sup = getOrderSupplier(row);
        const sellerPhone = sup?.mobile || '+91 94432 77101';
        const sellerName = sup?.name || row.items?.[0]?.supplierName || row.items?.[0]?.sellerName || 'Seller';
        const showTools = !isPickup && row.orderStatus !== 'Cancelled';
        return (
          <div className="text-xs space-y-1">
            <p className="font-semibold text-slate-700 whitespace-nowrap">{isPickup ? 'Self Pickup' : modeText}</p>
            {showTools && (
              <div className="flex items-center gap-0.5 -ml-1.5">
                <a
                  href={`tel:${sellerPhone.replace(/\s+/g, '')}`}
                  className={`${iconBtn} text-slate-500 hover:text-amber-700 hover:bg-amber-50`}
                  title={`Call seller ${sellerName} (${sellerPhone})`}
                >
                  <PhoneCall size={14} />
                </a>
                <CommSendButton
                  sent={findSent(row.id, { flowTag: 'Seller Courier Dispatch' })}
                  onView={(rec) => commViewer.open(rec, () => openSellerCourierComms(row))}
                  label="Seller"
                >
                  <button
                    type="button"
                    onClick={() => openSellerCourierComms(row)}
                    className={`${iconBtn} text-slate-500 hover:text-[#075E54] hover:bg-emerald-50`}
                    title="Ask seller to send the courier (SMS / WhatsApp)"
                  >
                    <Truck size={14} />
                  </button>
                </CommSendButton>
                <CommSendButton
                  sent={findSent(row.id, { flowTag: 'Buyer Courier SMS' })}
                  onView={(rec) => commViewer.open(rec, () => sendBuyerCourierSms(row))}
                  label="Buyer"
                >
                  <button
                    type="button"
                    onClick={() => sendBuyerCourierSms(row)}
                    className={`${iconBtn} text-slate-500 hover:text-sky-700 hover:bg-sky-50`}
                    title="Send courier details to buyer (SMS)"
                  >
                    <MessageSquare size={14} />
                  </button>
                </CommSendButton>
                <button
                  type="button"
                  onClick={() => printAddressLabel(row)}
                  className={`${iconBtn} text-slate-500 hover:text-slate-800 hover:bg-slate-100`}
                  title="Print buyer address label"
                >
                  <Printer size={14} />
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
      render: (row) => {
        const display = getOrderDisplayStatus(row, suppliers);
        let primary = null;
        if (row.paymentStatus === 'Payment Submitted - To Verify') {
          primary = (
            <button
              onClick={() => navigate(`/agent/orders/${row.id}`)}
              className={`${actionBtn} bg-amber-500 hover:bg-amber-600`}
              title={`Review payment proof & UTR ${row.utrNumber || row.transactionId || ''}`}
            >
              Verify Payment
            </button>
          );
        } else if (row.orderStatus === 'Pending' && row.paymentStatus !== 'Payment Rejected') {
          primary = (
            <button onClick={() => confirmOrder(row.id)} className={`${actionBtn} bg-blue-600 hover:bg-blue-700`}>
              Confirm Order
            </button>
          );
        } else if (row.orderStatus === 'Confirmed' || row.orderStatus === 'Payment Verified') {
          primary = (
            <button
              onClick={() => handleOpenDcModal(row)}
              className={`${actionBtn} bg-[#0f766e] hover:bg-[#0d5f59]`}
              title="Dispatch & generate delivery challan"
            >
              <Truck size={13} /> Dispatch
            </button>
          );
        } else if (row.orderStatus === 'Order Fulfilled') {
          primary = display.isSupplierRouted ? (
            <span
              className="px-3 py-1.5 bg-sky-50 text-sky-800 border border-sky-200 font-semibold text-xs rounded-lg inline-flex items-center gap-1 cursor-default whitespace-nowrap"
              title="Scenario A: each supplier's delivery is confirmed on Invoices & Payouts"
            >
              <Truck size={12} /> In Transit
            </span>
          ) : (
            <button
              onClick={() => markOrderDelivered(row.id)}
              className={`${actionBtn} bg-emerald-600 hover:bg-emerald-700`}
              title="Scenario B: mark this order as delivered to the buyer"
            >
              Mark as Delivered
            </button>
          );
        }
        const settle = row.paymentStatus === 'Credit Approved - Due Net 30' && (
            <button
              onClick={() => {
                setSettleModalOrder(row);
                setSettleRef(`NEFT-${Math.floor(1000000 + Math.random() * 9000000)}`);
              }}
              className={`${actionBtn} bg-indigo-700 hover:bg-indigo-800`}
              title="Record Net-30 wholesale credit payment"
            >
              Settle Credit
            </button>
        );

        return (
          <div className="flex items-center justify-end gap-1">
            {primary}
            {settle}
            <button
              onClick={() => navigate(`/agent/orders/${row.id}`)}
              className={`${iconBtn} text-slate-500 hover:text-emerald-700 hover:bg-emerald-50`}
              title="View order details"
            >
              <Eye size={15} />
            </button>
            <CommSendButton
              sent={findSent(row.id, { flowTag: 'Wholesale Order Confirmation' })}
              onView={(rec) => commViewer.open(rec, () => sendOrderConfirmation(row))}
            >
              <button
                onClick={() => sendOrderConfirmation(row)}
                className={`${iconBtn} text-slate-500 hover:text-indigo-700 hover:bg-indigo-50`}
                title="Send order confirmation (SMS / WhatsApp)"
              >
                <Send size={14} />
              </button>
            </CommSendButton>
            {row.orderStatus !== 'Delivered' && row.orderStatus !== 'Cancelled' && (
              <button
                onClick={() => {
                  if (window.confirm(`Cancel order ${row.id} and release locked stock?`)) {
                    cancelOrder(row.id);
                  }
                }}
                className={`${iconBtn} text-slate-400 hover:text-rose-600 hover:bg-rose-50`}
                title="Cancel order & release stock"
              >
                <XCircle size={15} />
              </button>
            )}
          </div>
        );
      }
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Orders</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Verify payments, confirm and dispatch orders, and track delivery.
          </p>
        </div>

        <button
          onClick={() => navigate('/agent/manual-orders')}
          className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center space-x-1.5"
        >
          <Plus size={16} />
          <span>New Manual Order</span>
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

      {commViewer.modal}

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

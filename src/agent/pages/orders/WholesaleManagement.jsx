import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Building2,
  FileSpreadsheet,
  CheckCircle2,
  MessageSquare,
  ShoppingCart,
  CreditCard,
  Eye,
  Plus,
  Truck,
  ArrowRight
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { CommsDispatchModal } from '../../components/common/CommsDispatchModal';
import { CommSendButton, useCommLookup, useCommViewer } from '../../components/common/CommDetailModal';
import { computeClientCreditSummary } from '../../../shared/utils/wholesaleEngine';
import {
  buildWholesaleQuoteApprovedMessage,
  buildWholesaleOrderConfirmationMessage,
  buildWholesaleCreditSettlementMessage
} from '../../../shared/utils/communicationService';

export const WholesaleManagement = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    wholesaleRfqs = [],
    orders = [],
    clients = [],
    products = [],
    fpo,
    approveWholesaleRfq,
    convertRfqToOrder,
    settleWholesaleCreditOrder,
    createManualOrder
  } = useApp();
  const findSent = useCommLookup();
  const commViewer = useCommViewer();

  const [activeTab, setActiveTab] = useState('RFQs');
  const [isNewOrderModalOpen, setIsNewOrderModalOpen] = useState(false);
  const [newOrderForm, setNewOrderForm] = useState({
    clientId: '',
    productId: '',
    quantity: 50,
    unitPrice: 0,
    poNumber: `PO-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
    paymentMode: 'Wholesale Credit (Net 30)',
    deliveryMode: 'FPO Vehicle Dispatch (DC + Gatepass)',
    vehicleNumber: 'TN-38-AG-1904',
    deliveryCharges: 500
  });

  useEffect(() => {
    const openNew = searchParams.get('newOrder');
    const cId = searchParams.get('clientId');
    if (openNew === '1') {
      const targetClient = clients.find(c => c.id === cId) || clients[0];
      const firstProd = products.find(p => p.status === 'Published') || products[0];
      setNewOrderForm(prev => ({
        ...prev,
        clientId: targetClient?.id || '',
        productId: firstProd?.id || '',
        unitPrice: Number(firstProd?.salesPrice || 0)
      }));
      setIsNewOrderModalOpen(true);
      setActiveTab('Orders');
    }
  }, [searchParams, clients, products]);
  const [quoteModalRfq, setQuoteModalRfq] = useState(null);
  const [quotedRates, setQuotedRates] = useState({});
  const [agentRemarks, setAgentRemarks] = useState('');
  const [validUntil, setValidUntil] = useState('');

  const [settleOrder, setSettleOrder] = useState(null);
  const [settleRef, setSettleRef] = useState('');

  const [commsConfig, setCommsConfig] = useState({
    isOpen: false,
    title: '',
    subtitle: '',
    recipientName: '',
    recipientPhone: '',
    defaultMessage: '',
    flowTag: 'Wholesale B2B',
    entityId: ''
  });

  const wholesaleOrders = orders.filter(
    o => o.orderCategory === 'Wholesale B2B' || (o.orderType || '').toLowerCase().includes('wholesale') || Boolean(o.poNumber)
  );
  const pendingRfqsCount = wholesaleRfqs.filter(r => r.status === 'Pending Agent Review').length;

  const handleOpenQuoteModal = (rfq) => {
    setQuoteModalRfq(rfq);
    const rateMap = {};
    (rfq.items || []).forEach(i => {
      rateMap[i.productId] = Number(i.quotedUnitPrice ?? i.unitPrice ?? i.baseUnitPrice ?? 0);
    });
    setQuotedRates(rateMap);
    setAgentRemarks(rfq.agentRemarks || 'Approved wholesale institutional slab rates for immediate dispatch.');
    setValidUntil(rfq.validUntil || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
  };

  const handleSubmitQuoteApproval = (e) => {
    e.preventDefault();
    if (!quoteModalRfq) return;

    const updatedItems = (quoteModalRfq.items || []).map(i => ({
      ...i,
      quotedUnitPrice: Number(quotedRates[i.productId] ?? i.unitPrice)
    }));

    const approved = approveWholesaleRfq(quoteModalRfq.id, {
      quotedItems: updatedItems,
      agentRemarks,
      validUntil,
      deliveryCharges: quoteModalRfq.deliveryCharges || 0
    });

    setQuoteModalRfq(null);
    if (approved) {
      setCommsConfig({
        isOpen: true,
        title: `Send Approved Wholesale Quote (${approved.id})`,
        subtitle: `Buyer: ${approved.buyerBusinessName || approved.buyerName}`,
        recipientName: approved.buyerBusinessName || approved.buyerName,
        recipientPhone: approved.buyerPhone || '+91 98432 55410',
        defaultMessage: buildWholesaleQuoteApprovedMessage({
          rfq: approved,
          fpoName: fpo?.shortTitle || fpo?.name
        }),
        flowTag: 'Wholesale Quote Approval',
        entityId: approved.id
      });
    }
  };

  const orderColumns = [
    {
      header: 'Order / PO #',
      accessor: 'id',
      render: (row) => (
        <div>
          <span className="font-mono font-bold text-slate-900">{row.id}</span>
          {row.poNumber && <p className="text-[11px] font-mono text-indigo-700 font-semibold">PO: {row.poNumber}</p>}
          <p className="text-[10px] text-slate-400">{new Date(row.date).toLocaleDateString('en-IN')}</p>
        </div>
      )
    },
    {
      header: 'Wholesale Client & GSTIN',
      accessor: 'buyer',
      render: (row) => (
        <div>
          <span className="font-semibold text-slate-900 block">{row.buyer?.name}</span>
          <span className="text-[11px] font-mono text-slate-500">GSTIN: {row.buyerGstNumber || row.buyer?.gstNumber || 'N/A'}</span>
        </div>
      )
    },
    {
      header: 'Bulk Items',
      accessor: 'items',
      render: (row) => (
        <div className="text-xs">
          {(row.items || []).map((i, idx) => (
            <div key={idx}>{i.quantity} {i.unit} × {i.productName}</div>
          ))}
        </div>
      )
    },
    {
      header: 'Total & Credit Status',
      accessor: 'grandTotal',
      render: (row) => (
        <div className="text-xs">
          <span className="font-bold text-slate-900 font-mono">₹{Number(row.grandTotal || 0).toLocaleString('en-IN')}</span>
          <span className={`block mt-0.5 text-[11px] font-bold ${
            row.paymentStatus === 'Paid' ? 'text-emerald-700' : 'text-indigo-700'
          }`}>
            {row.paymentStatus}
          </span>
        </div>
      )
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end space-x-1.5">
          <button
            onClick={() => navigate(`/agent/orders/${row.id}`)}
            className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg"
            title="View Wholesale Order"
          >
            <Eye size={15} />
          </button>
          <button
            onClick={() => navigate(`/agent/delivery?orderId=${row.id}`)}
            className="px-2 py-1 bg-teal-50 hover:bg-teal-100 text-[#0f766e] font-bold text-[11px] rounded-lg inline-flex items-center space-x-1"
            title="Issue Delivery Challan / Dispatch FPO Vehicle"
          >
            <Truck size={12} />
            <span>DC / Vehicle</span>
          </button>
          <CommSendButton
            sent={findSent(row.id, { flowTag: 'Wholesale Proforma Confirmation' })}
            onView={(rec) => commViewer.open(rec)}
          >
            <button
              onClick={() =>
                setCommsConfig({
                  isOpen: true,
                  title: `Share Wholesale Proforma (${row.id})`,
                  subtitle: `Buyer: ${row.buyer?.name}`,
                  recipientName: row.buyer?.name || 'Wholesale Partner',
                  recipientPhone: row.buyer?.phone || '+91 98432 55410',
                  defaultMessage: buildWholesaleOrderConfirmationMessage({
                    order: row,
                    fpoName: fpo?.shortTitle || fpo?.name
                  }),
                  flowTag: 'Wholesale Proforma Confirmation',
                  entityId: row.id
                })
              }
              className="p-1.5 text-slate-500 hover:text-sky-700 hover:bg-sky-50 rounded-lg"
              title="Send Confirmation via SMS / WhatsApp Web"
            >
              <MessageSquare size={15} />
            </button>
          </CommSendButton>
          {row.paymentStatus === 'Credit Approved - Due Net 30' && (
            <button
              onClick={() => {
                setSettleOrder(row);
                setSettleRef(`NEFT-${Math.floor(1000000 + Math.random() * 9000000)}`);
              }}
              className="px-2.5 py-1 bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs rounded-lg"
            >
              Settle Net-30
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Wholesale B2B Orders & Quotes</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-indigo-100 text-indigo-800 px-2.5 py-0.5 rounded-full">
              B2B Wholesale Desk
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Approve wholesale bulk quotes (RFQs), manage custom trade rates, lock bulk inventory, and settle Net-30 credit receivables.
          </p>
        </div>

        <button
          onClick={() => {
            const firstClient = clients[0];
            const firstProd = products.find(p => p.status === 'Published') || products[0];
            setNewOrderForm(prev => ({
              ...prev,
              clientId: prev.clientId || firstClient?.id || '',
              productId: prev.productId || firstProd?.id || '',
              unitPrice: prev.unitPrice || Number(firstProd?.salesPrice || 0)
            }));
            setIsNewOrderModalOpen(true);
          }}
          className="px-4 py-2 bg-[#0f766e] hover:bg-[#0d5f59] text-white font-bold text-xs rounded-xl shadow-xs flex items-center space-x-1.5"
        >
          <Plus size={15} />
          <span>New Wholesale Order</span>
        </button>
      </div>

      {/* Clear 4-Step B2B Wholesale Workflow Guide */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#0f766e] mb-2">
          B2B Wholesale Lifecycle Flow
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
          <div className="p-2.5 rounded-xl bg-[#f4f8f7] border border-slate-200/70 flex items-center justify-between">
            <div>
              <span className="font-bold text-slate-800 block">1. Create Order / RFQ</span>
              <span className="text-[11px] text-slate-500">Buyer or Agent books bulk PO</span>
            </div>
            <ArrowRight size={14} className="text-[#0f766e] shrink-0" />
          </div>
          <div className="p-2.5 rounded-xl bg-[#f4f8f7] border border-slate-200/70 flex items-center justify-between">
            <div>
              <span className="font-bold text-slate-800 block">2. Approve Slab Rates</span>
              <span className="text-[11px] text-slate-500">Lock B2B price & stock</span>
            </div>
            <ArrowRight size={14} className="text-[#0f766e] shrink-0" />
          </div>
          <div className="p-2.5 rounded-xl bg-[#f4f8f7] border border-slate-200/70 flex items-center justify-between">
            <div>
              <span className="font-bold text-slate-800 block">3. Dispatch (DC / Vehicle)</span>
              <span className="text-[11px] text-slate-500">FPO Vehicle, Courier, or Pickup</span>
            </div>
            <ArrowRight size={14} className="text-[#0f766e] shrink-0" />
          </div>
          <div className="p-2.5 rounded-xl bg-[#f4f8f7] border border-slate-200/70">
            <span className="font-bold text-slate-800 block">4. Settle Net-30 Credit</span>
            <span className="text-[11px] text-slate-500">Record NEFT/UTR & issue receipt</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/80 rounded-xl w-full sm:w-fit">
        <button
          onClick={() => setActiveTab('RFQs')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 ${
            activeTab === 'RFQs' ? 'bg-white text-indigo-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          <FileSpreadsheet size={14} />
          <span>Wholesale Rate RFQs ({wholesaleRfqs.length})</span>
          {pendingRfqsCount > 0 && (
            <span className="px-1.5 py-0.2 bg-amber-400 text-slate-950 rounded-full text-[10px] font-extrabold">
              {pendingRfqsCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('Orders')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 ${
            activeTab === 'Orders' ? 'bg-white text-emerald-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          <Building2 size={14} />
          <span>Wholesale Orders & Net-30 Dues ({wholesaleOrders.length})</span>
        </button>
      </div>

      {activeTab === 'RFQs' ? (
        wholesaleRfqs.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
            <FileSpreadsheet size={28} className="mx-auto text-slate-300" />
            <h3 className="text-sm font-bold text-slate-800">No Wholesale RFQs Pending</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              When B2B clients submit custom bulk rate requests from Buyer Portal (/buyer/wholesale), they appear here for approval & stock locking.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {wholesaleRfqs.map(rfq => {
              const client = clients.find(c => c.id === rfq.clientId);
              const credit = computeClientCreditSummary(client, orders);
              return (
                <div key={rfq.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-sm text-slate-900">{rfq.id}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        rfq.status === 'Converted to Order'
                          ? 'bg-emerald-100 text-emerald-800'
                          : rfq.status === 'Quote Approved'
                            ? 'bg-sky-100 text-sky-900'
                            : 'bg-amber-100 text-amber-900'
                      }`}>
                        {rfq.status}
                      </span>
                      {rfq.poNumber && <span className="text-xs font-mono text-indigo-700 font-semibold">PO: {rfq.poNumber}</span>}
                    </div>
                    <p className="text-xs text-slate-700 font-semibold">
                      {rfq.buyerBusinessName || rfq.buyerName} • GSTIN: <span className="font-mono">{rfq.buyerGstNumber || 'N/A'}</span>
                      {client && ` • Avail Credit: ₹${credit.availableCredit.toLocaleString('en-IN')}`}
                    </p>
                    <p className="text-xs text-slate-600">
                      {(rfq.items || []).map(i => `${i.quantity} ${i.unit} × ${i.productName} (@ ₹${i.quotedUnitPrice || i.unitPrice})`).join(' | ')}
                    </p>
                    <p className="text-xs font-bold text-emerald-900 font-mono">
                      Total: ₹{Number(rfq.quotedGrandTotal || rfq.estimatedGrandTotal || 0).toLocaleString('en-IN')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {rfq.status !== 'Converted to Order' && (
                      <>
                        <button
                          onClick={() => handleOpenQuoteModal(rfq)}
                          className="px-3.5 py-2 bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs rounded-xl flex items-center space-x-1.5"
                        >
                          <CheckCircle2 size={14} />
                          <span>{rfq.status === 'Quote Approved' ? 'Revise Quote & Notify' : 'Review & Approve Quote'}</span>
                        </button>
                        <button
                          onClick={() => {
                            const ord = convertRfqToOrder(rfq.id, 'Wholesale Credit (Net 30)');
                            if (ord) navigate(`/agent/orders/${ord.id}`);
                          }}
                          className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl flex items-center space-x-1.5"
                        >
                          <ShoppingCart size={14} />
                          <span>Lock Stock & Create Order</span>
                        </button>
                      </>
                    )}
                    {rfq.convertedOrderId && (
                      <button
                        onClick={() => navigate(`/agent/orders/${rfq.convertedOrderId}`)}
                        className="px-3.5 py-2 bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold text-xs rounded-xl"
                      >
                        Order {rfq.convertedOrderId} →
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <DataTable
          columns={orderColumns}
          data={wholesaleOrders}
          searchPlaceholder="Search wholesale order, PO#, client GSTIN..."
          filterKey="paymentStatus"
          filterOptions={['Credit Approved - Due Net 30', 'Paid', 'COD', 'Payment Submitted - To Verify']}
        />
      )}

      {/* Quote Approval Modal */}
      <Modal
        isOpen={Boolean(quoteModalRfq)}
        onClose={() => setQuoteModalRfq(null)}
        title={`Approve Wholesale Rate Quote (${quoteModalRfq?.id})`}
        subtitle={`${quoteModalRfq?.buyerBusinessName || quoteModalRfq?.buyerName}`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmitQuoteApproval} className="space-y-4 text-xs">
          <div className="space-y-2.5">
            {(quoteModalRfq?.items || []).map(item => (
              <div key={item.productId} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="font-bold text-slate-900 block">{item.productName}</span>
                  <span className="text-[11px] text-slate-500">
                    Qty: {item.quantity} {item.unit} {item.targetUnitPrice ? `• Buyer Target: ₹${item.targetUnitPrice}` : ''}
                  </span>
                </div>
                <div className="w-full sm:w-32">
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Quoted ₹/{item.unit}</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={quotedRates[item.productId] ?? item.unitPrice}
                    onChange={(e) => setQuotedRates(prev => ({ ...prev, [item.productId]: Number(e.target.value) }))}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono font-bold"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Quote Valid Until</label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Remarks</label>
              <input
                type="text"
                value={agentRemarks}
                onChange={(e) => setAgentRemarks(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
            <button type="button" onClick={() => setQuoteModalRfq(null)} className="px-4 py-2 text-slate-600">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 bg-indigo-700 hover:bg-indigo-800 text-white font-bold rounded-xl">
              Approve Quote & Notify Buyer
            </button>
          </div>
        </form>
      </Modal>

      {/* Settle Net-30 Modal */}
      <Modal
        isOpen={Boolean(settleOrder)}
        onClose={() => setSettleOrder(null)}
        title={`Settle Wholesale Credit (Net 30) - ${settleOrder?.id}`}
        subtitle={`Amount Due: ₹${settleOrder?.grandTotal?.toLocaleString('en-IN')}`}
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!settleOrder) return;
            const settled = settleWholesaleCreditOrder(settleOrder.id, {
              settledAmount: settleOrder.grandTotal,
              paymentRef: settleRef
            });
            const ord = settled || settleOrder;
            setSettleOrder(null);
            setCommsConfig({
              isOpen: true,
              title: `Send Credit Settlement Receipt (${ord.id})`,
              subtitle: `Buyer: ${ord.buyer?.name}`,
              recipientName: ord.buyer?.name || 'Wholesale Partner',
              recipientPhone: ord.buyer?.phone || '+91 98432 55410',
              defaultMessage: buildWholesaleCreditSettlementMessage({
                order: ord,
                settledAmount: ord.grandTotal,
                paymentRef: settleRef,
                fpoName: fpo?.shortTitle || fpo?.name
              }),
              flowTag: 'Wholesale Credit Settlement',
              entityId: ord.id
            });
          }}
          className="space-y-4 text-xs"
        >
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Bank UTR Reference *</label>
            <input
              type="text"
              required
              value={settleRef}
              onChange={(e) => setSettleRef(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
            />
          </div>
          <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
            <button type="button" onClick={() => setSettleOrder(null)} className="px-4 py-2 text-slate-600">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 bg-indigo-700 text-white font-bold rounded-xl">
              Record Payment & Send Receipt
            </button>
          </div>
        </form>
      </Modal>

      {/* Create Wholesale B2B Order Modal */}
      <Modal
        isOpen={isNewOrderModalOpen}
        onClose={() => {
          setIsNewOrderModalOpen(false);
          if (searchParams.get('newOrder')) setSearchParams({});
        }}
        title="New Wholesale B2B Order"
        subtitle="Book a bulk B2B order directly inside Wholesale Desk with FPO Vehicle, Courier, or Self Pickup"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const client = clients.find(c => c.id === newOrderForm.clientId);
            const product = products.find(p => p.id === newOrderForm.productId);
            if (!client || !product) return;
            const qty = Math.max(1, Number(newOrderForm.quantity) || 1);
            const rate = Number(newOrderForm.unitPrice || product.salesPrice || 0);
            const subtotal = qty * rate;
            const gstAmount = Math.round(subtotal * 0.05);
            const freight = Number(newOrderForm.deliveryCharges) || 0;
            const grandTotal = subtotal + gstAmount + freight;

            const created = createManualOrder({
              orderCategory: 'Wholesale B2B',
              orderType: 'Wholesale B2B (Agent Booking)',
              poNumber: newOrderForm.poNumber,
              buyerGstNumber: client.gstNumber || '',
              clientId: client.id,
              buyer: {
                id: client.id,
                name: client.businessName || client.name,
                phone: client.phone || '+91 98432 55410',
                address: client.address || client.district || 'Coimbatore',
                district: client.district || 'Tamil Nadu',
                gstNumber: client.gstNumber || ''
              },
              items: [
                {
                  productId: product.id,
                  productName: product.name,
                  quantity: qty,
                  unit: product.unit || 'KG',
                  price: rate,
                  unitPrice: rate,
                  total: subtotal,
                  scenario: product.scenario || 'Scenario B',
                  sellerName: product.sellerName || fpo?.shortTitle || 'Velaan Bay FPO'
                }
              ],
              scenario: product.scenario || 'Scenario B',
              subtotal,
              gstAmount,
              deliveryCharges: freight,
              grandTotal,
              deliveryMode: newOrderForm.deliveryMode,
              vehicleNumber: newOrderForm.deliveryMode === 'FPO Vehicle Dispatch (DC + Gatepass)' ? newOrderForm.vehicleNumber : '',
              paymentMode: newOrderForm.paymentMode,
              paymentStatus: newOrderForm.paymentMode === 'Paid (NEFT / RTGS)' ? 'Paid' : 'Credit Approved - Due Net 30'
            });

            if (created) {
              setIsNewOrderModalOpen(false);
              setActiveTab('Orders');
              if (searchParams.get('newOrder')) setSearchParams({});
            }
          }}
          className="space-y-4 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">B2B Client *</label>
              <select
                required
                value={newOrderForm.clientId}
                onChange={(e) => setNewOrderForm({ ...newOrderForm, clientId: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
              >
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.businessName || c.name} ({c.district})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Buyer PO Reference</label>
              <input
                type="text"
                value={newOrderForm.poNumber}
                onChange={(e) => setNewOrderForm({ ...newOrderForm, poNumber: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label className="block font-semibold text-slate-700 mb-1">Produce *</label>
              <select
                required
                value={newOrderForm.productId}
                onChange={(e) => {
                  const prod = products.find(p => p.id === e.target.value);
                  setNewOrderForm({
                    ...newOrderForm,
                    productId: e.target.value,
                    unitPrice: Number(prod?.salesPrice || 0)
                  });
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
              >
                {products.filter(p => p.status === 'Published').map(p => (
                  <option key={p.id} value={p.id}>{p.name} ({p.availableQuantity} {p.unit})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Bulk Quantity *</label>
              <input
                type="number"
                min={1}
                required
                value={newOrderForm.quantity}
                onChange={(e) => setNewOrderForm({ ...newOrderForm, quantity: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Agreed Rate (₹) *</label>
              <input
                type="number"
                min={1}
                required
                value={newOrderForm.unitPrice}
                onChange={(e) => setNewOrderForm({ ...newOrderForm, unitPrice: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">B2B Delivery & DC Mode *</label>
              <select
                value={newOrderForm.deliveryMode}
                onChange={(e) => {
                  const mode = e.target.value;
                  setNewOrderForm({
                    ...newOrderForm,
                    deliveryMode: mode,
                    deliveryCharges: mode === 'Buyer Pickup from Supplier Site' ? 0 : mode === 'FPO Vehicle Dispatch (DC + Gatepass)' ? 500 : 350
                  });
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
              >
                <option value="FPO Vehicle Dispatch (DC + Gatepass)">FPO Vehicle Dispatch (DC + Gatepass)</option>
                <option value="Courier Delivery">Courier Delivery (+₹350)</option>
                <option value="Buyer Pickup from Supplier Site">Buyer Self Pickup (₹0)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Payment & Credit Terms</label>
              <select
                value={newOrderForm.paymentMode}
                onChange={(e) => setNewOrderForm({ ...newOrderForm, paymentMode: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
              >
                <option value="Wholesale Credit (Net 30)">Wholesale Credit (Net 30)</option>
                <option value="Paid (NEFT / RTGS)">Paid (NEFT / RTGS)</option>
              </select>
            </div>
          </div>

          {newOrderForm.deliveryMode === 'FPO Vehicle Dispatch (DC + Gatepass)' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-teal-50/70 border border-teal-200">
              <div>
                <label className="block font-semibold text-[#042428] mb-1">FPO Vehicle #</label>
                <input
                  type="text"
                  value={newOrderForm.vehicleNumber}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, vehicleNumber: e.target.value })}
                  className="w-full px-3 py-1.5 bg-white border border-teal-200 rounded-lg font-mono font-bold"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#042428] mb-1">Vehicle Freight Charge (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={newOrderForm.deliveryCharges}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, deliveryCharges: Number(e.target.value) })}
                  className="w-full px-3 py-1.5 bg-white border border-teal-200 rounded-lg font-mono font-bold"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setIsNewOrderModalOpen(false);
                if (searchParams.get('newOrder')) setSearchParams({});
              }}
              className="px-4 py-2 text-slate-600 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#0f766e] hover:bg-[#0d5f59] text-white font-bold rounded-xl shadow-xs"
            >
              Create Wholesale B2B Order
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
        recipientRole="Buyer"
        defaultMessage={commsConfig.defaultMessage}
        flowTag={commsConfig.flowTag}
        entityId={commsConfig.entityId}
      />
    </div>
  );
};

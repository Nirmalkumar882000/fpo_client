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
  AlertCircle
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';

export const OrdersList = () => {
  const { orders, confirmOrder, verifyPayment, cancelOrder, generateDeliveryChallan, markOrderDelivered } = useApp();
  const navigate = useNavigate();

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isDcModalOpen, setIsDcModalOpen] = useState(false);
  const [vehicleNumber, setVehicleNumber] = useState('TN-38-BZ-4102');
  const [driverName, setDriverName] = useState('S. Murugan (FPO Field Team)');
  const [driverPhone, setDriverPhone] = useState('+91 96299 55667');
  const [deliveryMethod, setDeliveryMethod] = useState('FPO Delivery Vehicle');

  const handleOpenDcModal = (order) => {
    setSelectedOrder(order);
    setDeliveryMethod(order.deliveryMode === 'Buyer Pickup from Supplier Site' ? 'Buyer Pickup' : 'FPO Delivery Vehicle');
    setIsDcModalOpen(true);
  };

  const handleConfirmDc = (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    generateDeliveryChallan(selectedOrder.id, {
      vehicleNumber,
      driverName,
      driverPhone,
      deliveryMethod
    });
    setIsDcModalOpen(false);
  };

  const columns = [
    {
      header: 'Order ID & Date',
      accessor: 'id',
      render: (row) => (
        <div>
          <span className="font-mono font-bold text-slate-900">{row.id}</span>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {new Date(row.date).toLocaleDateString()}
          </p>
        </div>
      )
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
            <div key={idx} className="font-medium text-slate-800">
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
        if (row.paymentStatus === 'COD') badge = 'bg-blue-50 text-blue-800 border border-blue-200';

        return (
          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${badge}`}>
            {row.paymentStatus}
          </span>
        );
      }
    },
    {
      header: 'Order Lifecycle Status',
      accessor: 'orderStatus',
      render: (row) => {
        let badge = 'bg-slate-100 text-slate-700';
        if (row.orderStatus === 'Confirmed' || row.orderStatus === 'Payment Verified') badge = 'bg-blue-50 text-blue-800';
        if (row.orderStatus === 'DC Generated') badge = 'bg-purple-50 text-purple-800';
        if (row.orderStatus === 'Delivered') badge = 'bg-emerald-50 text-emerald-800';
        if (row.orderStatus === 'Cancelled') badge = 'bg-rose-50 text-rose-800';

        return (
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${badge}`}>
            {row.orderStatus}
          </span>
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
              onClick={() => verifyPayment(row.id, true)}
              className="px-2 py-1 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-lg transition"
              title="Verify Agent QR Bank Receipt (F23)"
            >
              Verify Pay
            </button>
          )}

          {/* Confirm Order (F11) */}
          {row.orderStatus === 'Pending' && (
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
              className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-lg transition flex items-center space-x-1"
            >
              <Truck size={13} />
              <span>Issue DC (F12)</span>
            </button>
          )}

          {/* Mark Delivered (F13/F14) */}
          {row.orderStatus === 'DC Generated' && (
            <button
              onClick={() => markOrderDelivered(row.id)}
              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-lg transition"
            >
              Mark Delivered
            </button>
          )}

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
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Order Fulfilment Pipeline</h1>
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

      {/* Orders Table */}
      <DataTable
        columns={columns}
        data={orders}
        searchPlaceholder="Search order ID, buyer, produce, status..."
        filterKey="orderStatus"
        filterOptions={['Pending', 'Confirmed', 'Payment Verified', 'DC Generated', 'Delivered', 'Cancelled']}
      />

      {/* Generate Delivery Challan Modal (F12) */}
      <Modal
        isOpen={isDcModalOpen}
        onClose={() => setIsDcModalOpen(false)}
        title={`Generate Delivery Challan (DC) - ${selectedOrder?.id}`}
        subtitle={`Buyer: ${selectedOrder?.buyer?.name} • Destination: ${selectedOrder?.buyer?.district}`}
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Vehicle Number</label>
              <input
                type="text"
                required
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Driver / Logistics Staff</label>
              <input
                type="text"
                required
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Driver Phone Number</label>
            <input
              type="text"
              required
              value={driverPhone}
              onChange={(e) => setDriverPhone(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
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
              <span>Issue DC & Reduce Physical Stock (F12/F13)</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

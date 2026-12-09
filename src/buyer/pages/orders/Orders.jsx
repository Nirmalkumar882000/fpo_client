import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Truck,
  Eye,
  FileText,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Package
} from 'lucide-react';
import { useBuyer } from '../../context/BuyerContext';

export const Orders = () => {
  const { orders, invoices = [] } = useBuyer();
  const invoiceFor = (order) => invoices.find(i => i.orderId === order.id || i.id === order.invoiceId);
  const navigate = useNavigate();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">My Farm Produce Orders</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Track procurement status, delivery challans, tax invoices, and lodged quality complaints
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-3">
          <Package className="w-12 h-12 text-slate-300 mx-auto" />
          <h2 className="text-base font-bold text-slate-800">No Orders Placed Yet</h2>
          <p className="text-xs text-slate-400">Discover fresh palmyra and agricultural produce from our member farmers.</p>
          <Link
            to="/buyer/shop"
            className="inline-block px-5 py-2 bg-emerald-700 text-white font-bold text-xs rounded-xl"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4 hover:shadow-md transition"
            >
              {/* Order Header */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-3 border-b border-slate-100 gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <span className="font-mono font-bold text-slate-900 text-sm">{order.id}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    order.scenario === 'Scenario A' ? 'bg-emerald-50 text-emerald-800' : 'bg-sky-50 text-sky-800'
                  }`}>
                    {order.scenario}
                  </span>
                  <span className="text-slate-400 font-mono">
                    {new Date(order.date).toLocaleDateString()}
                  </span>
                  {order.paymentStatus === 'Payment Submitted - To Verify' && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                      Payment Under Verification
                    </span>
                  )}
                  {order.paymentStatus === 'Payment Rejected' && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-800 border border-rose-200">
                      Payment Rejected - Re-upload
                    </span>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    order.orderStatus === 'Delivered' || order.status === 'Delivered'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : (order.orderStatus === 'DC Generated' || order.orderStatus === 'Order Fulfilled') || order.status === 'Dispatched'
                      ? 'bg-purple-50 text-purple-800 border border-purple-200'
                      : order.orderStatus === 'Confirmed' || order.status === 'Confirmed'
                      ? 'bg-blue-50 text-blue-800 border border-blue-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}>
                    {order.orderStatus || order.status || 'Pending'}
                  </span>
                  <span className="font-bold text-slate-900 text-sm">
                    ₹{(order.grandTotal || order.totalAmount || order.total || 0).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Items & Status Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                <div className="md:col-span-2 space-y-2">
                  {order.items?.map((item, idx) => (
                    <div key={idx} className="flex items-center space-x-3 text-xs">
                      {item.image && (
                        <img
                          src={item.image}
                          alt={item.productName}
                          className="w-12 h-12 rounded-lg object-cover border border-slate-200"
                        />
                      )}
                      <div>
                        <p className="font-bold text-slate-900">{item.productName || item.name || 'Pure Agricultural Produce'}</p>
                        <p className="text-slate-500 text-[11px]">
                          {item.quantity} {item.unit || 'KG'} × ₹{Number(item.unitPrice || item.price || 100).toLocaleString()} • {order.deliveryMode || order.deliveryType || 'Standard'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row md:flex-col justify-center gap-2 text-xs">
                  <Link
                    to={`/buyer/orders/${order.id}`}
                    className="py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-bold rounded-xl text-center transition flex items-center justify-center space-x-1"
                  >
                    <Eye size={14} />
                    <span>View Order Details</span>
                  </Link>

                  {invoiceFor(order) ? (
                    <Link
                      to={`/buyer/invoices?invoice=${invoiceFor(order).id}`}
                      className="py-2 px-3 border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold rounded-xl text-center transition flex items-center justify-center space-x-1"
                    >
                      <FileText size={14} />
                      <span>{invoiceFor(order).invoiceType === 'Proforma Invoice' ? 'View Proforma Invoice' : 'Download Tax Invoice'}</span>
                    </Link>
                  ) : (
                    <span className="py-2 px-3 bg-slate-50 text-slate-400 font-semibold rounded-xl text-center flex items-center justify-center space-x-1">
                      <Clock size={14} />
                      <span>Invoice after payment verification</span>
                    </span>
                  )}

                  <Link
                    to={`/buyer/complaints?orderId=${order.id}`}
                    className="py-1.5 px-3 text-slate-500 hover:text-rose-600 text-center transition text-[11px]"
                  >
                    Lodge Quality Complaint (F15/F25)
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

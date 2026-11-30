import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, Truck, FileText, ShoppingBag } from 'lucide-react';

export const PaymentSuccess = () => {
  const location = useLocation();
  const order = location.state?.order;

  return (
    <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-6">
      <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-800 mx-auto flex items-center justify-center animate-in zoom-in duration-300">
        <CheckCircle2 size={36} />
      </div>

      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Order Placed Successfully!</h1>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          Thank you for choosing Velaan Bay. Your order has been registered in the FPO processing pipeline.
        </p>
      </div>

      {order && (
        <div className="p-5 bg-white rounded-2xl border border-slate-200 text-left text-xs space-y-2.5 shadow-xs">
          <div className="flex justify-between items-center pb-2 border-b border-slate-100">
            <span className="text-slate-500">Order Reference:</span>
            <span className="font-mono font-bold text-slate-900 text-sm">{order.id}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500">Business Model:</span>
            <span className="font-bold text-emerald-800">{order.scenario}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500">Payment Status:</span>
            <span className="font-semibold text-slate-800">{order.paymentStatus}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500">Delivery Mode:</span>
            <span className="font-semibold text-slate-800">{order.deliveryMode}</span>
          </div>
          <div className="flex justify-between items-center pt-2 border-t border-slate-100 text-sm font-bold">
            <span className="text-slate-800">Grand Total:</span>
            <span className="text-emerald-950">₹{order.grandTotal?.toLocaleString()}</span>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
        <Link
          to="/buyer/orders"
          className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center space-x-1.5"
        >
          <Truck size={15} />
          <span>Track Order Status (F11/F23)</span>
        </Link>
        <Link
          to="/buyer/shop"
          className="px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition flex items-center justify-center space-x-1.5"
        >
          <ShoppingBag size={15} />
          <span>Continue Shopping</span>
        </Link>
      </div>
    </div>
  );
};

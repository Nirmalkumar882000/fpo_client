import React, { useState } from 'react';
import {
  FileText,
  Printer,
  Download,
  CheckCircle2,
  Calendar,
  Building2
} from 'lucide-react';
import { useBuyer } from '../../context/BuyerContext';

export const Invoices = () => {
  const { orders } = useBuyer();
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Tax Invoices Directory</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Download and print official GST invoices for all delivered and confirmed orders
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
          <p className="font-semibold text-slate-600">No invoices generated yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {orders.map((order) => (
            <div
              key={order.id}
              className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4 hover:shadow-md transition flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 text-xs">
                  <span className="font-mono font-bold text-slate-900">
                    INV/VB/{new Date(order.date).getFullYear()}/{order.id.replace('VB-ORD-', '')}
                  </span>
                  <span className="font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded text-[10px]">
                    {order.paymentStatus}
                  </span>
                </div>

                <div className="text-xs space-y-1">
                  <p className="text-slate-400 text-[10px]">Order Reference</p>
                  <p className="font-bold text-slate-800 font-mono">{order.id}</p>
                  <p className="text-slate-500">{order.items?.length} item(s) • {order.scenario}</p>
                </div>

                <div className="text-xs space-y-1">
                  <p className="text-slate-400 text-[10px]">Invoice Total</p>
                  <p className="text-lg font-extrabold text-emerald-950">₹{order.grandTotal?.toLocaleString()}</p>
                </div>
              </div>

              <button
                onClick={() => {
                  setSelectedOrder(order);
                  setIsPrintModalOpen(true);
                }}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition flex items-center justify-center space-x-1.5"
              >
                <Printer size={14} />
                <span>View & Print Tax Invoice (F13)</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Invoice Modal */}
      {isPrintModalOpen && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-3xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl p-4 sm:p-8 overflow-y-auto max-h-[92vh] sm:max-h-[90vh] space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-2 no-print pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">Official Tax Invoice View</h3>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handlePrint}
                  className="px-4 py-1.5 bg-emerald-700 text-white font-bold text-xs rounded-xl"
                >
                  Print
                </button>
                <button
                  onClick={() => setIsPrintModalOpen(false)}
                  className="px-3 py-1.5 border border-slate-200 text-slate-600 font-semibold text-xs rounded-xl hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>

            {/* Printable Invoice */}
            <div className="print-container space-y-6 text-xs text-slate-800 font-sans">
              <div className="flex flex-col sm:flex-row justify-between items-start gap-3 border-b pb-4">
                <div>
                  <span className="text-3xl">🌾</span>
                  <h2 className="text-lg font-bold text-emerald-950">Velaan Bay Farmers Producer Organisation</h2>
                  <p className="text-[11px] text-slate-500">Reg: FPO-TN-2024-88421 • GST: 33AABCV1234F1Z8</p>
                  <p className="text-[11px] text-slate-500">Udumalpet, Tiruppur, Tamil Nadu - 642126</p>
                </div>
                <div className="sm:text-right">
                  <span className="bg-emerald-100 text-emerald-950 px-2 py-0.5 rounded font-bold uppercase text-[10px]">
                    TAX INVOICE
                  </span>
                  <p className="font-mono font-bold text-sm text-slate-900 mt-1">
                    INV/VB/{new Date(selectedOrder.date).getFullYear()}/{selectedOrder.id.replace('VB-ORD-', '')}
                  </p>
                  <p className="text-[10px] text-slate-400">Date: {new Date(selectedOrder.date).toLocaleDateString()}</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border border-slate-200 min-w-[440px]">
                  <thead className="bg-slate-50 font-bold border-b">
                    <tr>
                      <th className="p-2.5">Produce Item</th>
                      <th className="p-2.5">Quantity</th>
                      <th className="p-2.5">Price</th>
                      <th className="p-2.5 text-right">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {selectedOrder.items?.map((item, idx) => {
                      const price = Number(item.unitPrice || item.price || 0);
                      const qty = Number(item.quantity) || 1;
                      const subtotal = Number(item.subtotal ?? item.total ?? (price * qty));
                      return (
                        <tr key={idx}>
                          <td className="p-2.5 font-bold">{item.productName || item.name || 'Pure Agricultural Produce'}</td>
                          <td className="p-2.5">{qty} {item.unit || 'KG'}</td>
                          <td className="p-2.5">₹{price.toLocaleString()}</td>
                          <td className="p-2.5 text-right font-bold">₹{subtotal.toLocaleString()}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Items Subtotal:</span>
                  <span className="font-semibold">₹{(selectedOrder.itemsSubtotal || selectedOrder.subtotal || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Charges:</span>
                  <span className="font-semibold">₹{(selectedOrder.deliveryCharges || selectedOrder.deliveryFee || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Applicable GST ({selectedOrder.gstRate || 0}%):</span>
                  <span className="font-semibold">₹{(selectedOrder.gstAmount || 0).toLocaleString()}</span>
                </div>
                <div className="flex flex-col sm:flex-row justify-between sm:items-baseline gap-1 pt-2 border-t border-slate-200">
                  <span className="text-slate-500">Payment Mode: {selectedOrder.paymentMode}</span>
                  <span className="text-base font-extrabold text-emerald-950">
                    Grand Total: ₹{selectedOrder.grandTotal?.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

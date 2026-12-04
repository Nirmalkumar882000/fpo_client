import React, { useState } from 'react';
import {
  FileText,
  Printer,
  Download,
  Eye,
  IndianRupee,
  CheckCircle2,
  Calendar,
  Building2,
  User
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';

export const InvoiceList = () => {
  const { invoices, fpo } = useApp();
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const columns = [
    {
      header: 'Invoice # & Date',
      accessor: 'invoiceNumber',
      render: (row) => (
        <div>
          <span className="font-mono font-bold text-slate-900">{row.invoiceNumber}</span>
          <p className="text-[11px] text-slate-400 mt-0.5">{row.date}</p>
        </div>
      )
    },
    {
      header: 'Order Reference',
      accessor: 'orderId',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
          {row.orderId}
        </span>
      )
    },
    {
      header: 'Buyer Details',
      accessor: 'buyerDetails',
      render: (row) => (
        <div className="text-xs">
          <p className="font-bold text-slate-800">{row.buyerDetails?.name}</p>
          <p className="text-slate-500 max-w-xs truncate">{row.buyerDetails?.address}</p>
        </div>
      )
    },
    {
      header: 'Amount Details',
      accessor: 'grandTotal',
      render: (row) => (
        <div className="text-xs">
          <span className="font-bold text-slate-900 text-sm">₹{row.grandTotal?.toLocaleString()}</span>
          <p className="text-[10px] text-slate-400">Delivery: ₹{row.deliveryCharge || 0}</p>
        </div>
      )
    },
    {
      header: 'Payment Status',
      accessor: 'paymentStatus',
      render: (row) => (
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
          row.paymentStatus === 'Paid'
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            : 'bg-amber-50 text-amber-800 border border-amber-200'
        }`}>
          {row.paymentStatus}
        </span>
      )
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <button
          onClick={() => {
            setSelectedInvoice(row);
            setIsPrintModalOpen(true);
          }}
          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs rounded-lg transition flex items-center space-x-1"
        >
          <Printer size={13} />
          <span>Print Tax Invoice (F13)</span>
        </button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Invoices & Billing Hub</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Flows F13 & F23
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Official B2B/B2C tax invoices generated upon order dispatch. Contains itemized produce, delivery charges, and GST details.
          </p>
        </div>
      </div>

      {/* Invoices Table */}
      <DataTable
        columns={columns}
        data={invoices}
        searchPlaceholder="Search invoice #, order ID, buyer..."
        filterKey="paymentStatus"
        filterOptions={['Paid', 'COD', 'Payment Pending']}
      />

      {/* Printable Invoice Modal */}
      <Modal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        title="Official Tax Invoice Document"
        subtitle={`Invoice: ${selectedInvoice?.invoiceNumber} • Order: ${selectedInvoice?.orderId}`}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-6">
          <div className="flex justify-end no-print">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center space-x-1.5"
            >
              <Printer size={15} />
              <span>Print Official Tax Invoice</span>
            </button>
          </div>

          {/* Invoice Document Body */}
          <div className="print-container bg-white p-4 sm:p-8 rounded-2xl border border-slate-300 text-slate-800 font-sans space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-start justify-between gap-3 border-b pb-4 border-slate-300">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-3xl">🌾</span>
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold tracking-tight text-emerald-950">{fpo?.name}</h2>
                    <p className="text-[11px] text-slate-500">Reg: {fpo?.registrationNumber} • GST: {fpo?.gstNumber}</p>
                  </div>
                </div>
                <p className="text-xs text-slate-600 mt-2 max-w-md">{fpo?.address}</p>
                <p className="text-xs text-slate-600">Contact: {fpo?.contactNumber} • Email: {fpo?.email}</p>
              </div>

              <div className="sm:text-right">
                <span className="text-xs font-bold uppercase tracking-wider bg-emerald-100 text-emerald-950 px-3 py-1 rounded inline-block mb-2">
                  TAX INVOICE
                </span>
                <p className="font-mono font-bold text-base text-slate-900">{selectedInvoice?.invoiceNumber}</p>
                <p className="text-xs text-slate-500 mt-0.5">Date: {selectedInvoice?.date}</p>
                <p className="text-xs text-slate-500 font-mono">Order Ref: {selectedInvoice?.orderId}</p>
              </div>
            </div>

            {/* Bill To */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs">
              <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Billed To (Customer):</span>
              <p className="font-bold text-slate-900 text-sm">{selectedInvoice?.buyerDetails?.name}</p>
              <p className="text-slate-600 leading-relaxed mt-0.5">{selectedInvoice?.buyerDetails?.address}</p>
              <p className="text-slate-600 font-mono mt-1">
                Phone: {selectedInvoice?.buyerDetails?.phone} • GSTIN: {selectedInvoice?.buyerDetails?.gst || 'Unregistered'}
              </p>
            </div>

            {/* Produce Items Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-300 min-w-[460px]">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-300">
                  <tr>
                    <th className="p-3">S.No</th>
                    <th className="p-3">Produce Item</th>
                    <th className="p-3">Quantity</th>
                    <th className="p-3">Rate</th>
                    <th className="p-3 text-right">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {selectedInvoice?.items?.map((item, idx) => {
                    const price = Number(item.unitPrice || item.price || 0);
                    const qty = Number(item.quantity) || 1;
                    const subtotal = Number(item.subtotal ?? item.total ?? (price * qty));
                    return (
                      <tr key={idx}>
                        <td className="p-3 font-mono">{idx + 1}</td>
                        <td className="p-3 font-semibold text-slate-900">{item.productName || item.name || 'Pure Agricultural Produce'}</td>
                        <td className="p-3">{qty} {item.unit || 'KG'}</td>
                        <td className="p-3">₹{price.toLocaleString()}/{item.unit || 'KG'}</td>
                        <td className="p-3 text-right font-bold text-slate-900">₹{subtotal.toLocaleString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Calculations & Payment Box */}
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4 text-xs">
              <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100 flex-1 space-y-1">
                <span className="font-bold text-emerald-950">Payment Status: {selectedInvoice?.paymentStatus}</span>
                <p className="text-slate-600">Mode: {selectedInvoice?.paymentMode}</p>
                <p className="text-[10px] text-slate-400">Thank you for supporting smallholder farmers of Velaan Bay.</p>
              </div>

              <div className="w-full sm:w-64 space-y-2">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal:</span>
                  <span className="font-semibold text-slate-800">₹{selectedInvoice?.subtotal?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Charges:</span>
                  <span className="font-semibold text-slate-800">₹{selectedInvoice?.deliveryCharge || 0}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>
                    GST ({selectedInvoice?.gstRate || 0}%{selectedInvoice?.gstAmount > 0 ? ` • CGST ₹${selectedInvoice?.cgst || (selectedInvoice.gstAmount / 2).toFixed(2)} + SGST ₹${selectedInvoice?.sgst || (selectedInvoice.gstAmount / 2).toFixed(2)}` : ' Agri Exempt'}):
                  </span>
                  <span className="font-semibold text-slate-800">₹{(selectedInvoice?.gstAmount || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-300">
                  <span>Grand Total:</span>
                  <span className="text-emerald-950">₹{selectedInvoice?.grandTotal?.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Signature */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 pt-8 text-xs border-t border-slate-200">
              <p className="text-[10px] text-slate-400 max-w-xs">
                This is a computer-generated tax invoice issued by Velaan Bay FPO Agent Portal under statutory FPO guidelines.
              </p>
              <div className="text-center">
                <p className="font-bold text-slate-900">For {fpo?.name}</p>
                <div className="h-10" />
                <p className="text-[10px] text-slate-500">Authorized Accounts Signatory</p>
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

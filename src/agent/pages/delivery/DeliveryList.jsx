import React, { useState } from 'react';
import {
  Truck,
  Printer,
  Eye,
  CheckCircle2,
  Calendar,
  MapPin,
  User,
  ShieldCheck,
  FileText
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';

export const DeliveryList = () => {
  const { deliveries, fpo } = useApp();
  const [selectedDc, setSelectedDc] = useState(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const columns = [
    {
      header: 'Challan # & Date',
      accessor: 'challanNumber',
      render: (row) => (
        <div>
          <span className="font-mono font-bold text-slate-900">{row.challanNumber}</span>
          <p className="text-[11px] text-slate-400 mt-0.5">{row.date}</p>
        </div>
      )
    },
    {
      header: 'Linked Order',
      accessor: 'orderId',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
          {row.orderId}
        </span>
      )
    },
    {
      header: 'Buyer & Destination',
      accessor: 'buyerName',
      render: (row) => (
        <div className="text-xs">
          <p className="font-bold text-slate-800">{row.buyerName}</p>
          <p className="text-slate-500 max-w-xs truncate">{row.deliveryAddress}</p>
        </div>
      )
    },
    {
      header: 'Logistics Details (F12)',
      accessor: 'deliveryMethod',
      render: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-slate-800">{row.deliveryMethod}</p>
          <p className="text-[11px] text-slate-500 font-mono">
            {row.vehicleNumber} • {row.driverName}
          </p>
        </div>
      )
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => (
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
          row.status === 'Delivered' ? 'bg-emerald-50 text-emerald-800' : 'bg-purple-50 text-purple-800'
        }`}>
          {row.status}
        </span>
      )
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end space-x-1.5">
          <button
            onClick={() => {
              setSelectedDc(row);
              setIsPrintModalOpen(true);
            }}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs rounded-lg transition flex items-center space-x-1"
          >
            <Printer size={13} />
            <span>Print DC (F12)</span>
          </button>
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
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Delivery Challans (DC) Master</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Flows F12 & F23
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Every confirmed order generates one official printable Delivery Challan accompanying physical transit.
          </p>
        </div>
      </div>

      {/* Deliveries Table */}
      <DataTable
        columns={columns}
        data={deliveries}
        searchPlaceholder="Search DC number, order ID, buyer, vehicle..."
        filterKey="status"
        filterOptions={['Generated', 'In Transit', 'Delivered']}
      />

      {/* Professional Printable Delivery Challan Modal */}
      <Modal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        title="Delivery Challan Document"
        subtitle={`Challan: ${selectedDc?.challanNumber} • Order: ${selectedDc?.orderId}`}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-6">
          <div className="flex justify-end no-print">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center space-x-1.5"
            >
              <Printer size={15} />
              <span>Print Delivery Challan</span>
            </button>
          </div>

          {/* Printable Container */}
          <div className="print-container bg-white p-8 rounded-2xl border border-slate-300 text-slate-800 font-sans space-y-6">
            {/* Header */}
            <div className="flex items-start justify-between border-b pb-4 border-slate-300">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-3xl">🌾</span>
                  <div>
                    <h2 className="text-xl font-bold tracking-tight text-emerald-950">{fpo?.name}</h2>
                    <p className="text-[11px] text-slate-500">Reg: {fpo?.registrationNumber} • GST: {fpo?.gstNumber}</p>
                  </div>
                </div>
                <p className="text-xs text-slate-600 mt-2 max-w-md">{fpo?.address}</p>
                <p className="text-xs text-slate-600">Contact: {fpo?.contactNumber} • Email: {fpo?.email}</p>
              </div>

              <div className="text-right">
                <span className="text-xs font-bold uppercase tracking-wider bg-slate-100 px-3 py-1 rounded text-slate-800 inline-block mb-2">
                  DELIVERY CHALLAN
                </span>
                <p className="font-mono font-bold text-sm text-slate-900">{selectedDc?.challanNumber}</p>
                <p className="text-xs text-slate-500 mt-0.5">Date: {selectedDc?.date}</p>
                <p className="text-xs text-slate-500 font-mono">Order: {selectedDc?.orderId}</p>
              </div>
            </div>

            {/* Consignor & Consignee */}
            <div className="grid grid-cols-2 gap-6 text-xs">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Dispatch Location / Consignor:</span>
                <p className="font-bold text-slate-800">{selectedDc?.pickupAddress}</p>
                <p className="text-slate-500">Mode: {selectedDc?.deliveryMethod}</p>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Delivery Destination / Consignee:</span>
                <p className="font-bold text-slate-800">{selectedDc?.buyerName}</p>
                <p className="text-slate-600 leading-relaxed">{selectedDc?.deliveryAddress}</p>
                <p className="text-slate-600 font-mono">Phone: {selectedDc?.buyerPhone}</p>
              </div>
            </div>

            {/* Vehicle & Staff */}
            <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100 grid grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-[10px] text-slate-500 block">Vehicle Registration #</span>
                <span className="font-mono font-bold text-emerald-950 text-sm">{selectedDc?.vehicleNumber}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Driver / Transporter</span>
                <span className="font-semibold text-slate-800">{selectedDc?.driverName}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Transporter Phone</span>
                <span className="font-mono text-slate-800">{selectedDc?.driverPhone}</span>
              </div>
            </div>

            {/* Items Table */}
            <div>
              <table className="w-full text-left text-xs border border-slate-300">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-300">
                  <tr>
                    <th className="p-3">S.No</th>
                    <th className="p-3">Produce Description & Variety</th>
                    <th className="p-3">Dispatched Quantity</th>
                    <th className="p-3">Sourced Farm / Supplier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {selectedDc?.items?.map((item, idx) => (
                    <tr key={idx}>
                      <td className="p-3 font-mono">{idx + 1}</td>
                      <td className="p-3 font-semibold text-slate-900">{item.productName}</td>
                      <td className="p-3 font-bold text-slate-800">{item.quantity} {item.unit}</td>
                      <td className="p-3 text-slate-600">{item.supplier}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Notes */}
            <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-600">
              <span className="font-bold">Instructions: </span>
              <span>{selectedDc?.notes || 'Goods delivered in good condition. Verify count/weight at receipt.'}</span>
            </div>

            {/* Signature Blocks */}
            <div className="grid grid-cols-3 gap-6 pt-12 text-center text-xs">
              <div className="border-t border-slate-400 pt-2">
                <p className="font-bold text-slate-800">Prepared by (FPO Dispatch)</p>
                <p className="text-[10px] text-slate-400">Authorised Signatory</p>
              </div>
              <div className="border-t border-slate-400 pt-2">
                <p className="font-bold text-slate-800">Transport Driver Signature</p>
                <p className="text-[10px] text-slate-400">Received for Transit</p>
              </div>
              <div className="border-t border-slate-400 pt-2">
                <p className="font-bold text-slate-800">Receiver / Buyer Signature</p>
                <p className="text-[10px] text-slate-400">Goods Acknowledged</p>
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

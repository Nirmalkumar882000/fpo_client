import React, { useState } from 'react';
import {
  Truck,
  Printer,
  MessageSquare,
  Smartphone,
  CheckCircle2
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { CommsDispatchModal } from '../../components/common/CommsDispatchModal';
import { CommSendButton, useCommLookup, useCommViewer } from '../../components/common/CommDetailModal';
import { buildDeliveryChallanMessage } from '../../../shared/utils/communicationService';

export const DeliveryList = () => {
  const { deliveries, orders, suppliers, fpo, shareDeliveryChallan } = useApp();
  const findSent = useCommLookup();
  const commViewer = useCommViewer();
  const [selectedDc, setSelectedDc] = useState(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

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

  const handlePrint = () => {
    window.print();
  };

  const openShareDcModal = (dc, targetRole) => {
    const linkedOrder = orders.find(o => o.id === dc.orderId);
    const matchedSupplier = suppliers.find(
      s =>
        s.id === dc.supplierId ||
        s.name === dc.supplierName ||
        s.name === dc.items?.[0]?.supplier
    );

    const isSupplier = targetRole === 'supplier';
    const recipientName = isSupplier
      ? (matchedSupplier?.name || dc.supplierName || dc.items?.[0]?.supplier || 'Supplier')
      : dc.buyerName;
    const recipientPhone = isSupplier
      ? (matchedSupplier?.mobile || '+91 94431 82740')
      : (dc.buyerPhone || '+91 98433 12901');

    setCommsConfig({
      isOpen: true,
      title: isSupplier
        ? `Share DC with Supplier (SMS / WhatsApp Web)`
        : `Send DC to Buyer (SMS / WhatsApp Web)`,
      subtitle: `${dc.challanNumber} • Mode: ${dc.deliveryMethod}`,
      recipientName,
      recipientPhone,
      recipientRole: isSupplier ? 'Supplier' : 'Buyer',
      defaultMessage: buildDeliveryChallanMessage({
        dc,
        order: linkedOrder,
        targetRole,
        supplier: matchedSupplier,
        fpoName: fpo?.shortTitle || fpo?.name
      }),
      dcId: dc.id,
      entityId: dc.challanNumber
    });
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
      header: 'Delivery Mode & Recipient Rule (F12)',
      accessor: 'deliveryMethod',
      render: (row) => {
        const mode = (row.deliveryMethod || '').toLowerCase();
        const isPickup = mode.includes('pickup');
        const isSupplierSend = mode.includes('supplier') && !isPickup;
        return (
          <div className="text-xs space-y-0.5">
            <p className="font-semibold text-slate-800">{row.deliveryMethod}</p>
            <p className="text-[10px] font-bold text-emerald-700">
              {isPickup
                ? 'Rule: Send DC to Buyer (Farm Pickup)'
                : isSupplierSend
                ? 'Rule: Share DC with Supplier (Dispatch)'
                : 'Rule: Send DC to Buyer & Driver'}
            </p>
            {row.shareHistory?.length > 0 && (
              <span className="inline-flex items-center space-x-1 text-[10px] bg-emerald-50 text-emerald-800 px-1.5 py-0.5 rounded border border-emerald-200 font-semibold">
                <CheckCircle2 size={10} />
                <span>
                  Shared ({row.shareHistory[0].recipientRole} via {row.shareHistory[0].channel})
                </span>
              </span>
            )}
          </div>
        );
      }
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
      header: 'DC Share (SMS / WhatsApp) & Print',
      className: 'text-right',
      render: (row) => {
        const mode = (row.deliveryMethod || '').toLowerCase();
        const isSupplierSend = mode.includes('supplier') && !mode.includes('pickup');
        return (
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {isSupplierSend ? (
              <>
                <CommSendButton
                  sent={findSent(row.challanNumber, { role: 'Supplier' })}
                  onView={(rec) => commViewer.open(rec, () => openShareDcModal(row, 'supplier'))}
                  label="Supplier"
                >
                  <button
                    onClick={() => openShareDcModal(row, 'supplier')}
                    className="px-2.5 py-1.5 bg-[#128C7E] hover:bg-[#075E54] text-white font-bold text-xs rounded-lg transition flex items-center space-x-1 shadow-2xs"
                    title="Share DC with Supplier via WhatsApp Web or SMS"
                  >
                    <MessageSquare size={12} />
                    <span>Share DC to Supplier</span>
                  </button>
                </CommSendButton>
                <CommSendButton
                  sent={findSent(row.challanNumber, { role: 'Buyer' })}
                  onView={(rec) => commViewer.open(rec, () => openShareDcModal(row, 'buyer'))}
                  label="Buyer"
                >
                  <button
                    onClick={() => openShareDcModal(row, 'buyer')}
                    className="px-2 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 font-semibold text-xs rounded-lg transition"
                    title="Also notify Buyer"
                  >
                    Buyer SMS/WA
                  </button>
                </CommSendButton>
              </>
            ) : (
              <>
                <CommSendButton
                  sent={findSent(row.challanNumber, { role: 'Buyer' })}
                  onView={(rec) => commViewer.open(rec, () => openShareDcModal(row, 'buyer'))}
                  label="Buyer"
                >
                  <button
                    onClick={() => openShareDcModal(row, 'buyer')}
                    className="px-2.5 py-1.5 bg-[#128C7E] hover:bg-[#075E54] text-white font-bold text-xs rounded-lg transition flex items-center space-x-1 shadow-2xs"
                    title="Send DC to Buyer via WhatsApp Web or SMS"
                  >
                    <MessageSquare size={12} />
                    <span>Send DC to Buyer</span>
                  </button>
                </CommSendButton>
                <CommSendButton
                  sent={findSent(row.challanNumber, { role: 'Supplier' })}
                  onView={(rec) => commViewer.open(rec, () => openShareDcModal(row, 'supplier'))}
                  label="Supplier"
                >
                  <button
                    onClick={() => openShareDcModal(row, 'supplier')}
                    className="px-2 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-xs rounded-lg transition"
                    title="Share DC with Supplier"
                  >
                    Supplier SMS/WA
                  </button>
                </CommSendButton>
              </>
            )}

            <button
              onClick={() => {
                setSelectedDc(row);
                setIsPrintModalOpen(true);
              }}
              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs rounded-lg transition flex items-center space-x-1"
            >
              <Printer size={13} />
              <span>Print</span>
            </button>
          </div>
        );
      }
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Dispatch Management</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Flows F12 & F23
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Delivery-mode-aware DC dispatch: send DC to Buyer via SMS/WhatsApp Web on Buyer Pickup, or share DC with Supplier when Supplier sends the produce.
          </p>
        </div>
      </div>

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
          <div className="flex flex-wrap justify-between items-center gap-2 no-print bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => selectedDc && openShareDcModal(selectedDc, 'buyer')}
                className="px-3 py-1.5 bg-[#128C7E] hover:bg-[#075E54] text-white font-bold text-xs rounded-lg transition flex items-center space-x-1.5"
              >
                <MessageSquare size={13} />
                <span>Send DC to Buyer (SMS / WhatsApp Web)</span>
              </button>
              <button
                onClick={() => selectedDc && openShareDcModal(selectedDc, 'supplier')}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg transition flex items-center space-x-1.5"
              >
                <Smartphone size={13} />
                <span>Share DC with Supplier (SMS / WhatsApp Web)</span>
              </button>
            </div>
            <button
              onClick={handlePrint}
              className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-lg shadow-sm transition flex items-center space-x-1.5"
            >
              <Printer size={14} />
              <span>Print DC</span>
            </button>
          </div>

          <div className="print-container bg-white p-4 sm:p-8 rounded-2xl border border-slate-300 text-slate-800 font-sans space-y-6">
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
                <span className="text-xs font-bold uppercase tracking-wider bg-slate-100 px-3 py-1 rounded text-slate-800 inline-block mb-2">
                  DELIVERY CHALLAN
                </span>
                <p className="font-mono font-bold text-sm text-slate-900">{selectedDc?.challanNumber}</p>
                <p className="text-xs text-slate-500 mt-0.5">Date: {selectedDc?.date}</p>
                <p className="text-xs text-slate-500 font-mono">Order: {selectedDc?.orderId}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 text-xs">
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

            <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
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

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-300 min-w-[480px]">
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

            <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-600">
              <span className="font-bold">Instructions: </span>
              <span>{selectedDc?.notes || 'Goods delivered in good condition. Verify count/weight at receipt.'}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 sm:pt-12 text-center text-xs">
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

      {commViewer.modal}

      <CommsDispatchModal
        isOpen={commsConfig.isOpen}
        onClose={() => setCommsConfig(prev => ({ ...prev, isOpen: false }))}
        title={commsConfig.title}
        subtitle={commsConfig.subtitle}
        recipientName={commsConfig.recipientName}
        recipientPhone={commsConfig.recipientPhone}
        recipientRole={commsConfig.recipientRole}
        defaultMessage={commsConfig.defaultMessage}
        flowTag="F12 Delivery Challan Share"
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

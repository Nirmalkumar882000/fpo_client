import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  MessageSquare,
  ExternalLink,
  CheckCircle2
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { CommsDispatchModal } from '../../components/common/CommsDispatchModal';
import { CommSendButton, useCommLookup, useCommViewer } from '../../components/common/CommDetailModal';
import { buildComplaintNoticeMessage } from '../../../shared/utils/communicationService';

export const ComplaintsList = () => {
  const { complaints, suppliers, orders, fpo, resolveComplaint } = useApp();
  const findSent = useCommLookup();
  const commViewer = useCommViewer();

  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [isValid, setIsValid] = useState(true);
  const [outcome, setOutcome] = useState('Replacement Batch');
  const [notes, setNotes] = useState('');

  // SMS / WhatsApp Web Dispatch Modal
  const [commsConfig, setCommsConfig] = useState({
    isOpen: false,
    title: '',
    subtitle: '',
    recipientName: '',
    recipientPhone: '',
    recipientRole: 'Supplier',
    defaultMessage: '',
    entityId: ''
  });

  const handleOpenResolve = (comp) => {
    setSelectedComplaint(comp);
    setIsValid(comp.isValid !== undefined ? comp.isValid : true);
    setOutcome(comp.outcome && comp.outcome !== 'Pending' ? comp.outcome : 'Replacement Batch');
    setNotes(comp.investigationNotes || '');
    setIsResolveModalOpen(true);
  };

  const openComplaintComms = (comp, targetRole = 'supplier', verdict = comp.isValid ?? true, resOutcome = comp.outcome, resNotes = comp.investigationNotes, tagAction = comp.tagActionTaken) => {
    const supplier = suppliers.find(s => s.id === comp.supplierId || s.name === comp.supplierName);
    const linkedOrder = orders.find(o => o.id === comp.orderId);
    const isSup = targetRole === 'supplier';

    setCommsConfig({
      isOpen: true,
      title: isSup
        ? `F15/F25: Inform Supplier on Complaint (${comp.id})`
        : `F15/F25: Inform Buyer of Resolution (${comp.id})`,
      subtitle: `${comp.orderId} • ${comp.productName}`,
      recipientName: isSup ? (supplier?.name || comp.supplierName) : comp.buyerName,
      recipientPhone: isSup
        ? (supplier?.mobile || '+91 94431 82740')
        : (linkedOrder?.buyer?.phone || '+91 98433 12901'),
      recipientRole: isSup ? 'Supplier' : 'Buyer',
      defaultMessage: buildComplaintNoticeMessage({
        complaint: comp,
        targetRole,
        isValid: verdict,
        outcome: resOutcome,
        tagAction,
        notes: resNotes,
        fpoName: fpo?.shortTitle || fpo?.name
      }),
      entityId: comp.id
    });
  };

  const handleSaveResolution = (e) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    resolveComplaint(selectedComplaint.id, isValid, outcome, notes);
    setIsResolveModalOpen(false);

    const tagAction =
      selectedComplaint.scenario === 'Scenario A' && isValid
        ? 'FPO & GI Tags Removed from Supplier Listing'
        : 'No Tag Change';

    openComplaintComms(selectedComplaint, 'supplier', isValid, outcome, notes, tagAction);
  };

  const columns = [
    {
      header: 'Complaint ID & Date',
      accessor: 'id',
      render: (row) => (
        <div>
          <span className="font-mono font-bold text-slate-900">{row.id}</span>
          <p className="text-[11px] text-slate-400 mt-0.5">{row.complaintDate}</p>
        </div>
      )
    },
    {
      header: 'Order & Buyer',
      accessor: 'orderId',
      render: (row) => (
        <div className="text-xs">
          <Link to={`/agent/orders/${row.orderId}`} className="font-mono font-bold text-emerald-800 hover:underline">
            {row.orderId}
          </Link>
          <p className="text-slate-500">{row.buyerName}</p>
        </div>
      )
    },
    {
      header: 'Crop & Supplier',
      accessor: 'productName',
      render: (row) => (
        <div className="text-xs">
          <span className="font-bold text-slate-900">{row.productName}</span>
          <p className="text-[10px] text-slate-500">{row.supplierName}</p>
          <span className={`inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold ${
            row.scenario === 'Scenario A' ? 'bg-emerald-50 text-emerald-800' : 'bg-sky-50 text-sky-800'
          }`}>
            {row.scenario}
          </span>
        </div>
      )
    },
    {
      header: 'Tag Governance & Outcome',
      accessor: 'tagActionTaken',
      render: (row) => (
        <div className="space-y-1 text-xs">
          <span className={`px-2 py-0.5 rounded text-[11px] font-bold inline-block ${
            row.tagActionTaken?.includes('Removed')
              ? 'bg-rose-50 text-rose-800 border border-rose-200'
              : 'bg-slate-100 text-slate-600'
          }`}>
            {row.tagActionTaken || 'Pending'}
          </span>
          {row.outcome && row.outcome !== 'Pending' && (
            <p className="text-[10px] text-emerald-700 font-bold">Outcome: {row.outcome}</p>
          )}
        </div>
      )
    },
    {
      header: 'Action Recorded Against (F15 Step 6)',
      accessor: 'status',
      render: (row) => {
        const matchedSup = suppliers.find(s => s.id === row.supplierId || s.name === row.supplierName);
        return (
          <div className="text-[11px] space-y-1">
            <span className={`font-bold block ${
              row.status?.includes('Valid') ? 'text-rose-700' : 'text-slate-800'
            }`}>
              {row.status}
            </span>
            <div className="flex flex-wrap gap-1">
              <Link
                to={`/agent/orders/${row.orderId}`}
                className="px-1.5 py-0.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded font-semibold inline-flex items-center space-x-0.5"
              >
                <span>Order Timeline</span>
                <ExternalLink size={9} />
              </Link>
              {matchedSup && (
                <Link
                  to={`/agent/suppliers/${matchedSup.id}`}
                  className="px-1.5 py-0.5 bg-amber-50 text-amber-800 hover:bg-amber-100 rounded font-semibold inline-flex items-center space-x-0.5"
                >
                  <span>Supplier Log</span>
                  <ExternalLink size={9} />
                </Link>
              )}
              <Link
                to="/agent/reports"
                className="px-1.5 py-0.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded font-semibold inline-flex items-center space-x-0.5"
              >
                <span>Audit Report</span>
                <ExternalLink size={9} />
              </Link>
            </div>
          </div>
        );
      }
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end space-x-1.5">
          <CommSendButton
            sent={findSent(row.id, { role: 'Supplier' })}
            onView={(rec) => commViewer.open(rec, () => openComplaintComms(row, 'supplier'))}
            label="Supplier"
          >
            <button
              onClick={() => openComplaintComms(row, 'supplier')}
              className="px-2 py-1 bg-[#128C7E]/10 hover:bg-[#128C7E]/20 text-[#075E54] font-semibold text-xs rounded-lg transition flex items-center space-x-1"
              title="Notify Supplier via SMS or WhatsApp Web"
            >
              <MessageSquare size={12} />
              <span>SMS / WA</span>
            </button>
          </CommSendButton>
          <button
            onClick={() => handleOpenResolve(row)}
            className="px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-xs rounded-lg transition"
          >
            Investigate & Decide
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Complaints & Tag Governance</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Flows F15 & F25
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Scenario A valid complaints suspend FPO & GI listing tags (F15 Step 4) and record the outcome against the <strong>Supplier Record</strong>, <strong>Order Timeline</strong>, and <strong>Audit Reports</strong> (F15 Step 6).
          </p>
        </div>
      </div>

      {/* Traceability Info Strip */}
      <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-2xl text-xs text-emerald-950 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          <CheckCircle2 size={16} className="text-emerald-700 shrink-0" />
          <span>
            <strong>Where F15 Actions Are Recorded:</strong> (1) Catalogue Product Tags updated immediately • (2) Recorded on Supplier Profile &rarr; Complaints Log • (3) Logged on Order Fulfillment Timeline &bull; (4) Archived in Audit Reports (`/agent/reports`)
          </span>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={complaints}
        searchPlaceholder="Search complaint ID, order, crop, buyer..."
      />

      {/* Resolve Complaint Modal */}
      <Modal
        isOpen={isResolveModalOpen}
        onClose={() => setIsResolveModalOpen(false)}
        title={`Investigate Complaint: ${selectedComplaint?.id}`}
        subtitle={`Scenario: ${selectedComplaint?.scenario} • Produce: ${selectedComplaint?.productName}`}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveResolution} className="space-y-4">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
            <div className="flex flex-wrap justify-between gap-1">
              <span className="text-slate-500">Buyer Issue:</span>
              <span className="font-bold text-rose-800">{selectedComplaint?.category}</span>
            </div>
            <p className="text-slate-600 leading-relaxed bg-white p-2 rounded border border-slate-200">
              "{selectedComplaint?.description}"
            </p>
            {selectedComplaint?.photos?.[0] && (
              <div className="pt-2">
                <span className="text-[10px] text-slate-400 block mb-1">Attached Photo Evidence:</span>
                <img
                  src={selectedComplaint.photos[0]}
                  alt="Defect photo"
                  className="rounded-lg max-h-36 object-cover border border-slate-200"
                />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
              Investigation Verdict (Decision D18 / D29)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIsValid(true)}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                  isValid
                    ? 'bg-rose-700 text-white border-rose-700 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Complaint Valid (Defect Found)
              </button>
              <button
                type="button"
                onClick={() => setIsValid(false)}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                  !isValid
                    ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Complaint Rejected (Normal Transit)
              </button>
            </div>

            {isValid && selectedComplaint?.scenario === 'Scenario A' && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-950 flex items-start space-x-2">
                <ShieldAlert size={16} className="text-rose-600 shrink-0 mt-0.5" />
                <p>
                  <strong>Flow F15 Rules (Steps 4 & 6):</strong> Marking this Scenario A complaint as Valid removes FPO & GI tags from the supplier's catalogue listing, records the violation against the Supplier & Order, and notifies the supplier via SMS/WhatsApp Web.
                </p>
              </div>
            )}
          </div>

          {isValid && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Buyer Remediation Outcome</label>
              <select
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold"
              >
                <option value="Replacement Batch">Replacement Produce Batch Dispatched</option>
                <option value="Credit Note">Credit Note Issued to Buyer Ledger</option>
                <option value="Full Refund">Full Payment Refund Processed</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Investigation Notes & Action Plan</label>
            <textarea
              rows={2}
              required
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="e.g. Batch inspected. Moisture ingress occurred during transit. Agreed on replacement."
            />
          </div>

          <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsResolveModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-semibold rounded-xl hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-sm transition"
            >
              Record Decision & Notify Supplier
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
        recipientRole={commsConfig.recipientRole}
        defaultMessage={commsConfig.defaultMessage}
        flowTag="F15/F25 Complaint Notice"
        entityId={commsConfig.entityId}
      />
    </div>
  );
};

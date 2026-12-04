import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  ClipboardCheck,
  Smartphone,
  Monitor,
  UserCheck,
  MessageSquare,
  MapPin,
  Upload,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { CommsDispatchModal } from '../../components/common/CommsDispatchModal';
import { buildQcNotificationMessage } from '../../../shared/utils/communicationService';
import { resolveProduceImage } from '../../../shared/utils/produceImageResolver';

const QC_STAFF_LIST = [
  'M. Thangavel (QC Officer)',
  'R. Karthikeyan (Field & QC Officer)',
  'S. Priya (Lead Agronomist)',
  'K. Aravind (Mobile QC Inspector)'
];

export const QualityControlList = () => {
  const [searchParams] = useSearchParams();
  const preselectedOfferId = searchParams.get('offerId');
  const startInMobile = searchParams.get('mobile') === 'true';

  const {
    qcRecords,
    offers,
    suppliers,
    fpo,
    assignQcStaff,
    submitQcInspection,
    showToast
  } = useApp();

  const [isModalOpen, setIsModalOpen] = useState(!!preselectedOfferId);
  const [mobileMode, setMobileMode] = useState(startInMobile);
  const [selectedOfferId, setSelectedOfferId] = useState(preselectedOfferId || (offers[0]?.id || ''));

  // Assign QC Staff modal before QC stage
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assignOfferId, setAssignOfferId] = useState('');
  const [assignStaffName, setAssignStaffName] = useState(QC_STAFF_LIST[0]);
  const [assignDate, setAssignDate] = useState(new Date().toISOString().split('T')[0]);
  const [assignQcMode, setAssignQcMode] = useState('Mobile App (On-Farm)');

  // Comms modal for informing supplier on Boxes 3 & 4 (Partial Acceptance / Full Rejection)
  const [commsConfig, setCommsConfig] = useState({
    isOpen: false,
    title: '',
    subtitle: '',
    recipientName: '',
    recipientPhone: '',
    recipientRole: 'Supplier',
    defaultMessage: '',
    flowTag: 'F04',
    entityId: ''
  });

  const activeOffer = offers.find(o => o.id === selectedOfferId) || offers[0];
  const pendingQcOffers = offers.filter(o => o.status === 'Price Agreed');

  const [formData, setFormData] = useState({
    decision: 'Full Pass',
    goodQuantity: activeOffer ? activeOffer.quantity : 100,
    rejectedQuantity: 0,
    grade: 'Grade A+ (Premium Export Quality)',
    qcStaff: activeOffer?.assignedQcStaff || QC_STAFF_LIST[0],
    qcNotes: 'All physical inspection parameters verified within standard tolerances.',
    rejectionReason: '',
    parameter1_val: '7.8%',
    parameter2_val: 'Sweet, natural earthy palmyra aroma',
    parameter3_val: '0.2% (Well below 1% limit)',
    transportCharges: activeOffer?.estimatedTransportCharges || 0,
    photoUrl: resolveProduceImage(activeOffer || {})
  });

  const handleOpenInspection = (offerId, useMobile = mobileMode) => {
    setSelectedOfferId(offerId);
    setMobileMode(useMobile);
    const off = offers.find(o => o.id === offerId);
    if (off) {
      setFormData({
        decision: 'Full Pass',
        goodQuantity: off.quantity,
        rejectedQuantity: 0,
        grade: 'Grade A+ (Premium Export Quality)',
        qcStaff: off.assignedQcStaff || QC_STAFF_LIST[0],
        qcNotes: 'Inspected on site. Complies with APMC & FPO specifications.',
        rejectionReason: '',
        parameter1_val: '8.1%',
        parameter2_val: 'Characteristic natural aroma',
        parameter3_val: '0.3%',
        transportCharges: off.estimatedTransportCharges || 0,
        photoUrl: resolveProduceImage(off)
      });
    }
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (preselectedOfferId) {
      handleOpenInspection(preselectedOfferId, startInMobile);
    }
  }, [preselectedOfferId]);

  const handleDecisionChange = (decision) => {
    const totalQty = activeOffer ? Number(activeOffer.quantity) : 100;
    if (decision === 'Full Pass') {
      setFormData(prev => ({
        ...prev,
        decision,
        goodQuantity: totalQty,
        rejectedQuantity: 0,
        grade: 'Grade A+ (Premium Export Quality)',
        rejectionReason: ''
      }));
    } else if (decision === 'Partial Acceptance') {
      const good = Math.round(totalQty * 0.9);
      setFormData(prev => ({
        ...prev,
        decision,
        goodQuantity: good,
        rejectedQuantity: totalQty - good,
        grade: 'Grade A (Standard Market Quality)',
        rejectionReason: prev.rejectionReason || 'Moisture / surface blemishes found in rejected portion'
      }));
    } else if (decision === 'Rejected') {
      setFormData(prev => ({
        ...prev,
        decision,
        goodQuantity: 0,
        rejectedQuantity: totalQty,
        grade: 'Sub-standard (Rejected)',
        rejectionReason: prev.rejectionReason || 'Produce failed FPO quality & moisture standards'
      }));
    }
  };

  const handleGoodQtyChange = (val) => {
    const total = Number(activeOffer?.quantity || 100);
    const good = Math.max(0, Math.min(total, Number(val) || 0));
    setFormData(prev => ({
      ...prev,
      goodQuantity: good,
      rejectedQuantity: total - good
    }));
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setFormData(prev => ({ ...prev, photoUrl: ev.target.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleOpenAssignStaff = (offer) => {
    setAssignOfferId(offer.id);
    setAssignStaffName(offer.assignedQcStaff || QC_STAFF_LIST[0]);
    setAssignDate(offer.qcScheduledDate || new Date().toISOString().split('T')[0]);
    setAssignQcMode(offer.qcMode || 'Mobile App (On-Farm)');
    setIsAssignModalOpen(true);
  };

  const handleSaveStaffAssignment = (e) => {
    e.preventDefault();
    if (!assignOfferId) return;
    assignQcStaff(assignOfferId, {
      qcStaff: assignStaffName,
      scheduledDate: assignDate,
      qcMode: assignQcMode
    });
    setIsAssignModalOpen(false);
  };

  const openSupplierComms = ({ offer, qcRecord, decision, goodQuantity, rejectedQuantity, reason }) => {
    const supplier = suppliers.find(s => s.id === (offer?.supplierId || qcRecord?.supplierId) || s.name === (offer?.supplierName || qcRecord?.supplierName));
    setCommsConfig({
      isOpen: true,
      title:
        decision === 'Rejected'
          ? 'F04 Box 3: Inform Supplier (Full Rejection + Reason)'
          : decision === 'Partial Acceptance'
          ? 'F04 Box 4: Inform Supplier (Partial Acceptance + Reason)'
          : 'F04: Send QC Pass Confirmation to Supplier',
      subtitle: `${offer?.supplierName || qcRecord?.supplierName} • ${offer?.productName || qcRecord?.productName}`,
      recipientName: offer?.supplierName || qcRecord?.supplierName,
      recipientPhone: supplier?.mobile || '+91 94431 82740',
      recipientRole: 'Supplier',
      defaultMessage: buildQcNotificationMessage({
        offer,
        qcRecord,
        supplier,
        decision,
        goodQuantity,
        rejectedQuantity,
        reason,
        fpoName: fpo?.shortTitle || fpo?.name
      }),
      flowTag: decision === 'Rejected' ? 'F04 Box 3 Reject' : decision === 'Partial Acceptance' ? 'F04 Box 4 Partial' : 'F04 Pass',
      entityId: qcRecord?.id || offer?.id || ''
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if ((formData.decision === 'Rejected' || formData.decision === 'Partial Acceptance') && !formData.rejectionReason.trim()) {
      showToast('Please enter a Rejection Reason to inform the supplier (F04 Boxes 3 & 4).', 'error');
      return;
    }

    const createdQc = submitQcInspection({
      offerId: selectedOfferId,
      scenario: activeOffer?.scenario,
      decision: formData.decision,
      goodQuantity: Number(formData.goodQuantity),
      rejectedQuantity: Number(formData.rejectedQuantity),
      grade: formData.grade,
      qcStaff: formData.qcStaff,
      qcNotes: formData.qcNotes,
      rejectionReason: formData.rejectionReason,
      mobileQcMode: mobileMode,
      transportCharges: Number(formData.transportCharges || 0),
      photos: [formData.photoUrl],
      parameters: [
        { name: 'Moisture / Water Content', value: formData.parameter1_val, standard: '< 10%', pass: formData.decision !== 'Rejected' },
        { name: 'Aroma & Taste', value: formData.parameter2_val, standard: 'Natural & Pure', pass: formData.decision !== 'Rejected' },
        { name: 'Foreign Matter / Dust', value: formData.parameter3_val, standard: '< 1%', pass: formData.decision !== 'Rejected' }
      ]
    });

    setIsModalOpen(false);

    // Automatically open Supplier Notification prompt for Partial Acceptance / Full Rejection (Boxes 3 & 4)
    if (formData.decision === 'Partial Acceptance' || formData.decision === 'Rejected') {
      openSupplierComms({
        offer: activeOffer,
        qcRecord: createdQc,
        decision: formData.decision,
        goodQuantity: formData.goodQuantity,
        rejectedQuantity: formData.rejectedQuantity,
        reason: formData.rejectionReason
      });
    }
  };

  const columns = [
    {
      header: 'QC Batch ID',
      accessor: 'id',
      render: (row) => (
        <div>
          <span className="font-mono font-bold text-slate-800">{row.id}</span>
          <p className="text-[10px] text-slate-400">Offer: {row.offerId}</p>
        </div>
      )
    },
    {
      header: 'Produce & Supplier',
      accessor: 'productName',
      render: (row) => (
        <div>
          <span className="font-semibold text-slate-900">{row.productName}</span>
          <p className="text-[11px] text-slate-500">{row.supplierName}</p>
        </div>
      )
    },
    {
      header: 'Scenario & QC Mode',
      accessor: 'scenario',
      render: (row) => (
        <div>
          <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold ${
            row.scenario === 'Scenario A'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-sky-50 text-sky-800 border border-sky-200'
          }`}>
            {row.scenario}
          </span>
          <p className="text-[10px] text-slate-400 mt-0.5 flex items-center space-x-1">
            <Smartphone size={10} />
            <span>{row.qcMode || (row.scenario === 'Scenario A' ? 'F04 Mobile Site QC' : 'F17/F18 QC')}</span>
          </p>
        </div>
      )
    },
    {
      header: 'Accepted vs Rejected',
      accessor: 'goodQuantity',
      render: (row) => (
        <div className="text-xs space-y-0.5">
          <div className="flex items-center space-x-2">
            <span className="text-emerald-700 font-bold">Good: {row.goodQuantity} {row.unit}</span>
            {row.rejectedQuantity > 0 && (
              <span className="text-rose-600 font-bold bg-rose-50 px-1.5 py-0.2 rounded">
                Rej: {row.rejectedQuantity} {row.unit}
              </span>
            )}
          </div>
          {row.rejectionReason && (
            <p className="text-[10px] text-rose-700 font-medium max-w-[190px] truncate" title={row.rejectionReason}>
              Reason: {row.rejectionReason}
            </p>
          )}
        </div>
      )
    },
    {
      header: 'Inspection Outcome',
      accessor: 'decision',
      render: (row) => (
        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
          row.decision === 'Rejected'
            ? 'bg-rose-50 text-rose-700 border border-rose-200'
            : row.decision === 'Partial Acceptance'
            ? 'bg-amber-50 text-amber-800 border border-amber-200'
            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
        }`}>
          {row.decision}
        </span>
      )
    },
    {
      header: 'QC Officer & Actions',
      accessor: 'qcStaff',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end space-x-2">
          <div className="text-right text-xs text-slate-600 mr-1">
            <p className="font-medium text-slate-800">{row.qcStaff}</p>
            <p className="text-[10px] text-slate-400">{row.inspectionDate}</p>
          </div>
          <button
            onClick={() =>
              openSupplierComms({
                offer: offers.find(o => o.id === row.offerId),
                qcRecord: row,
                decision: row.decision,
                goodQuantity: row.goodQuantity,
                rejectedQuantity: row.rejectedQuantity,
                reason: row.rejectionReason || row.qcNotes
              })
            }
            className="px-2.5 py-1 bg-[#128C7E]/10 hover:bg-[#128C7E]/20 text-[#075E54] font-semibold text-xs rounded-lg transition flex items-center space-x-1"
            title="Send QC Outcome / Rejection Reason via SMS or WhatsApp Web"
          >
            <MessageSquare size={12} />
            <span>SMS / WA</span>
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
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Quality Control Inspection Center</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Flows F04, F17 & F18
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Assign QC Staff before field visits, run Mobile Field QC on-site, record Full Rejections / Partial Acceptance reasons, and notify suppliers via SMS / WhatsApp Web.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => handleOpenInspection(pendingQcOffers[0]?.id || offers[0]?.id, true)}
            className="px-3.5 py-2 bg-indigo-700 hover:bg-indigo-800 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center space-x-1.5"
          >
            <Smartphone size={15} />
            <span>Open Mobile Field QC</span>
          </button>

          <button
            onClick={() => handleOpenInspection(pendingQcOffers[0]?.id || offers[0]?.id, false)}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center space-x-1.5"
          >
            <ClipboardCheck size={16} />
            <span>New Desk QC</span>
          </button>
        </div>
      </div>

      {/* Pending Offers Queue with Pre-QC Staff Assignment */}
      {pendingQcOffers.length > 0 && (
        <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <AlertTriangle className="text-amber-700 shrink-0" size={20} />
              <div>
                <p className="text-xs font-bold text-amber-950">
                  {pendingQcOffers.length} Price-Agreed Offer(s) Awaiting QC Assignment & Mobile Field Inspection
                </p>
                <p className="text-[11px] text-amber-800">
                  Step 1 (F04 / F17): Assign a QC inspector before field visit, then open the Mobile QC screen on-farm.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingQcOffers.map(off => (
              <div key={off.id} className="bg-white p-3.5 rounded-xl border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs space-y-0.5">
                  <div className="flex items-center space-x-2">
                    <span className="font-mono font-bold text-slate-900">{off.id}</span>
                    <span className="px-1.5 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-bold">{off.scenario}</span>
                    {off.sourcingRoute && (
                      <span className="px-1.5 py-0.5 bg-sky-50 text-sky-800 rounded text-[10px] font-bold">{off.sourcingRoute}</span>
                    )}
                  </div>
                  <p className="font-bold text-emerald-950">{off.productName} ({off.quantity} {off.unit})</p>
                  <p className="text-[11px] text-slate-500">Supplier: {off.supplierName} • {off.farmLocation}</p>
                  <p className="text-[11px] font-semibold text-indigo-700">
                    {off.assignedQcStaff ? `✓ Assigned: ${off.assignedQcStaff} (${off.qcScheduledDate || 'Today'})` : '⚠ QC Officer Not Yet Assigned'}
                  </p>
                </div>

                <div className="flex items-center space-x-1.5 shrink-0">
                  <button
                    onClick={() => handleOpenAssignStaff(off)}
                    className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-bold text-xs rounded-xl transition flex items-center space-x-1"
                  >
                    <UserCheck size={13} />
                    <span>{off.assignedQcStaff ? 'Reassign' : 'Assign Staff'}</span>
                  </button>
                  <button
                    onClick={() => handleOpenInspection(off.id, true)}
                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl transition flex items-center space-x-1"
                  >
                    <Smartphone size={13} />
                    <span>Mobile QC</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* QC History Table */}
      <DataTable
        columns={columns}
        data={qcRecords}
        searchPlaceholder="Search QC ID, crop, supplier, inspector..."
        filterKey="decision"
        filterOptions={['Full Pass', 'Partial Acceptance', 'Rejected']}
      />

      {/* Pre-QC Staff Assignment Modal */}
      <Modal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        title="Assign QC Staff Before Inspection (F04 Step 1)"
        subtitle={`Schedule on-farm field officer for Offer ${assignOfferId}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveStaffAssignment} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Select QC Inspector</label>
            <select
              value={assignStaffName}
              onChange={(e) => setAssignStaffName(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
            >
              {QC_STAFF_LIST.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Scheduled Date</label>
              <input
                type="date"
                value={assignDate}
                onChange={(e) => setAssignDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Inspection Channel</label>
              <select
                value={assignQcMode}
                onChange={(e) => setAssignQcMode(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
              >
                <option value="Mobile App (On-Farm)">Mobile App (On-Farm)</option>
                <option value="Warehouse Receiving QC">Warehouse Receiving QC</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
            <button type="button" onClick={() => setIsAssignModalOpen(false)} className="px-4 py-2 text-slate-600 rounded-xl">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 bg-indigo-700 text-white font-bold rounded-xl">
              Assign QC Staff & Notify
            </button>
          </div>
        </form>
      </Modal>

      {/* Conduct QC Modal (Supports Desk Mode AND Mobile Field QC App Simulator Mode) */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={mobileMode ? '📱 Mobile Field QC App (F04 / F17)' : 'Conduct Produce Quality Inspection (F04 / F17 / F18)'}
        subtitle={`Offer ${activeOffer?.id} • ${activeOffer?.productName} • Supplier: ${activeOffer?.supplierName}`}
        maxWidth={mobileMode ? 'max-w-md' : 'max-w-2xl'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Desk vs Mobile QC Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-slate-100 rounded-xl text-xs">
            <span className="font-bold text-slate-700 pl-2 flex items-center space-x-1.5">
              {mobileMode ? <Smartphone size={14} className="text-indigo-700" /> : <Monitor size={14} className="text-emerald-700" />}
              <span>{mobileMode ? 'Mobile On-Farm Inspector View' : 'FPO Desktop QC Entry'}</span>
            </span>
            <div className="flex bg-white p-0.5 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setMobileMode(true)}
                className={`px-2.5 py-1 rounded-md font-bold flex items-center space-x-1 transition ${
                  mobileMode ? 'bg-indigo-700 text-white' : 'text-slate-600'
                }`}
              >
                <Smartphone size={12} />
                <span>Mobile</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileMode(false)}
                className={`px-2.5 py-1 rounded-md font-bold flex items-center space-x-1 transition ${
                  !mobileMode ? 'bg-emerald-700 text-white' : 'text-slate-600'
                }`}
              >
                <Monitor size={12} />
                <span>Desktop</span>
              </button>
            </div>
          </div>

          {mobileMode && (
            <div className="p-3 bg-indigo-950 text-indigo-100 rounded-2xl text-[11px] flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-bold text-white flex items-center space-x-1">
                  <MapPin size={12} className="text-emerald-400" />
                  <span>GPS Location Verified: {activeOffer?.farmLocation || 'Supplier Farm'}</span>
                </p>
                <p className="text-indigo-300 mt-0.5">Field QC Officer: {formData.qcStaff}</p>
              </div>
              <span className="px-2 py-0.5 bg-emerald-500 text-emerald-950 font-extrabold rounded-full text-[10px]">
                LIVE SYNC
              </span>
            </div>
          )}

          {/* Offer Selector & QC Officer */}
          <div className={mobileMode ? 'space-y-3' : 'grid grid-cols-1 sm:grid-cols-2 gap-3'}>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Offer Batch</label>
              <select
                value={selectedOfferId}
                onChange={(e) => handleOpenInspection(e.target.value, mobileMode)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
              >
                {offers.map(off => (
                  <option key={off.id} value={off.id}>
                    {off.id} - {off.productName} ({off.quantity} {off.unit}) [{off.scenario}]
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Performing QC Officer</label>
              <select
                value={formData.qcStaff}
                onChange={(e) => setFormData({ ...formData, qcStaff: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
              >
                {QC_STAFF_LIST.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Decision Selector (Decisions D05 & D06 - Boxes 3 & 4) */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
              QC Decision (F04 Boxes 3 & 4)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleDecisionChange('Full Pass')}
                className={`py-2 px-2 rounded-xl text-xs font-bold border transition ${
                  formData.decision === 'Full Pass'
                    ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Full Pass
              </button>
              <button
                type="button"
                onClick={() => handleDecisionChange('Partial Acceptance')}
                className={`py-2 px-2 rounded-xl text-xs font-bold border transition ${
                  formData.decision === 'Partial Acceptance'
                    ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Partial Accept
              </button>
              <button
                type="button"
                onClick={() => handleDecisionChange('Rejected')}
                className={`py-2 px-2 rounded-xl text-xs font-bold border transition ${
                  formData.decision === 'Rejected'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Full Rejection
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              {formData.decision === 'Full Pass' && '100% passes QC and moves to inventory.'}
              {formData.decision === 'Partial Acceptance' && 'Box 4 (D06 No): Only accepted quantity is listed; rejected portion remains with supplier & supplier is informed with reason.'}
              {formData.decision === 'Rejected' && 'Box 3 (D05 No): Do not list; inform supplier via SMS/WhatsApp with recorded rejection reason.'}
            </p>
          </div>

          {/* Accepted vs Rejected Quantities */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Accepted Good Qty ({activeOffer?.unit})
              </label>
              <input
                type="number"
                required
                min={0}
                max={activeOffer?.quantity || 99999}
                value={formData.goodQuantity}
                onChange={(e) => handleGoodQtyChange(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-emerald-800"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Rejected Qty ({activeOffer?.unit})
              </label>
              <input
                type="number"
                required
                min={0}
                value={formData.rejectedQuantity}
                onChange={(e) => setFormData({ ...formData, rejectedQuantity: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-rose-700"
              />
            </div>
          </div>

          {/* Mandatory Reason Box for Boxes 3 & 4 */}
          {(formData.decision === 'Partial Acceptance' || formData.decision === 'Rejected') && (
            <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 space-y-1.5">
              <label className="block text-xs font-bold text-rose-900">
                Rejection / Defect Reason to Inform Supplier (F04 Box 3 / 4)*
              </label>
              <input
                type="text"
                required
                value={formData.rejectionReason}
                onChange={(e) => setFormData({ ...formData, rejectionReason: e.target.value })}
                placeholder="e.g. Surface dampness > 12% and broken blocks in gunny bags 3 & 4"
                className="w-full px-3 py-2 bg-white border border-rose-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
              <p className="text-[10px] text-rose-700">
                Submitting will record this reason and open SMS / WhatsApp Web dispatch to notify the supplier immediately.
              </p>
            </div>
          )}

          {/* Photo capture / upload */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700 flex items-center space-x-1.5">
                <Camera size={14} className="text-emerald-700" />
                <span>On-Site Inspection Photo Evidence</span>
              </span>
              <label className="cursor-pointer px-2.5 py-1 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg font-semibold flex items-center space-x-1">
                <Upload size={12} />
                <span>{mobileMode ? 'Capture / Upload' : 'Upload Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  capture={mobileMode ? 'environment' : undefined}
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>
            {formData.photoUrl && (
              <img
                src={formData.photoUrl}
                alt="QC Evidence"
                className="w-full h-28 object-cover rounded-xl border border-slate-200"
              />
            )}
          </div>

          {/* Quality Parameters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <div>
              <span className="text-slate-500 block text-[10px] mb-1">Moisture %</span>
              <input
                type="text"
                value={formData.parameter1_val}
                onChange={(e) => setFormData({ ...formData, parameter1_val: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] mb-1">Aroma & Taste</span>
              <input
                type="text"
                value={formData.parameter2_val}
                onChange={(e) => setFormData({ ...formData, parameter2_val: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] mb-1">Foreign Matter %</span>
              <input
                type="text"
                value={formData.parameter3_val}
                onChange={(e) => setFormData({ ...formData, parameter3_val: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              />
            </div>
          </div>

          {activeOffer?.scenario === 'Scenario B' && activeOffer?.sourcingRoute === 'FPO Pickup' && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                F17 Pickup Transport Cost Paid by FPO (₹)
              </label>
              <input
                type="number"
                value={formData.transportCharges}
                onChange={(e) => setFormData({ ...formData, transportCharges: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-sky-50 border border-sky-200 rounded-xl text-xs font-mono font-bold text-sky-900"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Quality Grade Awarded</label>
              <select
                value={formData.grade}
                onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
              >
                <option value="Grade A+ (Premium Export Quality)">Grade A+ (Premium Export Quality)</option>
                <option value="Grade A (Standard Market Quality)">Grade A (Standard Market Quality)</option>
                <option value="Grade B (Processing Grade)">Grade B (Processing Grade)</option>
                <option value="Sub-standard (Rejected)">Sub-standard (Rejected)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Inspector Notes</label>
              <input
                type="text"
                value={formData.qcNotes}
                onChange={(e) => setFormData({ ...formData, qcNotes: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-semibold rounded-xl hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-5 py-2 text-white text-xs font-bold rounded-xl shadow-sm ${
                formData.decision === 'Rejected'
                  ? 'bg-rose-700 hover:bg-rose-800'
                  : 'bg-emerald-700 hover:bg-emerald-800'
              }`}
            >
              {formData.decision === 'Rejected'
                ? 'Log Rejection & Inform Supplier'
                : formData.decision === 'Partial Acceptance'
                ? 'Accept Partial & Inform Supplier'
                : 'Submit QC & Update Inventory'}
            </button>
          </div>
        </form>
      </Modal>

      {/* SMS / WhatsApp Web Dispatch Modal for informing supplier on F04 Boxes 3 & 4 */}
      <CommsDispatchModal
        isOpen={commsConfig.isOpen}
        onClose={() => setCommsConfig(prev => ({ ...prev, isOpen: false }))}
        title={commsConfig.title}
        subtitle={commsConfig.subtitle}
        recipientName={commsConfig.recipientName}
        recipientPhone={commsConfig.recipientPhone}
        recipientRole={commsConfig.recipientRole}
        defaultMessage={commsConfig.defaultMessage}
        flowTag={commsConfig.flowTag}
        entityId={commsConfig.entityId}
      />
    </div>
  );
};

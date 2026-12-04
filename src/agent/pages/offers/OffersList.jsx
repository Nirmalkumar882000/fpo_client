import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  CheckCircle2,
  XCircle,
  Truck,
  UserCheck,
  Smartphone,
  MessageSquare,
  ClipboardCheck,
  IndianRupee,
  Eye
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { CommsDispatchModal } from '../../components/common/CommsDispatchModal';
import {
  buildOfferAgreedMessage,
  buildOfferRejectedMessage
} from '../../../shared/utils/communicationService';
import { resolveProduceImage } from '../../../shared/utils/produceImageResolver';
import { formatDate } from '../../../shared/utils/dateFormat';

const QC_STAFF_OPTIONS = [
  'M. Thangavel (QC Officer)',
  'R. Karthikeyan (Field & QC Officer)',
  'S. Priya (Lead Agronomist)',
  'K. Aravind (Mobile QC Inspector)'
];

export const OffersList = () => {
  const {
    offers,
    suppliers,
    products = [],
    fpo,
    negotiateOfferPrice,
    assignQcStaff,
    assignScenarioBSourcingRoute,
    showToast
  } = useApp();
  const navigate = useNavigate();

  // Offer View Detail Modal
  const [viewOffer, setViewOffer] = useState(null);

  // Negotiation Modal (F03 Steps 1-5)
  const [selectedOffer, setSelectedOffer] = useState(null);
  const [isNegotiateModalOpen, setIsNegotiateModalOpen] = useState(false);
  const [negotiatedPrice, setNegotiatedPrice] = useState(0);
  const [salesPrice, setSalesPrice] = useState(0);
  const [notes, setNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

  // Pre-QC Staff Assignment Modal (F04 Pre-QC)
  const [isQcAssignModalOpen, setIsQcAssignModalOpen] = useState(false);
  const [qcAssignForm, setQcAssignForm] = useState({
    qcStaff: QC_STAFF_OPTIONS[0],
    scheduledDate: new Date().toISOString().split('T')[0],
    qcMode: 'Mobile App (On-Farm)'
  });

  // Scenario B F16 Sourcing Route Modal (F03 Step 4 No -> F16)
  const [isF16ModalOpen, setIsF16ModalOpen] = useState(false);
  const [f16Form, setF16Form] = useState({
    routeType: 'FPO Pickup', // 'FPO Pickup' (F17) | 'Supplier Delivery' (F18)
    pickupStaff: QC_STAFF_OPTIONS[1],
    vehicleNumber: 'TN-38-AG-1904',
    pickupDate: new Date().toISOString().split('T')[0],
    transportCharges: 450,
    notes: 'Collect only passed grade produce after mobile field QC.'
  });

  // Communication Dispatch Modal (SMS / WhatsApp Web)
  const [commsConfig, setCommsConfig] = useState({
    isOpen: false,
    title: '',
    subtitle: '',
    recipientName: '',
    recipientPhone: '',
    recipientRole: 'Supplier',
    defaultMessage: '',
    flowTag: 'F03',
    entityId: ''
  });

  const getSupplierObj = (offer) =>
    suppliers.find(s => s.id === offer?.supplierId || s.name === offer?.supplierName);

  const handleOpenNegotiate = (offer) => {
    setSelectedOffer(offer);
    setNegotiatedPrice(offer.agreedPrice || offer.supplierExpectedPrice || 200);
    const matchedProd = (products || []).find(
      p => p.name?.trim().toLowerCase() === offer.productName?.trim().toLowerCase()
    );
    setSalesPrice(Number(offer.salesPrice || matchedProd?.salesPrice || 0));
    setNotes(offer.negotiationNotes || '');
    setRejectionReason(offer.rejectionReason || '');
    setIsNegotiateModalOpen(true);
  };

  const handleSaveNegotiation = (isAgreed) => {
    if (!selectedOffer) return;
    if (!isAgreed && !rejectionReason.trim() && !notes.trim()) {
      showToast('Please enter a reason before closing the offer as Not Agreed (F03 D03).', 'error');
      return;
    }

    negotiateOfferPrice(selectedOffer.id, negotiatedPrice, salesPrice, notes, isAgreed, rejectionReason);
    setIsNegotiateModalOpen(false);

    const supplier = getSupplierObj(selectedOffer);
    const updatedPreviewOffer = {
      ...selectedOffer,
      agreedPrice: negotiatedPrice,
      salesPrice,
      negotiationNotes: notes
    };

    setCommsConfig({
      isOpen: true,
      title: isAgreed
        ? `F03 Step 5: Send Price Confirmation to Supplier`
        : `F03 Step 2: Inform Supplier (Offer Not Agreed)`,
      subtitle: `${selectedOffer.id} • ${selectedOffer.productName} (${selectedOffer.scenario})`,
      recipientName: selectedOffer.supplierName,
      recipientPhone: supplier?.mobile || '+91 94431 82740',
      recipientRole: 'Supplier',
      defaultMessage: isAgreed
        ? buildOfferAgreedMessage(updatedPreviewOffer, supplier, fpo?.shortTitle || fpo?.name)
        : buildOfferRejectedMessage(updatedPreviewOffer, supplier, rejectionReason || notes, fpo?.shortTitle || fpo?.name),
      flowTag: isAgreed ? 'F03 Step 5 Confirmation' : 'F03 Offer Closed',
      entityId: selectedOffer.id
    });
  };

  const handleOpenCommsForOffer = (offer) => {
    const supplier = getSupplierObj(offer);
    const isRejected = offer.status === 'Closed - Not Agreed';
    setCommsConfig({
      isOpen: true,
      title: isRejected
        ? `Inform Supplier: Offer Closed (${offer.id})`
        : `F03 Step 5: Send Agreed Price SMS / WhatsApp`,
      subtitle: `${offer.supplierName} • ${offer.productName}`,
      recipientName: offer.supplierName,
      recipientPhone: supplier?.mobile || '+91 94431 82740',
      recipientRole: 'Supplier',
      defaultMessage: isRejected
        ? buildOfferRejectedMessage(offer, supplier, offer.rejectionReason || offer.negotiationNotes, fpo?.shortTitle || fpo?.name)
        : buildOfferAgreedMessage(offer, supplier, fpo?.shortTitle || fpo?.name),
      flowTag: 'F03 Supplier Notice',
      entityId: offer.id
    });
  };

  const handleOpenQcAssign = (offer) => {
    setSelectedOffer(offer);
    setQcAssignForm({
      qcStaff: offer.assignedQcStaff || QC_STAFF_OPTIONS[0],
      scheduledDate: offer.qcScheduledDate || new Date().toISOString().split('T')[0],
      qcMode: offer.qcMode || 'Mobile App (On-Farm)'
    });
    setIsQcAssignModalOpen(true);
  };

  const handleSaveQcAssign = (e) => {
    e.preventDefault();
    if (!selectedOffer) return;
    assignQcStaff(selectedOffer.id, qcAssignForm);
    setIsQcAssignModalOpen(false);
  };

  const handleOpenF16Modal = (offer) => {
    setSelectedOffer(offer);
    setF16Form({
      routeType: offer.sourcingRoute || 'FPO Pickup',
      pickupStaff: offer.assignedQcStaff || QC_STAFF_OPTIONS[1],
      vehicleNumber: offer.pickupVehicle || 'TN-38-AG-1904',
      pickupDate: offer.pickupDate || new Date().toISOString().split('T')[0],
      transportCharges: offer.estimatedTransportCharges ?? 450,
      notes: offer.sourcingNotes || 'Collect good quality items after mobile QC verification.'
    });
    setIsF16ModalOpen(true);
  };

  const handleSaveF16Route = (e) => {
    e.preventDefault();
    if (!selectedOffer) return;
    assignScenarioBSourcingRoute(selectedOffer.id, f16Form);
    setIsF16ModalOpen(false);
  };

  const columns = [
    {
      header: 'Offer ID & Date',
      accessor: 'id',
      render: (row) => (
        <div className="whitespace-nowrap">
          <span className="font-mono font-bold text-xs text-slate-900 block">{row.id}</span>
          <p className="text-[11px] text-slate-400 mt-0.5">{formatDate(row.harvestDate)}</p>
        </div>
      )
    },
    {
      header: 'Supplier & Farm',
      accessor: 'supplierName',
      render: (row) => (
        <div className="max-w-[145px]">
          <span className="font-semibold text-xs text-slate-800 block truncate" title={row.supplierName}>
            {row.supplierName}
          </span>
          <p className="text-[11px] text-slate-500 truncate" title={row.farmLocation}>
            {row.farmLocation}
          </p>
        </div>
      )
    },
    {
      header: 'Produce & Variety',
      accessor: 'productName',
      render: (row) => (
        <div className="max-w-[175px]">
          <span className="font-bold text-xs text-emerald-950 block truncate" title={row.productName || row.product}>
            {row.productName || row.product || 'Produce Item'}
          </span>
          <p className="text-[11px] text-slate-500 truncate" title={`${row.variety || 'Standard'} • ${row.quantity} ${row.unit}`}>
            {row.variety || 'Standard'} • {row.quantity} {row.unit}
          </p>
        </div>
      )
    },
    {
      header: 'Scenario & Routing',
      accessor: 'scenario',
      render: (row) => {
        const isScenarioA = row.scenario === 'Scenario A' || row.scenario === 'A';
        return (
          <div className="space-y-1 max-w-[170px]">
            <span className={`inline-block whitespace-nowrap px-2 py-0.5 rounded-md text-[11px] font-bold ${
              isScenarioA
                ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                : 'bg-sky-100 text-sky-900 border border-sky-200'
            }`}>
              {isScenarioA ? 'Scenario A → F04 QC' : 'Scenario B → F16 Route'}
            </span>
            <p className="text-[10px] text-slate-500 truncate" title={isScenarioA ? row.assignedQcStaff : row.sourcingRoute}>
              {isScenarioA
                ? (row.assignedQcStaff ? `QC: ${row.assignedQcStaff}` : 'Commission (Supplier QC)')
                : (row.sourcingRoute ? `F16: ${row.sourcingRoute}` : 'Awaiting F16 Route')}
            </p>
          </div>
        );
      }
    },
    {
      header: 'Price Negotiation',
      accessor: 'agreedPrice',
      render: (row) => {
        const askVal = row.supplierExpectedPrice || row.expectedPrice || row.askPrice || (row.agreedPrice ? Number(row.agreedPrice) + 10 : 0);
        return (
          <div className="text-xs space-y-0.5 whitespace-nowrap">
            <div className="flex items-center space-x-1">
              <span className="text-slate-400 text-[11px]">Ask:</span>
              <span className="font-mono font-semibold text-slate-700 text-[11px]">₹{askVal}</span>
            </div>
            <div className="flex items-center space-x-1">
              <span className="text-emerald-700 font-bold text-[11px]">Agreed:</span>
              <span className="font-mono font-bold text-emerald-900 text-xs">
                {row.agreedPrice ? `₹${row.agreedPrice}/${row.unit}` : 'Pending'}
              </span>
            </div>
          </div>
        );
      }
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => {
        let badgeColor = 'bg-slate-100 text-slate-700';
        if (row.status === 'Price Agreed') badgeColor = 'bg-blue-50 text-blue-800 border border-blue-200';
        if (row.status === 'Accepted') badgeColor = 'bg-emerald-50 text-emerald-800 border border-emerald-200';
        if (row.status === 'QC Failed' || row.status === 'Closed - Not Agreed') {
          badgeColor = 'bg-rose-50 text-rose-800 border border-rose-200';
        }

        return (
          <div className="space-y-1">
            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold inline-block whitespace-nowrap ${badgeColor}`}>
              {row.status}
            </span>
            {row.rejectionReason && (
              <p className="text-[10px] text-rose-700 max-w-[130px] truncate" title={row.rejectionReason}>
                Reason: {row.rejectionReason}
              </p>
            )}
          </div>
        );
      }
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (row) => {
        const isScenarioA = row.scenario === 'Scenario A' || row.scenario === 'A';
        return (
          <div className="inline-grid grid-cols-2 gap-1 text-left">
            <button
              type="button"
              onClick={() => setViewOffer(row)}
              className="inline-flex items-center justify-center space-x-1 px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 font-semibold text-[11px] rounded-lg transition whitespace-nowrap"
              title="View Complete Offer Details"
            >
              <Eye size={12} />
              <span>View</span>
            </button>

            {/* Negotiate Price & QC buttons commented out for direct-to-inventory flow */}
            {/* {row.status !== 'Accepted' && row.status !== 'QC Failed' && row.status !== 'Closed - Not Agreed' && (
              <button
                onClick={() => handleOpenNegotiate(row)}
                className="inline-flex items-center justify-center space-x-1 px-2 py-1 bg-[#EAF6F0] text-[#007D6B] border border-[#C8E4D6] hover:bg-[#D2ECE0] font-semibold text-[11px] rounded-lg transition whitespace-nowrap"
                title="Negotiate Price (F03)"
              >
                <IndianRupee size={12} />
                <span>Negotiate</span>
              </button>
            )} */}

            {(row.status === 'Price Agreed' || row.status === 'Closed - Not Agreed') && (
              <button
                onClick={() => handleOpenCommsForOffer(row)}
                className="inline-flex items-center justify-center space-x-1 px-2 py-1 bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100 font-semibold text-[11px] rounded-lg transition whitespace-nowrap"
                title="Send SMS / WhatsApp Web to Supplier (F03 Step 5)"
              >
                <MessageSquare size={12} />
                <span>SMS / WA</span>
              </button>
            )}

            {/* QC Actions commented out for direct-to-inventory flow
            {row.status === 'Price Agreed' && isScenarioA && (
              <>
                <button
                  onClick={() => handleOpenQcAssign(row)}
                  className="inline-flex items-center justify-center space-x-1 px-2 py-1 bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100 font-semibold text-[11px] rounded-lg transition whitespace-nowrap"
                  title="Assign QC Staff before QC Stage (F04 Step 1)"
                >
                  <UserCheck size={12} />
                  <span>{row.assignedQcStaff ? 'Reassign' : 'Assign QC'}</span>
                </button>

                <button
                  onClick={() => navigate(`/agent/quality-control?offerId=${row.id}&mobile=true`)}
                  className="inline-flex items-center justify-center space-x-1 px-2 py-1 bg-[#F5AE39] hover:bg-[#e59e28] text-[#081E24] font-bold text-[11px] rounded-lg transition whitespace-nowrap"
                  title="Open Mobile QC Screen (F04)"
                >
                  <Smartphone size={12} />
                  <span>Start QC</span>
                </button>
              </>
            )}

            {row.status === 'Price Agreed' && !isScenarioA && (
              <>
                <button
                  onClick={() => handleOpenF16Modal(row)}
                  className="inline-flex items-center justify-center space-x-1 px-2 py-1 bg-[#0f766e] hover:bg-[#0d5f59] text-white font-semibold text-[11px] rounded-lg transition whitespace-nowrap"
                  title="F03 Step 4 No -> F16 Choose Sourcing Route (FPO Pickup vs Supplier Delivery)"
                >
                  <Truck size={12} />
                  <span>{row.sourcingRoute ? 'Update F16 Route' : 'F16 Route'}</span>
                </button>

                {row.sourcingRoute && (
                  <button
                    onClick={() =>
                      navigate(
                        `/agent/quality-control?offerId=${row.id}&mobile=${
                          row.sourcingRoute === 'FPO Pickup' ? 'true' : 'false'
                        }`
                      )
                    }
                    className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs rounded-lg transition flex items-center space-x-1"
                  >
                    <ClipboardCheck size={12} />
                    <span>{row.sourcingRoute === 'FPO Pickup' ? 'F17 Mobile QC' : 'F18 Warehouse QC'}</span>
                  </button>
                )}
              </>
            )}
            */}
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
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Supplier Offers & Price Negotiation</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Flows F02, F03 & F16
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            F03 Steps 1–6: Negotiate price, send supplier SMS/WhatsApp confirmation (Step 5), and route Scenario A to F04 QC (with QC Staff assignment) or Scenario B to F16 Sourcing Route (Step 4).
          </p>
        </div>

        <button
          onClick={() => navigate('/agent/offers/create')}
          className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center space-x-1.5"
        >
          <Plus size={16} />
          <span>New Supplier Offer (F02)</span>
        </button>
      </div>

      <DataTable
        columns={columns}
        data={offers}
        searchPlaceholder="Search offer ID, supplier, crop name..."
        filterKey="scenario"
        filterOptions={['Scenario A', 'Scenario B']}
      />

      {/* Negotiation Modal (Flow F03 Steps 1-5) */}
      <Modal
        isOpen={isNegotiateModalOpen}
        onClose={() => setIsNegotiateModalOpen(false)}
        title={`Price Negotiation (F03) - ${selectedOffer?.productName}`}
        subtitle={`Supplier: ${selectedOffer?.supplierName} • Scenario: ${selectedOffer?.scenario}`}
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">Produce Volume:</span>
              <span className="font-bold text-slate-800">{selectedOffer?.quantity} {selectedOffer?.unit}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Supplier Expected Price:</span>
              <span className="font-bold text-slate-800">₹{selectedOffer?.supplierExpectedPrice}/{selectedOffer?.unit}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">F03 Step 4 Next Route:</span>
              <span className="font-bold text-emerald-800">
                {selectedOffer?.scenario === 'Scenario A'
                  ? 'Scenario A -> Step 5 SMS Confirm -> F04 Supplier Site QC'
                  : 'Scenario B -> Step 5 SMS Confirm -> F16 Sourcing Route (F17/F18)'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Agreed Supplier Price (₹/{selectedOffer?.unit})
              </label>
              <input
                type="number"
                value={negotiatedPrice}
                onChange={(e) => setNegotiatedPrice(Number(e.target.value))}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                {selectedOffer?.scenario === 'Scenario A' ? 'Agreed Supplier Price (F03 Step 3)' : 'FPO Purchase Price (F03 Step 3)'}
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Current Selling Price (Price Tag)
              </label>
              <div className="w-full px-3.5 py-2 bg-slate-100 border border-slate-200 rounded-xl text-sm font-bold text-slate-700">
                {salesPrice > 0 ? `₹${salesPrice}/${selectedOffer?.unit}` : 'Not Set'}
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">
                {salesPrice > 0
                  ? `FPO Margin vs Agreed Rate: ₹${salesPrice - negotiatedPrice}/${selectedOffer?.unit}`
                  : 'Configured later in Pricing & Margins (F06 / F20)'}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Negotiation Notes / Market APMC Benchmark</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="e.g. Rate agreed based on Pollachi market grade A standards."
            />
          </div>

          <div className="p-3 bg-rose-50/70 rounded-xl border border-rose-200">
            <label className="block text-xs font-bold text-rose-900 mb-1">
              Reason if Not Agreed (Required only when closing as D03 No)
            </label>
            <input
              type="text"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Supplier asking ₹380/KG which exceeds APMC wholesale ceiling ₹340/KG."
              className="w-full px-3 py-1.5 bg-white border border-rose-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => handleSaveNegotiation(false)}
              className="w-full sm:w-auto px-4 py-2 border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold rounded-xl transition flex items-center justify-center space-x-1"
            >
              <XCircle size={15} />
              <span>Close Not Agreed + Notify Supplier (D03 No)</span>
            </button>

            <button
              type="button"
              onClick={() => handleSaveNegotiation(true)}
              className="w-full sm:w-auto px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center justify-center space-x-1.5"
            >
              <CheckCircle2 size={15} />
              <span>Agree Price & Send SMS Confirm (Step 5)</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Pre-QC Staff Assignment Modal (F04 Preparation) */}
      <Modal
        isOpen={isQcAssignModalOpen}
        onClose={() => setIsQcAssignModalOpen(false)}
        title={`Assign QC Staff Before Inspection (F04)`}
        subtitle={`Offer ${selectedOffer?.id} • ${selectedOffer?.productName} (${selectedOffer?.quantity} ${selectedOffer?.unit})`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveQcAssign} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Assign Field QC Inspector</label>
            <select
              value={qcAssignForm.qcStaff}
              onChange={(e) => setQcAssignForm({ ...qcAssignForm, qcStaff: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {QC_STAFF_OPTIONS.map(staff => (
                <option key={staff} value={staff}>{staff}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Inspection Date</label>
              <input
                type="date"
                required
                value={qcAssignForm.scheduledDate}
                onChange={(e) => setQcAssignForm({ ...qcAssignForm, scheduledDate: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">QC Operation Mode</label>
              <select
                value={qcAssignForm.qcMode}
                onChange={(e) => setQcAssignForm({ ...qcAssignForm, qcMode: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Mobile App (On-Farm)">Mobile App (On-Farm QC)</option>
                <option value="Supplier Site Visit">Supplier Site Physical Visit</option>
              </select>
            </div>
          </div>

          <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-200 text-indigo-950 text-[11px] flex items-start space-x-2">
            <Smartphone size={16} className="text-indigo-700 shrink-0 mt-0.5" />
            <p>
              Assigned QC officer can immediately perform inspection using the <strong>Mobile QC Screen</strong> (F04 Step 1) at {selectedOffer?.farmLocation}.
            </p>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsQcAssignModalOpen(false)}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-700 hover:bg-indigo-800 text-white font-bold rounded-xl shadow-xs"
            >
              Assign QC Officer & Notify Supplier
            </button>
          </div>
        </form>
      </Modal>

      {/* Scenario B Sourcing Route Modal (F03 Step 4 No -> F16 Choose Sourcing Route) */}
      <Modal
        isOpen={isF16ModalOpen}
        onClose={() => setIsF16ModalOpen(false)}
        title={`Flow F16: Choose Sourcing Route (Scenario B)`}
        subtitle={`From F03 Step 4 (No): Decide how ${selectedOffer?.productName} reaches FPO Central Warehouse`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveF16Route} className="space-y-4 text-xs">
          <div className="space-y-2">
            <label className="block font-bold text-slate-800 uppercase tracking-wider">
              Decision D19 (F16.3): Will FPO pick up from supplier site?
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setF16Form({ ...f16Form, routeType: 'FPO Pickup' })}
                className={`p-3 rounded-xl border-2 text-left transition ${
                  f16Form.routeType === 'FPO Pickup'
                    ? 'border-sky-600 bg-sky-50 text-sky-950'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <span className="font-bold block">Yes: FPO Pickup (F17)</span>
                <span className="text-[10px] text-slate-500">Field vehicle + Mobile QC at farm & track transport cost</span>
              </button>

              <button
                type="button"
                onClick={() => setF16Form({ ...f16Form, routeType: 'Supplier Delivery' })}
                className={`p-3 rounded-xl border-2 text-left transition ${
                  f16Form.routeType === 'Supplier Delivery'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <span className="font-bold block">No: Supplier Delivers (F18)</span>
                <span className="text-[10px] text-slate-500">Supplier brings stock to FPO hub for Receiving QC</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {f16Form.routeType === 'FPO Pickup' ? 'Assigned Field & QC Staff' : 'Receiving QC Officer'}
              </label>
              <select
                value={f16Form.pickupStaff}
                onChange={(e) => setF16Form({ ...f16Form, pickupStaff: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
              >
                {QC_STAFF_OPTIONS.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {f16Form.routeType === 'FPO Pickup' ? 'Scheduled Pickup Date' : 'Expected Arrival Date'}
              </label>
              <input
                type="date"
                required
                value={f16Form.pickupDate}
                onChange={(e) => setF16Form({ ...f16Form, pickupDate: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className={`grid ${f16Form.routeType === 'FPO Pickup' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'} gap-3`}>
            {f16Form.routeType === 'FPO Pickup' && (
              <div>
                <label className="block font-semibold text-slate-700 mb-1">FPO Vehicle #</label>
                <input
                  type="text"
                  required
                  value={f16Form.vehicleNumber}
                  onChange={(e) => setF16Form({ ...f16Form, vehicleNumber: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                />
              </div>
            )}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">FPO-to-Supplier Transport Charge (₹)</label>
              <input
                type="number"
                min={0}
                value={f16Form.transportCharges}
                onChange={(e) => setF16Form({ ...f16Form, transportCharges: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Sourcing & Route Instructions</label>
            <textarea
              rows={2}
              value={f16Form.notes}
              onChange={(e) => setF16Form({ ...f16Form, notes: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsF16ModalOpen(false)}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-sky-700 hover:bg-sky-800 text-white font-bold rounded-xl shadow-xs"
            >
              Confirm Sourcing Route & Notify Supplier
            </button>
          </div>
        </form>
      </Modal>

      {/* Offer Full Detail View Modal */}
      <Modal
        isOpen={Boolean(viewOffer)}
        onClose={() => setViewOffer(null)}
        title={`Offer Details • ${viewOffer?.id || ''}`}
        subtitle={`${viewOffer?.productName || ''} • ${viewOffer?.scenario || ''}`}
      >
        {viewOffer && (
          <div className="space-y-4 text-xs">
            {/* Produce Header Card */}
            <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-[#f4f8f7] border border-slate-200/80">
              <img
                src={resolveProduceImage(viewOffer, viewOffer.category)}
                alt={viewOffer.productName}
                onError={(e) => {
                  e.currentTarget.src = resolveProduceImage(viewOffer.productName, viewOffer.category);
                }}
                className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-heading font-bold text-sm text-slate-900">
                    {viewOffer.productName}
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#0f766e]/10 text-[#0f766e]">
                    {viewOffer.status}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600">
                  {viewOffer.category} • {viewOffer.variety}
                </p>
                <p className="text-[11px] font-mono text-slate-500">
                  Qty: <strong className="text-slate-900">{viewOffer.quantity} {viewOffer.unit}</strong> • Harvest: {formatDate(viewOffer.harvestDate)}
                </p>
              </div>
            </div>

            {/* Supplier & Farm */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Supplier & Location</span>
                <p className="font-bold text-slate-900">{viewOffer.supplierName}</p>
                <p className="text-[11px] text-slate-500">{viewOffer.farmLocation || getSupplierObj(viewOffer)?.farmLocation || 'Tamil Nadu'}</p>
                <p className="text-[11px] font-mono text-slate-500">{getSupplierObj(viewOffer)?.mobile || '+91 94431 82740'}</p>
              </div>

              <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pricing Summary</span>
                <div className="flex justify-between">
                  <span className="text-slate-500">Supplier Expected:</span>
                  <span className="font-mono font-bold text-slate-800">₹{viewOffer.supplierExpectedPrice || viewOffer.askPrice || 0}/{viewOffer.unit}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Agreed Rate:</span>
                  <span className="font-mono font-bold text-[#0f766e]">
                    {viewOffer.agreedPrice ? `₹${viewOffer.agreedPrice}/${viewOffer.unit}` : 'Pending'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Value:</span>
                  <span className="font-mono font-bold text-slate-900">
                    ₹{((Number(viewOffer.agreedPrice || viewOffer.supplierExpectedPrice) || 0) * (Number(viewOffer.quantity) || 0)).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>

            {/* Quality, Routing & Notes */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 shrink-0">Deal Type:</span>
                <span className="font-bold text-slate-800">{viewOffer.scenario}</span>
              </div>
              {viewOffer.expectedQuality && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 shrink-0">Quality Spec:</span>
                  <span className="font-medium text-slate-800 text-right">{viewOffer.expectedQuality}</span>
                </div>
              )}
              {viewOffer.assignedQcStaff && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 shrink-0">Assigned QC Staff:</span>
                  <span className="font-bold text-indigo-800">{viewOffer.assignedQcStaff}</span>
                </div>
              )}
              {viewOffer.sourcingRoute && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 shrink-0">F16 Route:</span>
                  <span className="font-bold text-sky-900">
                    {viewOffer.sourcingRoute} {viewOffer.vehicleNumber ? `(${viewOffer.vehicleNumber})` : ''}
                    {Number(viewOffer.transportCharges) > 0 ? ` • Transport ₹${viewOffer.transportCharges}` : ''}
                  </span>
                </div>
              )}
              {(viewOffer.negotiationNotes || viewOffer.rejectionReason) && (
                <div className="pt-1.5 border-t border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Notes / Remarks</span>
                  <p className="text-slate-700 mt-0.5">{viewOffer.rejectionReason || viewOffer.negotiationNotes}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setViewOffer(null)}
                className="px-4 py-2 bg-[#0f766e] hover:bg-[#0d5f59] text-white font-bold rounded-xl text-xs transition"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Reusable SMS / WhatsApp Web Dispatch Modal */}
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

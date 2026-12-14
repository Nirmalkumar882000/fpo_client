import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Warehouse,
  Lock,
  Unlock,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Sliders,
  BellRing,
  PackagePlus,
  Send,
  ArrowLeft,
  Eye,
  EyeOff,
  Tag
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DataTable } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { CommsDispatchModal } from '../../components/common/CommsDispatchModal';
import { CommSendButton, useCommLookup, useCommViewer } from '../../components/common/CommDetailModal';
import { buildStockLockRequestMessage, buildRestockNotifyBuyerMessage } from '../../../shared/utils/communicationService';
import { isBuyerListable, buildBuyerListings, isScenarioB, listingIdForLot, lotSellingPrice } from '../../../shared/utils/inventoryStock';

const OPEN_REQUEST_STATUSES = ['Pending', 'ETA Shared'];

export const InventoryManagement = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    inventory,
    products = [],
    suppliers,
    fpo,
    stockRequests = [],
    confirmSupplierStockLock,
    toggleInventoryLock,
    fulfillStockRequestAndRestock,
    restockInventoryLot,
    updateLotSellingPrice,
    updateStockRequestStatus
  } = useApp();

  const findSent = useCommLookup();
  const commViewer = useCommViewer();
  const pendingRequestsCount = stockRequests.filter(r => OPEN_REQUEST_STATUSES.includes(r.status)).length;
  const waitingBuyersFor = (productId) =>
    stockRequests.filter(r => r.productId === productId && OPEN_REQUEST_STATUSES.includes(r.status)).length;
  const tabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(tabParam === 'scenario-b' ? 'Scenario B' : 'Scenario A');
  const [showNotifyPanel, setShowNotifyPanel] = useState(tabParam === 'requests');

  useEffect(() => {
    if (tabParam === 'requests') {
      setShowNotifyPanel(true);
    } else if (tabParam === 'scenario-b') {
      setActiveTab('Scenario B');
    } else if (tabParam === 'scenario-a') {
      setActiveTab('Scenario A');
    }
  }, [tabParam]);

  // F05 Decision 03 Modal (How supplier confirms to lock stock for FPO)
  const [selectedInv, setSelectedInv] = useState(null);
  const [isLockModalOpen, setIsLockModalOpen] = useState(false);
  const [isFullHeld, setIsFullHeld] = useState(true);
  const [revisedQty, setRevisedQty] = useState(0);
  const [confirmChannel, setConfirmChannel] = useState('SMS Reply Confirm');
  const [lockNotes, setLockNotes] = useState('');

  // C12 Buyer Stock Request Restock Modal
  const [selectedStockReq, setSelectedStockReq] = useState(null);
  const [isRestockModalOpen, setIsRestockModalOpen] = useState(false);
  const [restockQty, setRestockQty] = useState(50);
  const [restockNote, setRestockNote] = useState('');
  const [etaDateInput, setEtaDateInput] = useState('');

  // F19 Direct Warehouse Restock Modal (Scenario B lot)
  const [restockLot, setRestockLot] = useState(null);
  const [lotRestockQty, setLotRestockQty] = useState(50);
  const [lotRestockNote, setLotRestockNote] = useState('');

  // F19 Batch Selling Price Modal (Scenario B lot)
  const [priceLot, setPriceLot] = useState(null);
  const [lotPriceInput, setLotPriceInput] = useState('');

  // SMS / WhatsApp Web Confirmation Modal (Supplier or Buyer)
  const [commsConfig, setCommsConfig] = useState({
    isOpen: false,
    title: '',
    subtitle: '',
    recipientName: '',
    recipientPhone: '',
    recipientRole: 'Supplier',
    defaultMessage: '',
    flowTag: 'F05 Stock Lock Request',
    entityId: ''
  });

  const supplierStock = inventory.filter(i => i.scenario === 'Scenario A');
  const fpoWarehouseStock = inventory.filter(i => i.scenario === 'Scenario B');

  const currentTabItems = activeTab === 'Scenario A' ? supplierStock : fpoWarehouseStock;

  const totalAvailable = currentTabItems.reduce((acc, curr) => acc + (Number(curr.availableQuantity) || 0), 0);
  const totalLocked = currentTabItems.reduce((acc, curr) => acc + (Number(curr.lockedQuantity) || 0), 0);
  const totalSold = currentTabItems.reduce((acc, curr) => acc + (Number(curr.soldQuantity) || 0), 0);
  const outOfStockLots = currentTabItems.filter(i => (Number(i.availableQuantity) || 0) <= 0).length;
  const waitingBuyersInTab = [...new Set(currentTabItems.map(i => i.productId))]
    .reduce((acc, pid) => acc + waitingBuyersFor(pid), 0);

  const handleOpenLotRestock = (inv) => {
    setRestockLot(inv);
    const asked = stockRequests
      .filter(r => r.productId === inv.productId && OPEN_REQUEST_STATUSES.includes(r.status))
      .reduce((acc, r) => acc + (Number(r.requestedQuantity) || 0), 0);
    setLotRestockQty(Math.max(asked, 50));
    setLotRestockNote('');
  };

  const handleConfirmLotRestock = (e) => {
    e.preventDefault();
    if (!restockLot) return;
    const res = restockInventoryLot(restockLot.id, { quantity: lotRestockQty, notes: lotRestockNote });
    if (res) setRestockLot(null);
  };

  // The Buyer Portal shows one Scenario B (FPO warehouse) card per product and one
  // Scenario A card per supplier. This is the card this lot feeds:
  // Scenario B card stays listed at zero stock (Out of Stock + Notify Me);
  // a supplier's Scenario A card is hidden when that supplier's stock is zero (A-P3).
  const buyerListings = useMemo(
    () => buildBuyerListings(products, inventory, fpo?.shortTitle || fpo?.name),
    [products, inventory, fpo]
  );

  const renderBuyerPortalStatus = (row) => {
    const catalogueProduct = products.find(p => p.id === row.productId);
    let prod = buyerListings.find(l => l.id === listingIdForLot(row, catalogueProduct));
    // Every Scenario B batch sold out -> the single Out of Stock + Notify Me card.
    if (isScenarioB(row.scenario) && prod?.hiddenFromListing) {
      prod = buyerListings.find(l => l.id === row.productId && !l.hiddenFromListing) || prod;
    }
    const waiting = waitingBuyersFor(row.productId);
    let label;
    let tone;
    let Icon = Eye;
    if (!prod) {
      label = 'Not in Catalogue';
      tone = 'text-slate-400';
      Icon = EyeOff;
    } else if (prod.status !== 'Published') {
      label = prod.status === 'Draft' ? 'Draft · not listed' : 'Hidden by FPO';
      tone = 'text-slate-400';
      Icon = EyeOff;
    } else if ((Number(prod.availableQuantity) || 0) > 0) {
      label = 'Live on portal';
      tone = 'text-emerald-700';
    } else if (isBuyerListable(prod)) {
      label = 'Out of stock · Notify Me';
      tone = 'text-rose-600';
    } else {
      label = isScenarioB(row.scenario) ? 'Sold out · hidden' : 'Hidden (0 stock)';
      tone = 'text-slate-400';
      Icon = EyeOff;
    }
    return (
      <div className="space-y-1">
        <span className={`text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap ${tone}`} title="Buyer Portal">
          <Icon size={10} />
          <span>{label}</span>
        </span>
        {waiting > 0 && (
          <button
            type="button"
            onClick={() => setShowNotifyPanel(true)}
            className="flex items-center gap-1 text-[10px] font-bold text-amber-800 hover:underline whitespace-nowrap"
            title="Buyers waiting for this product (Notify Me)"
          >
            <BellRing size={10} />
            <span>{waiting} buyer{waiting > 1 ? 's' : ''} waiting</span>
          </button>
        )}
      </div>
    );
  };

  const handleOpenLockConfirmModal = (inv) => {
    setSelectedInv(inv);
    setIsFullHeld(true);
    setRevisedQty(inv.totalStock || inv.availableQuantity || 0);
    setConfirmChannel('SMS Reply Confirm');
    setLockNotes('');
    setIsLockModalOpen(true);
  };

  const handleSaveStockLock = (e) => {
    e.preventDefault();
    if (!selectedInv) return;
    confirmSupplierStockLock(selectedInv.id, {
      isFullQuantityHeld: isFullHeld,
      confirmedQuantity: revisedQty,
      confirmationChannel: confirmChannel,
      notes: lockNotes
    });
    setIsLockModalOpen(false);
  };

  const handleOpenStockCheckComms = (inv) => {
    const supplier = suppliers.find(s => s.id === inv.supplierId || s.name === inv.supplierName);
    setCommsConfig({
      isOpen: true,
      title: `F05 Decision 03: Request Stock Lock Confirmation`,
      subtitle: `${inv.productName} • Supplier: ${inv.supplierName}`,
      recipientName: inv.supplierName,
      recipientPhone: supplier?.mobile || '+91 94431 82740',
      recipientRole: 'Supplier',
      defaultMessage: buildStockLockRequestMessage({
        inventoryItem: inv,
        supplier,
        fpoName: fpo?.shortTitle || fpo?.name
      }),
      flowTag: 'F05 Stock Lock Request',
      entityId: inv.id
    });
  };

  const handleOpenRestockModal = (req) => {
    setSelectedStockReq(req);
    setRestockQty(Math.max(Number(req.requestedQuantity) || 25, 50));
    setRestockNote('');
    setIsRestockModalOpen(true);
  };

  const handleConfirmRestockAndNotify = (e) => {
    e.preventDefault();
    if (!selectedStockReq) return;
    const res = fulfillStockRequestAndRestock(selectedStockReq.id, {
      restockQuantity: restockQty,
      notes: restockNote
    });
    setIsRestockModalOpen(false);
    if (res) {
      setCommsConfig({
        isOpen: true,
        title: `Notify Buyer: Back in Stock (${selectedStockReq.id})`,
        subtitle: `Buyer: ${selectedStockReq.buyerBusinessName || selectedStockReq.buyerName} • Preferred: ${selectedStockReq.preferredChannel}`,
        recipientName: selectedStockReq.buyerBusinessName || selectedStockReq.buyerName,
        recipientPhone: selectedStockReq.buyerPhone,
        recipientRole: 'Buyer',
        defaultMessage: buildRestockNotifyBuyerMessage({
          request: selectedStockReq,
          product: res.product || products.find(p => p.id === selectedStockReq.productId),
          mode: 'restocked',
          restockedQty: restockQty,
          customNote: restockNote,
          fpoName: fpo?.shortTitle || fpo?.name
        }),
        flowTag: 'C12 Buyer Restock Alert',
        entityId: selectedStockReq.id
      });
    }
  };

  const handleSendEtaComms = (req) => {
    const suggestedEta = etaDateInput || new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN');
    updateStockRequestStatus(req.id, { status: 'ETA Shared', etaDate: suggestedEta, notes: 'Agent shared harvest ETA' });
    setCommsConfig({
      isOpen: true,
      title: `Share Harvest ETA with Buyer (${req.id})`,
      subtitle: `${req.productName} • Buyer: ${req.buyerBusinessName || req.buyerName}`,
      recipientName: req.buyerBusinessName || req.buyerName,
      recipientPhone: req.buyerPhone,
      recipientRole: 'Buyer',
      defaultMessage: buildRestockNotifyBuyerMessage({
        request: req,
        product: products.find(p => p.id === req.productId),
        mode: 'eta',
        etaDate: suggestedEta,
        fpoName: fpo?.shortTitle || fpo?.name
      }),
      flowTag: 'C12 Buyer ETA Update',
      entityId: req.id
    });
  };

  // ---- Shared cell renderers ----
  const stripCodes = (s = '') => String(s).replace(/\s*\((?:F|C|D)\d+[^)]*\)/g, '').trim();
  const iconBtn = 'p-2 rounded-lg border transition inline-flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed';
  const textBtn = 'px-3 py-1.5 rounded-lg text-xs font-semibold transition inline-flex items-center gap-1 whitespace-nowrap';

  const renderProduce = (row, sub) => (
    <div className="max-w-[230px]">
      <p className="font-semibold text-slate-900 text-sm truncate" title={row.productName}>{row.productName}</p>
      <p className="text-[11px] text-slate-400 font-mono">{row.id}</p>
      {sub}
    </div>
  );

  const renderStock = (row) => {
    const avail = Number(row.availableQuantity) || 0;
    const locked = Number(row.lockedQuantity) || 0;
    const sold = Number(row.soldQuantity) || 0;
    return (
      <div className="whitespace-nowrap">
        <p className={`text-sm font-bold ${avail <= 0 ? 'text-rose-600' : avail < 50 ? 'text-amber-700' : 'text-slate-900'}`}>
          {avail} <span className="text-xs font-semibold text-slate-500">{row.unit}</span>
        </p>
        <p className="text-[11px] text-slate-500">
          {locked > 0 && <span className="text-amber-700 font-semibold">{locked} locked · </span>}
          {sold} sold
        </p>
      </div>
    );
  };

  const renderStatus = (label, tone, row) => (
    <div className="space-y-1">
      <span className={`px-2.5 py-0.5 rounded-full border text-xs font-bold whitespace-nowrap inline-block ${tone}`}>{label}</span>
      {renderBuyerPortalStatus(row)}
    </div>
  );

  const columnsScenarioA = [
    {
      header: 'Produce',
      accessor: 'productName',
      render: (row) => renderProduce(
        row,
        <p className="text-xs text-slate-600 mt-0.5 truncate" title={`${row.supplierName} · ${row.location || ''}`}>
          {row.supplierName}
          {row.location && <span className="text-slate-400"> · {row.location}</span>}
        </p>
      )
    },
    {
      header: 'Price',
      accessor: 'agreedSupplierPrice',
      // Show the catalogue Selling Price (what buyers pay on the Buyer Portal).
      // The supplier's rate is shown underneath for reference.
      render: (row) => {
        const catalogueProduct = products.find(p => p.id === row.productId);
        const sell = Number(catalogueProduct?.salesPrice ?? catalogueProduct?.price ?? 0);
        const supplierRate = Number(row.agreedSupplierPrice) || 0;
        return (
          <div className="whitespace-nowrap">
            <p className="font-semibold text-slate-900 text-sm">
              {sell > 0 ? <>₹{sell}<span className="text-xs text-slate-500">/{row.unit}</span></> : '—'}
            </p>
            {supplierRate > 0 && (
              <p className="text-[11px] text-slate-500">
                Supplier ₹{supplierRate}
                {sell > 0 && <> · <span className="text-emerald-700">Commission ₹{Number((sell - supplierRate).toFixed(2))}</span></>}
              </p>
            )}
          </div>
        );
      }
    },
    {
      header: 'Stock',
      accessor: 'availableQuantity',
      render: renderStock
    },
    {
      header: 'Status',
      accessor: 'supplierLockStatus',
      render: (row) => {
        const isLocked = Boolean(row.isLocked);
        const raw = stripCodes(row.supplierLockStatus || (isLocked ? 'Confirmed & Locked' : 'Available'));
        const isPending = raw.toLowerCase().includes('pending');
        const tone = isLocked
          ? 'bg-amber-50 text-amber-800 border-amber-200'
          : isPending
            ? 'bg-sky-50 text-sky-800 border-sky-200'
            : 'bg-emerald-50 text-emerald-800 border-emerald-200';
        return (
          <div title={row.confirmationChannel ? `Confirmed via ${row.confirmationChannel}` : undefined}>
            {renderStatus(raw, tone, row)}
          </div>
        );
      }
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (row) => {
        const isLocked = Boolean(row.isLocked);
        return (
          <div className="flex items-center justify-end gap-1.5">
            <CommSendButton
              sent={findSent(row.id, { flowTag: 'F05 Stock Lock Request' })}
              onSend={() => handleOpenStockCheckComms(row)}
              onView={(rec) => commViewer.open(rec, () => handleOpenStockCheckComms(row))}
              sendTitle="Ask supplier to confirm stock (SMS / WhatsApp)"
            />
            <button
              onClick={() => toggleInventoryLock(row.id)}
              className={`${iconBtn} ${
                isLocked
                  ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
              title={isLocked ? 'Unlock stock (show in Buyer Portal)' : 'Lock stock (hide from Buyer Portal)'}
            >
              {isLocked ? <Unlock size={14} /> : <Lock size={14} />}
            </button>
            <button
              onClick={() => handleOpenLockConfirmModal(row)}
              className={`${textBtn} bg-[#0f766e] hover:bg-[#0d5f59] text-white`}
              title="Confirm the quantity the supplier holds, or adjust it"
            >
              <Sliders size={12} /> Adjust
            </button>
          </div>
        );
      }
    }
  ];

  const columnsScenarioB = [
    {
      header: 'Produce',
      accessor: 'productName',
      render: (row) => renderProduce(
        row,
        <p className="text-xs text-slate-600 mt-0.5 truncate" title={row.fpoWarehouse}>
          {row.fpoWarehouse || `${fpo?.shortTitle || fpo?.name || 'FPO'} Warehouse`}
        </p>
      )
    },
    {
      header: 'Price',
      accessor: 'purchasePrice',
      render: (row) => {
        const catalogueProduct = products.find(p => p.id === row.productId);
        const catPrice = Number(catalogueProduct?.salesPrice ?? catalogueProduct?.price ?? 0);
        const sell = lotSellingPrice(row, catPrice);
        const cost = Number(row.purchasePrice) || 0;
        const margin = sell - cost;
        const ownPrice = Number(row.salesPrice) > 0 && Number(row.salesPrice) !== catPrice;
        return (
          <div className="whitespace-nowrap">
            <p className="font-semibold text-slate-900 text-sm">
              ₹{sell}<span className="text-xs text-slate-500">/{row.unit}</span>
              {ownPrice && <span className="ml-1.5 px-1 rounded bg-sky-50 text-[10px] font-bold text-sky-700">Batch price</span>}
            </p>
            <p className="text-[11px] text-slate-500">
              Cost ₹{cost} · <span className={margin > 0 ? 'text-emerald-700' : 'text-rose-600'}>Margin ₹{margin}</span>
            </p>
          </div>
        );
      }
    },
    {
      header: 'Stock',
      accessor: 'availableQuantity',
      render: renderStock
    },
    {
      header: 'Status',
      accessor: 'stockStatus',
      render: (row) => {
        const avail = Number(row.availableQuantity) || 0;
        const isLocked = Boolean(row.isLocked);
        const label = isLocked
          ? 'Locked'
          : avail <= 0
            ? (Number(row.lockedQuantity) > 0 ? 'Reserved for orders' : 'Out of stock')
            : avail < 50
              ? 'Low stock'
              : 'In stock';
        const tone = isLocked
          ? 'bg-amber-50 text-amber-800 border-amber-200'
          : avail <= 0
            ? 'bg-rose-50 text-rose-700 border-rose-200'
            : avail < 50
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : 'bg-emerald-50 text-emerald-700 border-emerald-200';
        return renderStatus(label, tone, row);
      }
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (row) => {
        const isLocked = Boolean(row.isLocked);
        const avail = Number(row.availableQuantity) || 0;
        return (
          <div className="flex items-center justify-end gap-1.5">
            <button
              onClick={() => {
                const catalogueProduct = products.find(p => p.id === row.productId);
                setPriceLot(row);
                setLotPriceInput(String(lotSellingPrice(row, catalogueProduct?.salesPrice ?? catalogueProduct?.price)));
              }}
              className={`${iconBtn} bg-white border-slate-200 text-slate-600 hover:bg-sky-50 hover:text-sky-800`}
              title="Set selling price for this batch"
            >
              <Tag size={14} />
            </button>
            <button
              onClick={() => toggleInventoryLock(row.id)}
              disabled={!isLocked && avail <= 0}
              className={`${iconBtn} ${
                isLocked
                  ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
              title={isLocked ? 'Unlock stock (back on sale)' : 'Lock stock (Buyer Portal shows Out of Stock)'}
            >
              {isLocked ? <Unlock size={14} /> : <Lock size={14} />}
            </button>
            <button
              onClick={() => handleOpenLotRestock(row)}
              className={`${textBtn} ${
                avail <= 0
                  ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                  : 'bg-white border border-teal-200 text-[#0f766e] hover:bg-teal-50'
              }`}
              title="Add received stock & notify waiting buyers"
            >
              <PackagePlus size={12} /> Restock
            </button>
          </div>
        );
      }
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          {showNotifyPanel && (
            <button
              type="button"
              onClick={() => {
                setShowNotifyPanel(false);
                if (tabParam) setSearchParams({});
              }}
              className="p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-[#f4f8f7] hover:text-[#0f766e] transition shadow-2xs"
              title="Back to Inventory Matrix"
            >
              <ArrowLeft size={16} />
            </button>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Inventory</h1>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Stock held at supplier sites and in the FPO warehouse.
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            if (showNotifyPanel && tabParam) setSearchParams({});
            setShowNotifyPanel(!showNotifyPanel);
          }}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 border ${
            showNotifyPanel
              ? 'bg-[#f59e0b] text-slate-950 border-[#f59e0b] shadow-xs'
              : 'bg-white text-amber-800 border-amber-200 hover:bg-amber-50'
          }`}
          title="View Buyer Out-of-Stock Notify Me Restock Requests"
        >
          {showNotifyPanel ? <ArrowLeft size={14} /> : <BellRing size={14} />}
          <span>{showNotifyPanel ? 'Back to Inventory' : `Restock Requests (${stockRequests.length})`}</span>
          {pendingRequestsCount > 0 && !showNotifyPanel && (
            <span className="px-1.5 py-0.2 bg-[#f59e0b] text-slate-950 rounded-full text-[10px] font-extrabold">
              {pendingRequestsCount}
            </span>
          )}
        </button>
      </div>

      {/* Tabs directly above the List View (strictly Inventory Scenarios) */}
      {!showNotifyPanel && (
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200/80 rounded-2xl shadow-2xs w-fit">
          <button
            onClick={() => setActiveTab('Scenario A')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 ${
              activeTab === 'Scenario A'
                ? 'bg-[#0f766e] text-white shadow-xs'
                : 'text-slate-600 hover:bg-[#f4f8f7] hover:text-slate-900'
            }`}
          >
            <MapPin size={14} />
            <span>Supplier Site ({supplierStock.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('Scenario B')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 ${
              activeTab === 'Scenario B'
                ? 'bg-[#0f766e] text-white shadow-xs'
                : 'text-slate-600 hover:bg-[#f4f8f7] hover:text-slate-900'
            }`}
          >
            <Warehouse size={14} />
            <span>FPO Warehouse ({fpoWarehouseStock.length})</span>
          </button>
        </div>
      )}

      {showNotifyPanel ? (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl border bg-amber-50/70 border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                C12 Buyer Restock Handling Workflow
              </span>
              <p className="text-xs font-semibold text-slate-800">
                Incoming "Notify Me" asks from buyers on Out-of-Stock items. Restock warehouse quantity and immediately dispatch WhatsApp Web / SMS alerts.
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="text-[10px] uppercase font-bold text-amber-700 block">Pending Buyer Asks</span>
              <span className="text-lg font-extrabold text-amber-900">{pendingRequestsCount} Active</span>
            </div>
          </div>

          {stockRequests.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
              <BellRing size={28} className="mx-auto text-slate-300" />
              <h3 className="text-sm font-bold text-slate-800">No Buyer Out-of-Stock Requests Yet</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                When a buyer clicks "Notify Me" on an out-of-stock Scenario B item in the Buyer Portal, their request appears here for restocking & notification.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {stockRequests.map(req => (
                <div
                  key={req.id}
                  className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-xs text-slate-800">{req.id}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        req.status === 'Restocked & Notified'
                          ? 'bg-emerald-100 text-emerald-800'
                          : req.status === 'ETA Shared'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-amber-100 text-amber-900'
                      }`}>
                        {req.status}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(req.requestedAt).toLocaleString()}
                      </span>
                    </div>
                    <h4 className="font-extrabold text-sm text-slate-900">{req.productName}</h4>
                    <p className="text-xs text-slate-600">
                      Buyer: <strong>{req.buyerBusinessName || req.buyerName}</strong> • Phone:{' '}
                      <span className="font-mono">{req.buyerPhone}</span> • Channel:{' '}
                      <strong>{req.preferredChannel}</strong>
                    </p>
                    <p className="text-xs text-emerald-800 font-semibold">
                      Requested Quantity: {req.requestedQuantity} {req.unit}
                      {req.neededByDate && ` • Needed By: ${req.neededByDate}`}
                      {req.notes && ` • Note: "${req.notes}"`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {req.status !== 'Restocked & Notified' && (
                      <button
                        type="button"
                        onClick={() => handleOpenRestockModal(req)}
                        className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-xs flex items-center space-x-1.5"
                      >
                        <PackagePlus size={14} />
                        <span>Restock & Notify Buyer (SMS/WA)</span>
                      </button>
                    )}
                    <CommSendButton
                      sent={findSent(req.id, { flowTag: ['C12 Buyer ETA Update', 'C12 Buyer Restock Alert'] })}
                      onView={(rec) => commViewer.open(rec, () => handleSendEtaComms(req))}
                      label="Buyer Alert"
                      className="py-2 rounded-xl"
                    >
                      <button
                        type="button"
                        onClick={() => handleSendEtaComms(req)}
                        className="px-3 py-2 bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-xs font-bold rounded-xl flex items-center space-x-1.5"
                      >
                        <Send size={13} />
                        <span>{req.status === 'Restocked & Notified' ? 'Resend Stock Alert' : 'Send ETA (SMS/WA)'}</span>
                      </button>
                    </CommSendButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Summary: one-line rule + stat tiles */}
          <div className="space-y-3">
            <p className="text-xs text-slate-500">
              {activeTab === 'Scenario A'
                ? 'Goods stay at the supplier\'s farm. Ask the supplier to confirm stock before it goes live; items with 0 stock are hidden from buyers.'
                : 'Goods are owned and stored by the FPO. Items stay listed for buyers; at 0 stock they show Out of Stock with a Notify Me button.'}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Available', value: totalAvailable, tone: 'text-slate-900' },
                { label: 'Locked', value: totalLocked, tone: 'text-amber-700' },
                { label: 'Sold', value: totalSold, tone: 'text-emerald-700' },
                {
                  label: activeTab === 'Scenario A' ? 'Hidden (0 stock)' : 'Out of stock',
                  value: `${outOfStockLots} ${outOfStockLots === 1 ? 'batch' : 'batches'}`,
                  tone: outOfStockLots > 0 ? 'text-rose-600' : 'text-slate-900'
                }
              ].map(s => (
                <div key={s.label} className="bg-white rounded-xl border border-slate-200 px-4 py-3">
                  <p className="text-[11px] text-slate-500">{s.label}</p>
                  <p className={`text-lg font-bold ${s.tone}`}>{s.value}</p>
                </div>
              ))}
            </div>
            {waitingBuyersInTab > 0 && (
              <button
                type="button"
                onClick={() => setShowNotifyPanel(true)}
                className="w-full p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs font-semibold text-amber-900 flex items-center justify-between hover:bg-amber-100 transition"
              >
                <span className="inline-flex items-center gap-1.5">
                  <BellRing size={14} /> {waitingBuyersInTab} buyer{waitingBuyersInTab > 1 ? 's are' : ' is'} waiting for restock
                </span>
                <span>View requests →</span>
              </button>
            )}
          </div>

          <DataTable
            columns={activeTab === 'Scenario A' ? columnsScenarioA : columnsScenarioB}
            data={currentTabItems}
            searchPlaceholder="Search produce, batch or supplier..."
            filterKey="stockStatus"
            filterOptions={['In Stock', 'Stock Locked', 'Out of Stock']}
          />
        </>
      )}

      {/* F05 Decision 03 Modal: Supplier Stock Lock & Quantity Verification */}
      <Modal
        isOpen={isLockModalOpen}
        onClose={() => setIsLockModalOpen(false)}
        title="F05 Decision 03 (C05): Supplier Stock Lock Confirmation"
        subtitle={`${selectedInv?.productName} • Supplier: ${selectedInv?.supplierName}`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveStockLock} className="space-y-4 text-xs">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">QC Accepted Total Qty:</span>
              <strong className="text-slate-900">{selectedInv?.totalStock} {selectedInv?.unit}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Order Locked Qty:</span>
              <strong className="text-amber-700">{selectedInv?.lockedQuantity || 0} {selectedInv?.unit}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Current Buyer-Available Pool:</span>
              <strong className="text-emerald-800">{selectedInv?.availableQuantity} {selectedInv?.unit}</strong>
            </div>
          </div>

          {/* Decision D07 */}
          <div className="space-y-2">
            <label className="block font-bold text-slate-800 uppercase tracking-wider">
              Decision D07 (F05 Step 3): Is the supplier still holding & locking the full quantity?
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsFullHeld(true);
                  setRevisedQty(selectedInv?.totalStock || 0);
                }}
                className={`p-3 rounded-xl border-2 text-left transition ${
                  isFullHeld
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <span className="font-bold flex items-center space-x-1">
                  <CheckCircle2 size={14} />
                  <span>Yes: Full Qty Locked</span>
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">
                  Supplier confirmed full {selectedInv?.totalStock} {selectedInv?.unit} reserved for FPO.
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsFullHeld(false)}
                className={`p-3 rounded-xl border-2 text-left transition ${
                  !isFullHeld
                    ? 'border-amber-600 bg-amber-50 text-amber-950'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <span className="font-bold flex items-center space-x-1">
                  <AlertTriangle size={14} />
                  <span>No: Correct Quantity</span>
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">
                  Shrinkage or local sale occurred; update available qty before listing.
                </span>
              </button>
            </div>
          </div>

          {!isFullHeld && (
            <div>
              <label className="block font-bold text-amber-900 mb-1">
                Corrected Total Quantity Still Held at Farm ({selectedInv?.unit})
              </label>
              <input
                type="number"
                required
                min={selectedInv?.lockedQuantity || 0}
                value={revisedQty}
                onChange={(e) => setRevisedQty(Number(e.target.value))}
                className="w-full px-3.5 py-2 bg-amber-50 border border-amber-300 rounded-xl text-sm font-bold text-slate-900"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">
                New Buyer Portal available quantity will sync to: <strong>{Math.max(0, revisedQty - (selectedInv?.lockedQuantity || 0))} {selectedInv?.unit}</strong>
              </span>
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700 mb-1">How Supplier Confirmed Stock Lock (C05)</label>
            <select
              value={confirmChannel}
              onChange={(e) => setConfirmChannel(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
            >
              <option value="SMS Reply Confirm">SMS Reply Confirmation ("LOCK YES")</option>
              <option value="WhatsApp Confirmation">WhatsApp Web Supplier Confirmation</option>
              <option value="FPO Verification Call">FPO Staff Verification Call</option>
              <option value="Supplier Portal Self-Update">Supplier Self-Service Update</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Audit Notes</label>
            <input
              type="text"
              value={lockNotes}
              onChange={(e) => setLockNotes(e.target.value)}
              placeholder="e.g. Supplier confirmed stock sealed in cool shed for Buyer Portal."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsLockModalOpen(false)} className="px-4 py-2 text-slate-600 rounded-xl">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl shadow-xs">
              {isFullHeld ? 'Confirm & Lock Full Stock' : 'Update & Sync Stock Quantity'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isRestockModalOpen}
        onClose={() => setIsRestockModalOpen(false)}
        title="Restock Produce & Notify Buyer (C12)"
        subtitle={`${selectedStockReq?.productName} • Buyer Request: ${selectedStockReq?.id}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleConfirmRestockAndNotify} className="space-y-4 text-xs">
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1">
            <p className="font-bold text-emerald-950">
              Buyer Requested: {selectedStockReq?.requestedQuantity} {selectedStockReq?.unit}
            </p>
            <p className="text-emerald-800">
              Submitting updates BOTH Warehouse Inventory & live Buyer Portal stock count, then opens WhatsApp Web / SMS alert to notify {selectedStockReq?.buyerBusinessName || selectedStockReq?.buyerName}.
            </p>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Add Fresh Available Quantity ({selectedStockReq?.unit || 'KG'}) *
            </label>
            <input
              type="number"
              min="1"
              required
              value={restockQty}
              onChange={(e) => setRestockQty(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Batch / Harvest Note for Buyer</label>
            <input
              type="text"
              value={restockNote}
              onChange={(e) => setRestockNote(e.target.value)}
              placeholder="e.g. Fresh FPO harvest arrived at Udumalpet Hub, Grade A certified."
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
            <button type="button" onClick={() => setIsRestockModalOpen(false)} className="px-4 py-2 text-slate-600 rounded-xl">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl">
              Restock & Open Buyer Alert
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(restockLot)}
        onClose={() => setRestockLot(null)}
        title="F19: Restock FPO Warehouse Lot"
        subtitle={`${restockLot?.productName || ''} • ${restockLot?.id || ''}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleConfirmLotRestock} className="space-y-4 text-xs">
          <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">Currently Available:</span>
              <strong className="text-slate-900">{restockLot?.availableQuantity || 0} {restockLot?.unit}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Locked / Reserved:</span>
              <strong className="text-amber-700">{restockLot?.lockedQuantity || 0} {restockLot?.unit}</strong>
            </div>
            {restockLot && waitingBuyersFor(restockLot.productId) > 0 && (
              <p className="pt-1 text-amber-800 font-semibold flex items-center gap-1">
                <BellRing size={12} />
                {waitingBuyersFor(restockLot.productId)} buyer(s) asked Notify Me — they will be alerted automatically.
              </p>
            )}
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Received Quantity to Add ({restockLot?.unit || 'KG'}) *
            </label>
            <input
              type="number"
              min="1"
              required
              value={lotRestockQty}
              onChange={(e) => setLotRestockQty(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold font-mono"
            />
            <span className="text-[10px] text-slate-500 mt-1 block">
              Buyer Portal will show: <strong>{(Number(restockLot?.availableQuantity) || 0) + (Number(lotRestockQty) || 0)} {restockLot?.unit}</strong> available from this lot.
            </span>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Batch / Receiving Note</label>
            <input
              type="text"
              value={lotRestockNote}
              onChange={(e) => setLotRestockNote(e.target.value)}
              placeholder="e.g. Fresh batch received at central warehouse, QC passed."
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
            <button type="button" onClick={() => setRestockLot(null)} className="px-4 py-2 text-slate-600 rounded-xl">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl">
              Restock & Update Buyer Portal
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(priceLot)}
        onClose={() => setPriceLot(null)}
        title="F19: Batch Selling Price"
        subtitle={`${priceLot?.productName || ''} • ${priceLot?.id || ''}`}
        maxWidth="max-w-md"
      >
        {priceLot && (() => {
          const catalogueProduct = products.find(p => p.id === priceLot.productId);
          const catPrice = Number(catalogueProduct?.salesPrice ?? catalogueProduct?.price ?? 0);
          const cost = Number(priceLot.purchasePrice) || 0;
          const newPrice = Number(lotPriceInput) || 0;
          return (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (updateLotSellingPrice(priceLot.id, newPrice)) setPriceLot(null);
              }}
              className="space-y-4 text-xs"
            >
              <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Purchase Cost:</span>
                  <strong className="text-slate-900">₹{cost}/{priceLot.unit}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Catalogue Selling Price:</span>
                  <strong className="text-slate-900">₹{catPrice}/{priceLot.unit}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Available in this batch:</span>
                  <strong className="text-emerald-800">{priceLot.availableQuantity} {priceLot.unit}</strong>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Selling Price for this batch (₹ per {priceLot.unit}) *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={lotPriceInput}
                  onChange={(e) => setLotPriceInput(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold font-mono"
                />
                <span className={`text-[10px] mt-1 block ${newPrice > 0 && newPrice <= cost ? 'text-rose-600 font-semibold' : 'text-slate-500'}`}>
                  Margin: ₹{newPrice - cost}/{priceLot.unit}.{' '}
                  {newPrice === catPrice
                    ? 'Same as catalogue price — shares the standard Scenario B card.'
                    : 'Shown as a separate Scenario B card in the Buyer Portal at this price.'}
                </span>
              </div>
              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setLotPriceInput(String(catPrice))} className="px-3 py-2 text-sky-800 rounded-xl">
                  Use Catalogue Price
                </button>
                <button type="button" onClick={() => setPriceLot(null)} className="px-4 py-2 text-slate-600 rounded-xl">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl">
                  Save Price
                </button>
              </div>
            </form>
          );
        })()}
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
        flowTag={commsConfig.flowTag}
        entityId={commsConfig.entityId}
      />
    </div>
  );
};

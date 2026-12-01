import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CreditCard,
  QrCode,
  CheckCircle2,
  XCircle,
  Upload,
  Camera,
  AlertTriangle,
  IndianRupee,
  ShieldCheck,
  FileCheck
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useBuyer } from '../../context/BuyerContext';
import { isWholesaleClient, computeClientCreditSummary } from '../../../shared/utils/wholesaleEngine';

export const Payment = () => {
  const navigate = useNavigate();
  const { clearCart } = useCart();
  const { createOrder, activeClient, orders = [] } = useBuyer();

  // Retrieve checkout draft
  const draftStr = sessionStorage.getItem('velaan_checkout_draft');
  const draft = draftStr ? JSON.parse(draftStr) : null;

  if (!draft) {
    navigate('/buyer/cart');
    return null;
  }

  const isScenarioA = draft.scenario === 'Scenario A' || draft.scenario === 'A';
  const isWholesale = draft.orderCategory === 'Wholesale B2B' || isWholesaleClient(activeClient);
  const creditSummary = computeClientCreditSummary(activeClient, orders);
  const hasSufficientCredit = creditSummary.availableCredit >= Number(draft.grandTotal || 0);

  // Scenario A Payment Options: Razorpay online (2% fee), COD, Wholesale Credit (Net 30), NEFT/RTGS
  const [scenarioAMode, setScenarioAMode] = useState('Razorpay (Online)');
  const [neftUtr, setNeftUtr] = useState('');
  const razorpayFee = scenarioAMode === 'Razorpay (Online)' ? Math.round(draft.grandTotal * 0.02) : 0;
  const finalPayable = draft.grandTotal + razorpayFee;

  // Scenario B Payment State: Agent QR photo evidence (Flow F22)
  const [photoEvidenceUrl, setPhotoEvidenceUrl] = useState('');
  const [utrNumber, setUtrNumber] = useState('');
  const [evidenceError, setEvidenceError] = useState('');

  // Agent QR details
  const agentName = 'Dr. K. Senthilvelan (FPO Lead Agent)';
  const agentUpi = 'velaanbay@upi';
  const qrCodeUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=velaanbay@upi&pn=Velaan%20Bay%20FPO&cu=INR';

  // File upload reader
  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setEvidenceError('Photo screenshot must be smaller than 2MB for demo LocalStorage.');
      return;
    }

    setEvidenceError('');
    const reader = new FileReader();
    reader.onload = (event) => {
      setPhotoEvidenceUrl(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  // Scenario A Submit (Flow F10 + Wholesale Credit/NEFT)
  const handleScenarioASubmit = () => {
    if (scenarioAMode === 'Wholesale Credit (Net 30)' && !hasSufficientCredit) {
      setEvidenceError(`Insufficient B2B credit limit. Available: ₹${creditSummary.availableCredit.toLocaleString('en-IN')}, Order Total: ₹${draft.grandTotal.toLocaleString('en-IN')}.`);
      return;
    }

    const txnId = scenarioAMode === 'Razorpay (Online)'
      ? `pay_rzp_mock_${Math.floor(10000000 + Math.random() * 90000000)}`
      : scenarioAMode === 'Wholesale Credit (Net 30)'
        ? `NET30-${draft.poNumber || Math.floor(100000 + Math.random() * 900000)}`
        : scenarioAMode === 'NEFT / RTGS Bulk Transfer'
          ? (neftUtr || `UTR-${Math.floor(10000000 + Math.random() * 90000000)}`)
          : 'COD_ON_DELIVERY';

    const resolvedStatus = scenarioAMode === 'Razorpay (Online)' || scenarioAMode === 'NEFT / RTGS Bulk Transfer'
      ? 'Paid'
      : scenarioAMode === 'Wholesale Credit (Net 30)'
        ? 'Credit Approved - Due Net 30'
        : 'COD';

    const newOrder = createOrder({
      ...draft,
      paymentMode: scenarioAMode,
      gatewayFee: razorpayFee,
      grandTotal: finalPayable,
      transactionId: txnId,
      paymentStatus: resolvedStatus
    });

    clearCart();
    sessionStorage.removeItem('velaan_checkout_draft');
    navigate('/buyer/payment-success', { state: { order: newOrder } });
  };

  // Wholesale Credit Settlement option usable across Scenario A or Scenario B
  const handleWholesaleCreditOrderSubmit = () => {
    if (!hasSufficientCredit) {
      setEvidenceError(`Insufficient B2B credit limit. Available: ₹${creditSummary.availableCredit.toLocaleString('en-IN')}.`);
      return;
    }
    const newOrder = createOrder({
      ...draft,
      orderCategory: 'Wholesale B2B',
      paymentMode: 'Wholesale Credit (Net 30)',
      gatewayFee: 0,
      grandTotal: draft.grandTotal,
      transactionId: `NET30-${draft.poNumber || Math.floor(100000 + Math.random() * 900000)}`,
      paymentStatus: 'Credit Approved - Due Net 30'
    });
    clearCart();
    sessionStorage.removeItem('velaan_checkout_draft');
    navigate('/buyer/payment-success', { state: { order: newOrder } });
  };

  // Scenario B Submit (Flow F22 & Decision D26)
  const handleScenarioBSubmit = () => {
    // Decision D26: Photo evidence attached check
    if (!photoEvidenceUrl) {
      setEvidenceError('Decision D26: Please attach payment screenshot/photo evidence before submitting.');
      return;
    }

    const newOrder = createOrder({
      ...draft,
      paymentMode: 'Agent QR (UPI)',
      gatewayFee: 0,
      grandTotal: draft.grandTotal,
      transactionId: utrNumber || `UPI-APP-${Math.floor(1000000 + Math.random() * 9000000)}`,
      paymentProofUrl: photoEvidenceUrl,
      paymentStatus: 'Payment Submitted - To Verify' // Slide 29 / F22 Step 5
    });

    clearCart();
    sessionStorage.removeItem('velaan_checkout_draft');
    navigate('/buyer/payment-success', { state: { order: newOrder } });
  };

  // Cancel Payment Simulation (Flow F10 & Decision D12: Release locked stock)
  const handleCancelPayment = () => {
    sessionStorage.removeItem('velaan_checkout_draft');
    navigate('/buyer/payment-failed');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Payment Settlement Simulation</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          {isScenarioA
            ? 'Scenario A Workflow (Flow F10): Simulated Razorpay Gateway with 2% fee or Cash on Delivery.'
            : 'Scenario B Workflow (Flow F22): FPO Agent UPI QR Code with mandatory payment photo evidence.'}
        </p>
      </div>

      {isScenarioA ? (
        /* SCENARIO A PAYMENT SIMULATION (FLOW F10) */
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
            <CreditCard className="text-emerald-700" size={18} />
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Scenario A Payment Options (Flow F10)
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label
              className={`p-4 rounded-2xl border-2 cursor-pointer transition flex flex-col justify-between ${
                scenarioAMode === 'Razorpay (Online)'
                  ? 'border-emerald-600 bg-emerald-50/50'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-emerald-950 text-xs">Simulated Razorpay Online</span>
                  <input
                    type="radio"
                    name="scenA"
                    checked={scenarioAMode === 'Razorpay (Online)'}
                    onChange={() => setScenarioAMode('Razorpay (Online)')}
                    className="text-emerald-600"
                  />
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Instant card, net banking or UPI payment simulation with 2% payment gateway charge.
                </p>
              </div>
              <span className="text-xs font-bold text-emerald-900 mt-2 block">
                Gateway Fee: +₹{Math.round(draft.grandTotal * 0.02)} (2%)
              </span>
            </label>

            <label
              className={`p-4 rounded-2xl border-2 cursor-pointer transition flex flex-col justify-between ${
                scenarioAMode === 'Cash on Delivery'
                  ? 'border-emerald-600 bg-emerald-50/50'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-slate-900 text-xs">Cash on Delivery (COD)</span>
                  <input
                    type="radio"
                    name="scenA"
                    checked={scenarioAMode === 'Cash on Delivery'}
                    onChange={() => setScenarioAMode('Cash on Delivery')}
                    className="text-emerald-600"
                  />
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Pay in cash at delivery handover to the assigned driver or farm representative.
                </p>
              </div>
              <span className="text-xs font-bold text-slate-700 mt-2 block">
                No Gateway Fee
              </span>
            </label>

            {isWholesale && (
              <>
                <label
                  className={`p-4 rounded-2xl border-2 cursor-pointer transition flex flex-col justify-between ${
                    scenarioAMode === 'Wholesale Credit (Net 30)'
                      ? 'border-indigo-600 bg-indigo-50/60'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-indigo-950 text-xs">Wholesale B2B Credit (Net 30 Days)</span>
                      <input
                        type="radio"
                        name="scenA"
                        checked={scenarioAMode === 'Wholesale Credit (Net 30)'}
                        onChange={() => setScenarioAMode('Wholesale Credit (Net 30)')}
                        className="text-indigo-600"
                      />
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      Book against approved FPO institutional credit line. Available Credit:{' '}
                      <strong className={hasSufficientCredit ? 'text-emerald-800' : 'text-rose-600'}>
                        ₹{creditSummary.availableCredit.toLocaleString('en-IN')}
                      </strong>
                    </p>
                  </div>
                  <span className="text-xs font-bold text-indigo-800 mt-2 block">
                    0% Fee • Due in 30 Days {draft.poNumber ? `(${draft.poNumber})` : ''}
                  </span>
                </label>

                <label
                  className={`p-4 rounded-2xl border-2 cursor-pointer transition flex flex-col justify-between ${
                    scenarioAMode === 'NEFT / RTGS Bulk Transfer'
                      ? 'border-emerald-600 bg-emerald-50/50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-slate-900 text-xs">NEFT / RTGS Bank Transfer</span>
                      <input
                        type="radio"
                        name="scenA"
                        checked={scenarioAMode === 'NEFT / RTGS Bulk Transfer'}
                        onChange={() => setScenarioAMode('NEFT / RTGS Bulk Transfer')}
                        className="text-emerald-600"
                      />
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      Direct corporate bank settlement with zero payment gateway surcharge.
                    </p>
                    {scenarioAMode === 'NEFT / RTGS Bulk Transfer' && (
                      <input
                        type="text"
                        placeholder="Enter Bank UTR Ref (Optional)"
                        value={neftUtr}
                        onChange={(e) => setNeftUtr(e.target.value)}
                        className="mt-2 w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-[11px] font-mono"
                      />
                    )}
                  </div>
                  <span className="text-xs font-bold text-emerald-800 mt-2 block">0% Fee • Instant B2B Invoice</span>
                </label>
              </>
            )}
          </div>

          {evidenceError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-start space-x-2 font-medium">
              <AlertTriangle size={15} className="shrink-0 text-rose-600 mt-0.5" />
              <span>{evidenceError}</span>
            </div>
          )}

          {/* Amount Breakdown */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-1.5">
            <div className="flex justify-between text-slate-600">
              <span>Order Amount:</span>
              <span className="font-semibold text-slate-800">₹{draft.grandTotal.toLocaleString()}</span>
            </div>
            {scenarioAMode === 'Razorpay (Online)' && (
              <div className="flex justify-between text-slate-600">
                <span>Simulated 2% Gateway Charge:</span>
                <span className="font-semibold text-slate-800">₹{razorpayFee}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-200">
              <span>Total Payable:</span>
              <span className="text-emerald-950 text-base">₹{finalPayable.toLocaleString()}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleCancelPayment}
              className="w-full sm:w-auto px-5 py-2.5 border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold rounded-xl transition flex items-center justify-center space-x-1"
            >
              <XCircle size={15} />
              <span>Cancel Payment & Release Stock (D12)</span>
            </button>

            <button
              type="button"
              onClick={handleScenarioASubmit}
              className="w-full sm:w-auto px-8 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center space-x-1.5"
            >
              <CheckCircle2 size={16} />
              <span>Confirm & Place Order (F10)</span>
            </button>
          </div>
        </div>
      ) : (
        /* SCENARIO B PAYMENT SIMULATION: AGENT QR WITH PHOTO EVIDENCE (FLOW F22) */
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
            <QrCode className="text-sky-700" size={18} />
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Scenario B: FPO Agent UPI QR Code (Flow F22)
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            {/* Left: Agent QR Display */}
            <div className="p-6 bg-sky-50/60 rounded-3xl border border-sky-100 text-center space-y-3">
              <span className="text-[11px] font-bold uppercase text-sky-900 tracking-wider">
                Scan with any UPI App (GPay / PhonePe / Paytm)
              </span>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm inline-block">
                <img
                  src={qrCodeUrl}
                  alt="Agent UPI QR Code"
                  className="w-48 h-48 mx-auto"
                />
              </div>

              <div className="text-xs space-y-1">
                <p className="font-bold text-slate-900">{agentName}</p>
                <p className="font-mono text-emerald-800 font-bold bg-white px-3 py-1 rounded-full border border-sky-200 inline-block">
                  {agentUpi}
                </p>
                <p className="text-xs font-bold text-slate-900 pt-1">
                  Amount to Pay: <span className="text-emerald-950 text-base font-extrabold">₹{draft.grandTotal.toLocaleString()}</span>
                </p>
              </div>
            </div>

            {/* Right: Mandatory Photo Evidence Upload (Decision D26) */}
            <div className="space-y-4">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Attach Payment Evidence (Decision D26)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  As required by Flow F22, an order without attached payment proof cannot be confirmed and remains in "Payment Pending" status.
                </p>
              </div>

              {evidenceError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-start space-x-2 font-medium">
                  <AlertTriangle size={15} className="shrink-0 text-rose-600 mt-0.5" />
                  <span>{evidenceError}</span>
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Upload Screenshot of Payment Success:
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100 cursor-pointer"
                />
              </div>

              {photoEvidenceUrl && (
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center space-x-3 text-xs">
                  <img
                    src={photoEvidenceUrl}
                    alt="Uploaded proof"
                    className="w-12 h-12 rounded-lg object-cover border border-emerald-300"
                  />
                  <div>
                    <span className="font-bold text-emerald-950 block">Payment Screenshot Attached ✓</span>
                    <span className="text-[10px] text-emerald-700">Ready to submit for Accounts verification</span>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  UPI UTR / Transaction Reference (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 432198001244"
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="pt-2 space-y-2">
                <button
                  type="button"
                  onClick={handleScenarioBSubmit}
                  className="w-full py-3 bg-sky-700 hover:bg-sky-800 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center space-x-2"
                >
                  <FileCheck size={16} />
                  <span>Submit Payment Evidence (F22)</span>
                </button>

                {isWholesale && (
                  <button
                    type="button"
                    onClick={handleWholesaleCreditOrderSubmit}
                    disabled={!hasSufficientCredit}
                    className={`w-full py-2.5 rounded-xl font-bold text-xs border transition flex items-center justify-center space-x-2 ${
                      hasSufficientCredit
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-900 hover:bg-indigo-100'
                        : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <ShieldCheck size={15} />
                    <span>
                      Or Book on B2B Credit (Net 30) • Available ₹{creditSummary.availableCredit.toLocaleString('en-IN')}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

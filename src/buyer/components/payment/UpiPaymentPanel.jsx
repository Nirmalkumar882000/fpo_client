import React, { useState } from 'react';
import {
  QrCode,
  Copy,
  Check,
  Upload,
  AlertTriangle,
  FileCheck,
  X,
  Smartphone
} from 'lucide-react';

// UPI UTR / RRN is a 12-digit bank reference number shown in every UPI app
export const UTR_PATTERN = /^\d{12}$/;

// Builds a UPI intent QR with the payee, amount and order note pre-filled.
export const buildUpiQrUrl = ({ upiId, payeeName, amount, note }) => {
  const params = new URLSearchParams({
    pa: upiId,
    pn: payeeName || 'Velaan Bay FPO',
    am: Number(amount || 0).toFixed(2),
    cu: 'INR'
  });
  if (note) params.set('tn', note);
  const upiLink = `upi://pay?${params.toString()}`;
  return {
    upiLink,
    qrUrl: `https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=8&data=${encodeURIComponent(upiLink)}`
  };
};

// Shrink the screenshot so it fits comfortably in LocalStorage.
const compressImage = (file, maxDim = 1200, quality = 0.75) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image. Please upload a PNG or JPG screenshot.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

/**
 * FPO Agent UPI QR payment panel.
 * Shows the agent QR + UPI ID for the exact amount, then collects payment proof:
 * the success screenshot OR the 12-digit UTR number — at least one is required,
 * both are welcome.
 */
export const UpiPaymentPanel = ({
  fpo,
  amount,
  referenceNote,
  usedUtrs = [],
  submitLabel = 'Submit Payment for Verification',
  onSubmit,
  onCancel,
  cancelLabel = 'Cancel'
}) => {
  const upiId = fpo?.upiId || 'velaanbay.fpo@okhdfcbank';
  const payeeName = fpo?.shortTitle || fpo?.name || 'Velaan Bay FPO';
  const agentName = `${payeeName} (FPO Agent)`;

  // A custom QR image set in FPO Profile (uploaded image / own image URL) wins;
  // otherwise generate a QR from the UPI ID with the amount pre-filled.
  const { upiLink, qrUrl } = buildUpiQrUrl({ upiId, payeeName, amount, note: referenceNote });
  const customQr = fpo?.agentQrCode && !fpo.agentQrCode.includes('qrserver.com') ? fpo.agentQrCode : '';
  const displayQr = customQr || qrUrl;

  const [proofUrl, setProofUrl] = useState('');
  const [proofName, setProofName] = useState('');
  const [utr, setUtr] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [processing, setProcessing] = useState(false);

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image (PNG / JPG) screenshot of the payment.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('Screenshot is too large. Please upload an image under 8 MB.');
      return;
    }
    setError('');
    setProcessing(true);
    try {
      const dataUrl = await compressImage(file);
      setProofUrl(dataUrl);
      setProofName(file.name);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const cleanUtr = utr.replace(/\s/g, '');
  const hasValidUtr = UTR_PATTERN.test(cleanUtr);
  const hasProof = Boolean(proofUrl) || hasValidUtr;

  const handleSubmit = () => {
    if (!proofUrl && !cleanUtr) {
      setError('Please upload the payment screenshot or enter the 12-digit UTR — at least one is required.');
      return;
    }
    // A partly typed UTR is a mistake even when a screenshot is attached.
    if (cleanUtr && !hasValidUtr) {
      setError('The UTR / UPI Reference number must be exactly 12 digits. Clear it to submit with the screenshot only.');
      return;
    }
    if (cleanUtr && usedUtrs.includes(cleanUtr)) {
      setError('This UTR number has already been used for another order. Please check and enter the correct UTR.');
      return;
    }
    setError('');
    onSubmit({ paymentProofUrl: proofUrl || '', utrNumber: cleanUtr });
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 items-start">
      {/* Step A: Pay to Agent QR / UPI ID */}
      <div className="p-5 sm:p-6 bg-emerald-50/60 rounded-3xl border border-emerald-100 text-center space-y-3">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase text-emerald-900 tracking-wider">
          <QrCode size={14} /> Step A: Scan &amp; Pay with any UPI App
        </span>

        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm inline-block">
          <img src={displayQr} alt="FPO Agent UPI QR Code" className="w-48 h-48 sm:w-52 sm:h-52 mx-auto" />
        </div>

        <div className="text-xs space-y-2">
          <p className="font-bold text-slate-900">{agentName}</p>
          <div className="flex items-center justify-center gap-2">
            <span className="font-mono text-emerald-800 font-bold bg-white px-3 py-1 rounded-full border border-emerald-200">
              {upiId}
            </span>
            <button
              type="button"
              onClick={copyUpi}
              className="p-1.5 rounded-lg bg-white border border-emerald-200 text-emerald-800 hover:bg-emerald-100 transition"
              title="Copy UPI ID"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
          <p className="text-xs font-bold text-slate-900 pt-1">
            Amount to Pay:{' '}
            <span className="text-emerald-950 text-lg font-extrabold">
              ₹{Number(amount || 0).toLocaleString('en-IN')}
            </span>
          </p>
          <a
            href={upiLink}
            className="md:hidden inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 text-white font-bold rounded-xl"
          >
            <Smartphone size={14} /> Open UPI App
          </a>
          <p className="text-[10px] text-slate-500 leading-relaxed">
            GPay / PhonePe / Paytm / BHIM. Pay the exact amount, then take a screenshot of the success screen.
          </p>
        </div>
      </div>

      {/* Step B: Upload screenshot + UTR */}
      <div className="space-y-4">
        <div>
          <h3 className="font-bold text-slate-900 text-sm">Step B: Upload Payment Proof</h3>
          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
            The FPO agent checks your proof against the bank statement. Your Tax Invoice is generated as soon as the payment is verified.
          </p>
        </div>

        <div className={`p-2.5 rounded-xl border text-[11px] font-semibold flex items-center gap-2 ${
          hasProof ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-900'
        }`}>
          {hasProof ? <Check size={14} className="shrink-0" /> : <AlertTriangle size={14} className="shrink-0" />}
          <span>
            {hasProof
              ? `Proof ready: ${[proofUrl && 'Screenshot', hasValidUtr && 'UTR'].filter(Boolean).join(' + ')}. You can submit now.`
              : 'Give at least one: upload the screenshot OR enter the 12-digit UTR. Both together speed up verification.'}
          </span>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-start space-x-2 font-medium">
            <AlertTriangle size={15} className="shrink-0 text-rose-600 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {proofUrl ? (
          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center gap-3 text-xs">
            <img src={proofUrl} alt="Uploaded payment proof" className="w-14 h-14 rounded-lg object-cover border border-emerald-300" />
            <div className="flex-1 min-w-0">
              <span className="font-bold text-emerald-950 block">Payment Screenshot Attached ✓</span>
              <span className="text-[10px] text-emerald-700 truncate block">{proofName}</span>
            </div>
            <button
              type="button"
              onClick={() => { setProofUrl(''); setProofName(''); }}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-white hover:text-rose-600"
              title="Remove screenshot"
            >
              <X size={14} />
            </button>
          </div>
        ) : (
          <label className="flex flex-col items-center justify-center gap-1.5 p-5 border-2 border-dashed border-slate-300 rounded-2xl cursor-pointer hover:border-emerald-500 hover:bg-emerald-50/40 transition text-xs text-slate-600">
            <Upload size={20} className="text-emerald-700" />
            <span className="font-bold text-slate-800">
              {processing ? 'Processing screenshot…' : 'Upload Payment Screenshot'}
            </span>
            <span className="text-[10px] text-slate-400">PNG / JPG, up to 8 MB • Optional if you enter the UTR</span>
            <input type="file" accept="image/*" onChange={handleFile} className="hidden" disabled={processing} />
          </label>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            UTR / UPI Reference Number{' '}
            <span className="font-normal text-slate-400">(Optional if screenshot uploaded)</span>
          </label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={12}
            placeholder="12-digit UTR, e.g. 432198001244"
            value={utr}
            onChange={(e) => setUtr(e.target.value.replace(/\D/g, '').slice(0, 12))}
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
          <p className="text-[10px] text-slate-400 mt-1">
            Find it under “UPI Transaction ID / UTR / Ref No.” in your UPI app ({utr.length}/12).
          </p>
        </div>

        <div className="pt-1 flex flex-col sm:flex-row gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="sm:w-auto px-4 py-2.5 border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold rounded-xl transition"
            >
              {cancelLabel}
            </button>
          )}
          <button
            type="button"
            onClick={handleSubmit}
            disabled={processing || !hasProof}
            title={hasProof ? '' : 'Upload the screenshot or enter the 12-digit UTR first'}
            className="flex-1 py-3 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center space-x-2"
          >
            <FileCheck size={16} />
            <span>{submitLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

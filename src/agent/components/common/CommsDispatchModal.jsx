import React, { useState, useEffect, useMemo } from 'react';
import {
  MessageSquare,
  Smartphone,
  Send,
  Copy,
  Check,
  ExternalLink,
  User,
  Phone,
  CheckCircle2,
  History,
  ChevronRight
} from 'lucide-react';
import { Modal } from './Modal';
import { buildWhatsAppWebUrl, buildSmsUri } from '../../../shared/utils/communicationService';
import { useApp } from '../../context/AppContext';
import { CommDetailModal, ChannelBadge, StatusBadge, formatCommTime } from './CommDetailModal';

/**
 * Reusable Communication Dispatch Modal for sending workflow notifications
 * via WhatsApp Web (https://wa.me/...) or SMS (sms:+...) and logging to audit trail.
 */
export const CommsDispatchModal = ({
  isOpen,
  onClose,
  title = 'Send Notification (SMS / WhatsApp Web)',
  subtitle = '',
  recipientName = '',
  recipientPhone = '',
  recipientRole = 'Supplier', // 'Supplier' | 'Buyer'
  defaultMessage = '',
  flowTag = 'F12',
  entityId = '',
  onDispatched
}) => {
  const { logCommunication, showToast, commLog = [] } = useApp();

  const [phone, setPhone] = useState(recipientPhone || '');
  const [message, setMessage] = useState(defaultMessage || '');
  const [copied, setCopied] = useState(false);
  const [lastSent, setLastSent] = useState(null);
  const [viewing, setViewing] = useState(null);

  // Earlier sends for this record (or, if no record id, to this number)
  const sendHistory = useMemo(() => {
    const digits = (v) => String(v || '').replace(/\D/g, '').slice(-10);
    const target = digits(phone);
    return commLog
      .filter(r => (entityId ? r.entityId === entityId : target && digits(r.recipientPhone) === target))
      .slice(0, 20);
  }, [commLog, entityId, phone]);

  useEffect(() => {
    if (isOpen) {
      setPhone(recipientPhone || '+91 94431 82740');
      setMessage(defaultMessage || '');
      setCopied(false);
      setLastSent(null);
    }
  }, [isOpen, recipientPhone, defaultMessage]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(message);
    setCopied(true);
    showToast('Message copied to clipboard.');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendWhatsApp = () => {
    const url = buildWhatsAppWebUrl(phone, message);
    logCommunication?.({
      channel: 'WhatsApp Web',
      recipientRole,
      recipientName,
      recipientPhone: phone,
      message,
      flowTag,
      entityId,
      source: 'Manual (WhatsApp Web)'
    });
    onDispatched?.({ channel: 'WhatsApp Web', recipientRole, recipientName, phone, message });
    setLastSent({ channel: 'WhatsApp', time: new Date().toISOString() });
    window.open(url, '_blank', 'noopener,noreferrer');
    showToast(`WhatsApp Web opened & logged for ${recipientName || recipientRole}.`);
  };

  const handleSendSms = () => {
    const uri = buildSmsUri(phone, message);
    logCommunication?.({
      channel: 'SMS',
      recipientRole,
      recipientName,
      recipientPhone: phone,
      message,
      flowTag,
      entityId,
      source: 'Manual (SMS App)'
    });
    onDispatched?.({ channel: 'SMS', recipientRole, recipientName, phone, message });
    setLastSent({ channel: 'SMS', time: new Date().toISOString() });
    window.open(uri, '_self');
    showToast(`SMS dispatch triggered & logged for ${recipientName || recipientRole}.`);
  };

  const handleLogSimulatedGateway = () => {
    logCommunication?.({
      channel: 'SMS + WhatsApp Gateway',
      recipientRole,
      recipientName,
      recipientPhone: phone,
      message,
      flowTag,
      entityId,
      source: 'Auto-Dispatch Gateway'
    });
    onDispatched?.({ channel: 'SMS + WhatsApp Gateway', recipientRole, recipientName, phone, message });
    showToast(`Automated alert logged for ${recipientName || recipientRole} (${phone}).`);
    onClose();
  };

  return (
    <>
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={subtitle || `Dispatch official FPO communication to ${recipientRole}`}
      maxWidth="max-w-5xl"
    >
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 text-xs">
      <div className="space-y-4 lg:col-span-3 min-w-0">
        {!lastSent && entityId && sendHistory.length > 0 && (
          <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-2xl text-amber-800">
            <History size={16} className="shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">
                Already sent {sendHistory.length} time{sendHistory.length > 1 ? 's' : ''} for {entityId}
              </p>
              <p className="text-[11px] text-amber-700">
                Last via {sendHistory[0].channel} on {formatCommTime(sendHistory[0].timestamp)}. Send again only if needed.
              </p>
            </div>
          </div>
        )}
        {lastSent && (
          <div className="flex items-start gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800">
            <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Sent via {lastSent.channel} • {formatCommTime(lastSent.time)}</p>
              <p className="text-[11px] text-emerald-700">
                Recorded in the SMS &amp; WhatsApp Log. You can send on the other channel too, or close this window.
              </p>
            </div>
          </div>
        )}
        {/* Recipient Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center space-x-1">
              <User size={11} />
              <span>Recipient ({recipientRole})</span>
            </span>
            <p className="font-bold text-slate-900 mt-0.5 text-sm">{recipientName || 'FPO Partner'}</p>
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400 flex items-center space-x-1 mb-1">
              <Phone size={11} />
              <span>Mobile Number (SMS / WhatsApp)</span>
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              placeholder="+91 98XXXXXXXX"
            />
          </div>
        </div>

        {/* Message Preview & Editor */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
              Message Content (Editable before sending)
            </label>
            <button
              type="button"
              onClick={handleCopy}
              className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 flex items-center space-x-1"
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              <span>{copied ? 'Copied' : 'Copy Text'}</span>
            </button>
          </div>
          <textarea
            rows={8}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl font-mono text-[11.5px] leading-relaxed text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
          />
        </div>

        {/* Multi-channel Dispatch Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleSendWhatsApp}
            className="py-2.5 px-4 bg-[#128C7E] hover:bg-[#075E54] text-white font-bold rounded-xl shadow-xs transition flex items-center justify-center space-x-2"
          >
            <MessageSquare size={15} />
            <span>Send via WhatsApp Web</span>
            <ExternalLink size={12} />
          </button>

          <button
            type="button"
            onClick={handleSendSms}
            className="py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition flex items-center justify-center space-x-2"
          >
            <Smartphone size={15} />
            <span>Send via SMS App</span>
            <ExternalLink size={12} />
          </button>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-slate-600 hover:bg-slate-100 font-semibold rounded-xl transition"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleLogSimulatedGateway}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl shadow-xs transition flex items-center space-x-1.5"
          >
            <Send size={13} />
            <span>Record Auto-Dispatch in Log</span>
          </button>
        </div>
      </div>

      {/* Side panel: send history for this record */}
      <aside className="lg:col-span-2 lg:border-l lg:border-slate-100 lg:pl-5 min-w-0">
        <div className="flex items-center justify-between mb-2">
          <h4 className="font-bold text-slate-700 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
            <History size={13} /> Send History
          </h4>
          <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
            {sendHistory.length}
          </span>
        </div>
        <p className="text-[10px] text-slate-400 mb-3">
          {entityId ? `Messages already sent for ${entityId}` : 'Messages already sent to this number'}
        </p>
        {sendHistory.length === 0 ? (
          <div className="p-4 text-center text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            Nothing sent yet.
          </div>
        ) : (
          <ul className="space-y-2 max-h-[55vh] overflow-y-auto pr-1">
            {sendHistory.map(r => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => setViewing(r)}
                  className="w-full text-left p-2.5 bg-white border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/40 rounded-xl transition group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <ChannelBadge channel={r.channel} />
                      <StatusBadge status={r.status} />
                    </div>
                    <ChevronRight size={13} className="text-slate-300 group-hover:text-emerald-600 shrink-0" />
                  </div>
                  <p className="mt-1.5 font-semibold text-slate-800 truncate">
                    {r.recipientName || r.recipientRole} <span className="font-mono font-normal text-slate-500">{r.recipientPhone}</span>
                  </p>
                  <p className="text-[10px] text-slate-500">{formatCommTime(r.timestamp)} • {r.flowTag}</p>
                  <p className="mt-1 text-[11px] text-slate-600 line-clamp-2">{(r.message || '').replace(/\n/g, ' ')}</p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
      </div>
    </Modal>
    <CommDetailModal record={viewing} onClose={() => setViewing(null)} />
    </>
  );
};

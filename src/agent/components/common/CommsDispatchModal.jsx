import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Smartphone,
  Send,
  Copy,
  Check,
  ExternalLink,
  User,
  Phone
} from 'lucide-react';
import { Modal } from './Modal';
import { buildWhatsAppWebUrl, buildSmsUri } from '../../../shared/utils/communicationService';
import { useApp } from '../../context/AppContext';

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
  const { logCommunication, showToast } = useApp();

  const [phone, setPhone] = useState(recipientPhone || '');
  const [message, setMessage] = useState(defaultMessage || '');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPhone(recipientPhone || '+91 94431 82740');
      setMessage(defaultMessage || '');
      setCopied(false);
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
      entityId
    });
    onDispatched?.({ channel: 'WhatsApp Web', recipientRole, recipientName, phone, message });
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
      entityId
    });
    onDispatched?.({ channel: 'SMS', recipientRole, recipientName, phone, message });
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
      entityId
    });
    onDispatched?.({ channel: 'SMS + WhatsApp Gateway', recipientRole, recipientName, phone, message });
    showToast(`Automated alert logged for ${recipientName || recipientRole} (${phone}).`);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={subtitle || `Dispatch official FPO communication to ${recipientRole}`}
      maxWidth="max-w-xl"
    >
      <div className="space-y-4 text-xs">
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
    </Modal>
  );
};

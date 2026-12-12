import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MessageSquare,
  Smartphone,
  Copy,
  Check,
  ExternalLink,
  User,
  Phone,
  Clock,
  Tag,
  Hash,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Send
} from 'lucide-react';
import { Modal } from './Modal';
import { buildWhatsAppWebUrl, buildSmsUri } from '../../../shared/utils/communicationService';
import { useApp } from '../../context/AppContext';

export const isWhatsAppChannel = (channel = '') => /whatsapp/i.test(channel);

export const formatCommTime = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const COMM_STATUS_STYLES = {
  Sent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Delivered: 'bg-blue-50 text-blue-700 border-blue-200',
  Failed: 'bg-rose-50 text-rose-700 border-rose-200'
};

export const ChannelBadge = ({ channel }) => {
  const wa = isWhatsAppChannel(channel);
  const both = wa && /sms/i.test(channel);
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${
        both
          ? 'bg-violet-50 text-violet-700 border-violet-200'
          : wa
          ? 'bg-green-50 text-green-700 border-green-200'
          : 'bg-sky-50 text-sky-700 border-sky-200'
      }`}
    >
      {wa ? <MessageSquare size={10} /> : <Smartphone size={10} />}
      {both ? 'SMS + WhatsApp' : wa ? 'WhatsApp' : 'SMS'}
    </span>
  );
};

export const StatusBadge = ({ status = 'Sent' }) => (
  <span
    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${
      COMM_STATUS_STYLES[status] || COMM_STATUS_STYLES.Sent
    }`}
  >
    {status === 'Failed' ? <XCircle size={10} /> : <CheckCircle2 size={10} />}
    {status}
  </span>
);

/**
 * Lookup of SMS / WhatsApp already sent for a record.
 * usage: const findSent = useCommLookup();
 *        findSent(order.id, { role: 'Buyer', flowTag: 'Buyer Courier SMS' }) -> { latest, count } | null
 * `flowTag` may be a string or an array of tags.
 */
export const useCommLookup = () => {
  const { commLog = [] } = useApp();
  return React.useMemo(() => {
    const byEntity = {};
    // commLog is newest-first, so list[0] is always the latest send
    commLog.forEach(r => {
      if (!r.entityId) return;
      (byEntity[r.entityId] = byEntity[r.entityId] || []).push(r);
    });
    return (entityId, { role, flowTag } = {}) => {
      if (!entityId) return null;
      const tags = flowTag ? (Array.isArray(flowTag) ? flowTag : [flowTag]) : null;
      const list = (byEntity[entityId] || []).filter(
        r =>
          (!role || String(r.recipientRole || '').toLowerCase() === role.toLowerCase()) &&
          (!tags || tags.includes(r.flowTag))
      );
      return list.length ? { latest: list[0], count: list.length } : null;
    };
  }, [commLog]);
};

/**
 * Per-page viewer for sent messages.
 * usage: const commViewer = useCommViewer();
 *        commViewer.open(record, () => openSendWindowAgain());
 *        ...render {commViewer.modal} once in the page.
 */
export const useCommViewer = () => {
  const [state, setState] = useState(null);
  return {
    open: (record, sendNew) => setState({ record, sendNew }),
    modal: (
      <CommDetailModal
        record={state?.record || null}
        onClose={() => setState(null)}
        onSendNew={state?.sendNew}
      />
    )
  };
};

/**
 * Action button that shows whether a message was already sent.
 * Not sent → renders `children` (the page's own button) or a plain message icon button.
 * Sent     → coloured pill with the channel (WhatsApp green / SMS blue / Failed red);
 *            clicking opens the sent-message details instead of sending again.
 */
export const CommSendButton = ({
  sent,
  onSend,
  onView,
  sendTitle = 'Send SMS / WhatsApp',
  label = '',
  className = '',
  children
}) => {
  if (!sent) {
    if (children) return children;
    return (
      <button
        type="button"
        onClick={onSend}
        title={sendTitle}
        className={`p-2 rounded-lg border bg-white border-slate-200 text-slate-600 hover:bg-teal-50 hover:text-[#0f766e] transition inline-flex items-center justify-center ${className}`}
      >
        <MessageSquare size={14} />
      </button>
    );
  }

  const { latest, count } = sent;
  const wa = isWhatsAppChannel(latest.channel);
  const failed = latest.status === 'Failed';
  const tone = failed
    ? 'bg-rose-50 border-rose-300 text-rose-700 hover:bg-rose-100'
    : wa
    ? 'bg-green-50 border-green-300 text-green-700 hover:bg-green-100'
    : 'bg-sky-50 border-sky-300 text-sky-700 hover:bg-sky-100';
  const Icon = failed ? XCircle : wa ? MessageSquare : Smartphone;
  const channelLabel = /sms/i.test(latest.channel) && wa ? 'SMS+WA' : wa ? 'WhatsApp' : 'SMS';

  return (
    <button
      type="button"
      onClick={() => onView(latest)}
      title={`${label ? `${label}: ` : ''}${failed ? 'Failed' : 'Sent'} via ${latest.channel} on ${formatCommTime(
        latest.timestamp
      )}${count > 1 ? ` (${count} times)` : ''} — click to view details`}
      className={`relative min-h-[34px] px-2 rounded-lg border transition inline-flex items-center justify-center gap-1 text-[11px] font-bold whitespace-nowrap ${tone} ${className}`}
    >
      <Icon size={13} />
      <span>
        {label && <span className="font-semibold">{label} · </span>}
        {channelLabel}
      </span>
      {!failed && <Check size={12} strokeWidth={3} />}
      {count > 1 && (
        <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-slate-800 text-white text-[9px] leading-4 text-center">
          {count}
        </span>
      )}
    </button>
  );
};

const DetailRow =({ icon: Icon, label, children }) => (
  <div className="min-w-0">
    <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
      <Icon size={11} />
      {label}
    </span>
    <div className="font-semibold text-slate-800 mt-0.5 break-words">{children}</div>
  </div>
);

/**
 * Full detail view of a single SMS / WhatsApp record from the communication register.
 */
export const CommDetailModal = ({ record, onClose, onSendNew }) => {
  const { updateCommLogStatus, logCommunication, showToast } = useApp();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  if (!record) return null;

  const handleCopy = () => {
    navigator.clipboard?.writeText(record.message || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const resend = (channel) => {
    logCommunication({
      channel,
      recipientRole: record.recipientRole,
      recipientName: record.recipientName,
      recipientPhone: record.recipientPhone,
      message: record.message,
      flowTag: record.flowTag,
      entityId: record.entityId,
      route: record.route,
      source: `Resend of ${record.id}`
    });
    if (isWhatsAppChannel(channel)) {
      window.open(buildWhatsAppWebUrl(record.recipientPhone, record.message), '_blank', 'noopener,noreferrer');
    } else {
      window.open(buildSmsUri(record.recipientPhone, record.message), '_self');
    }
    showToast(`Message re-sent via ${channel} to ${record.recipientName || record.recipientPhone}.`);
    onClose();
  };

  const setStatus = (status) => {
    updateCommLogStatus(record.id, status);
    showToast(`Marked as ${status}.`, status === 'Failed' ? 'warning' : 'success');
    onClose();
  };

  const history = record.statusHistory || [];

  return (
    <Modal
      isOpen={!!record}
      onClose={onClose}
      title="Message Send Details"
      subtitle={`${record.id} • ${formatCommTime(record.timestamp)}`}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <ChannelBadge channel={record.channel} />
          <StatusBadge status={record.status} />
          <span className="text-[10px] text-slate-500">Channel used: {record.channel}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
          <DetailRow icon={User} label={`Recipient (${record.recipientRole})`}>
            {record.recipientName || '—'}
          </DetailRow>
          <DetailRow icon={Phone} label="Mobile">
            <span className="font-mono">{record.recipientPhone || '—'}</span>
          </DetailRow>
          <DetailRow icon={Clock} label="Sent On">
            {formatCommTime(record.timestamp)}
          </DetailRow>
          <DetailRow icon={Tag} label="Purpose / Flow">
            {record.flowTag || '—'}
          </DetailRow>
          <DetailRow icon={Hash} label="Related Record">
            {record.entityId ? (
              record.route ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate(record.route);
                  }}
                  className="text-emerald-700 hover:underline inline-flex items-center gap-1"
                >
                  {record.entityId} <ExternalLink size={10} />
                </button>
              ) : (
                record.entityId
              )
            ) : (
              '—'
            )}
          </DetailRow>
          <DetailRow icon={Send} label="Sent By">
            {record.sentBy || '—'}
            {record.source && record.source !== 'System' && (
              <span className="block text-[10px] font-normal text-slate-500">{record.source}</span>
            )}
          </DetailRow>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">Message Sent</label>
            <button
              type="button"
              onClick={handleCopy}
              className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 flex items-center gap-1"
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              {copied ? 'Copied' : 'Copy Text'}
            </button>
          </div>
          <pre className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl font-mono text-[11.5px] leading-relaxed text-slate-800 whitespace-pre-wrap break-words max-h-64 overflow-y-auto">
            {record.message || '(empty message)'}
          </pre>
        </div>

        {history.length > 0 && (
          <div>
            <label className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">Status History</label>
            <ul className="mt-1.5 space-y-1">
              {history.map((h, i) => (
                <li key={i} className="flex items-center gap-2 text-[11px] text-slate-600">
                  <StatusBadge status={h.status} />
                  <span>{formatCommTime(h.time)}</span>
                  {h.by && <span className="text-slate-400">by {h.by}</span>}
                  {h.note && <span className="text-slate-500">— {h.note}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap gap-2">
            {record.status !== 'Delivered' && (
              <button
                type="button"
                onClick={() => setStatus('Delivered')}
                className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold rounded-lg transition"
              >
                Mark Delivered
              </button>
            )}
            {record.status !== 'Failed' && (
              <button
                type="button"
                onClick={() => setStatus('Failed')}
                className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold rounded-lg transition"
              >
                Mark Failed
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {onSendNew && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSendNew();
                }}
                className="px-3 py-1.5 bg-white border border-emerald-300 hover:bg-emerald-50 text-emerald-800 font-bold rounded-lg transition flex items-center gap-1.5"
              >
                <Send size={12} /> Send New Message
              </button>
            )}
            <button
              type="button"
              onClick={() => resend('WhatsApp Web')}
              className="px-3 py-1.5 bg-[#128C7E] hover:bg-[#075E54] text-white font-bold rounded-lg transition flex items-center gap-1.5"
            >
              <RotateCcw size={12} /> Resend WhatsApp
            </button>
            <button
              type="button"
              onClick={() => resend('SMS')}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition flex items-center gap-1.5"
            >
              <RotateCcw size={12} /> Resend SMS
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

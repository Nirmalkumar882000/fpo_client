import React, { useMemo, useState } from 'react';
import {
  MessageSquare,
  Smartphone,
  Send,
  XCircle,
  Search,
  Download,
  Eye,
  Trash2,
  Inbox
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  CommDetailModal,
  ChannelBadge,
  StatusBadge,
  formatCommTime,
  isWhatsAppChannel
} from '../../components/common/CommDetailModal';
import { ConfirmModal } from '../../components/common/ConfirmModal';

const PAGE_SIZE = 25;

const toCsv = (rows) => {
  if (!rows.length) return '';
  const keys = Object.keys(rows[0]);
  const esc = (v) => {
    const s = String(v ?? '').replace(/"/g, '""');
    return /[",\n]/.test(s) ? `"${s}"` : s;
  };
  return [keys.join(','), ...rows.map(r => keys.map(k => esc(r[k])).join(','))].join('\n');
};

const KpiCard = ({ icon: Icon, label, value, tone }) => (
  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
    <div className={`p-2.5 rounded-xl ${tone}`}>
      <Icon size={18} />
    </div>
    <div>
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="text-xl font-bold text-slate-900">{value}</p>
    </div>
  </div>
);

/**
 * SMS & WhatsApp send register — every message dispatched from the agent portal.
 * Used standalone (/agent/communications) and as a tab inside Business Reports.
 */
export const CommunicationLogPanel = () => {
  const { commLog = [], deleteCommLogRecord, showToast } = useApp();

  const [search, setSearch] = useState('');
  const [channel, setChannel] = useState('All');
  const [role, setRole] = useState('All');
  const [status, setStatus] = useState('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const stats = useMemo(() => {
    const wa = commLog.filter(r => isWhatsAppChannel(r.channel)).length;
    return {
      total: commLog.length,
      whatsapp: wa,
      sms: commLog.length - wa,
      failed: commLog.filter(r => r.status === 'Failed').length
    };
  }, [commLog]);

  const roles = useMemo(
    () => ['All', ...Array.from(new Set(commLog.map(r => r.recipientRole).filter(Boolean)))],
    [commLog]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const from = fromDate ? new Date(`${fromDate}T00:00:00`) : null;
    const to = toDate ? new Date(`${toDate}T23:59:59`) : null;
    return commLog.filter(r => {
      const wa = isWhatsAppChannel(r.channel);
      if (channel === 'WhatsApp' && !wa) return false;
      if (channel === 'SMS' && wa) return false;
      if (role !== 'All' && r.recipientRole !== role) return false;
      if (status !== 'All' && (r.status || 'Sent') !== status) return false;
      const t = new Date(r.timestamp);
      if (from && t < from) return false;
      if (to && t > to) return false;
      if (q) {
        const hay = [r.recipientName, r.recipientPhone, r.message, r.flowTag, r.entityId, r.id]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [commLog, search, channel, role, status, fromDate, toDate]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const resetPage = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  const handleExport = () => {
    if (!filtered.length) {
      showToast('No records to export.', 'warning');
      return;
    }
    const rows = filtered.map((r, i) => ({
      'S.No': i + 1,
      'Message ID': r.id,
      'Date & Time': formatCommTime(r.timestamp),
      Channel: r.channel,
      'Recipient Role': r.recipientRole,
      'Recipient Name': r.recipientName,
      Mobile: r.recipientPhone,
      Purpose: r.flowTag,
      'Related Record': r.entityId,
      Status: r.status || 'Sent',
      'Sent By': r.sentBy,
      Message: r.message
    }));
    const blob = new Blob(['﻿' + toCsv(rows)], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `sms_whatsapp_log_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const selectCls =
    'px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-600';

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard icon={Send} label="Total Sent" value={stats.total} tone="bg-emerald-50 text-emerald-700" />
        <KpiCard icon={MessageSquare} label="WhatsApp" value={stats.whatsapp} tone="bg-green-50 text-green-700" />
        <KpiCard icon={Smartphone} label="SMS" value={stats.sms} tone="bg-sky-50 text-sky-700" />
        <KpiCard icon={XCircle} label="Failed" value={stats.failed} tone="bg-rose-50 text-rose-700" />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
        {/* Filters */}
        <div className="p-4 border-b border-slate-100 flex flex-col xl:flex-row xl:items-center gap-3">
          <div className="relative flex-1 min-w-0">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={resetPage(setSearch)}
              placeholder="Search name, mobile, message, order / record ID..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select value={channel} onChange={resetPage(setChannel)} className={selectCls}>
              <option value="All">All Channels</option>
              <option value="SMS">SMS</option>
              <option value="WhatsApp">WhatsApp</option>
            </select>
            <select value={role} onChange={resetPage(setRole)} className={selectCls}>
              {roles.map(r => (
                <option key={r} value={r}>{r === 'All' ? 'All Recipients' : r}</option>
              ))}
            </select>
            <select value={status} onChange={resetPage(setStatus)} className={selectCls}>
              <option value="All">All Status</option>
              <option value="Sent">Sent</option>
              <option value="Delivered">Delivered</option>
              <option value="Failed">Failed</option>
            </select>
            <input type="date" value={fromDate} onChange={resetPage(setFromDate)} className={selectCls} title="From date" />
            <input type="date" value={toDate} onChange={resetPage(setToDate)} className={selectCls} title="To date" />
            <button
              type="button"
              onClick={handleExport}
              className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-xs rounded-xl transition flex items-center gap-1"
            >
              <Download size={13} /> Export CSV
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 font-bold">S.No</th>
                <th className="px-4 py-3 font-bold">Date & Time</th>
                <th className="px-4 py-3 font-bold">Channel</th>
                <th className="px-4 py-3 font-bold">Recipient</th>
                <th className="px-4 py-3 font-bold">Purpose</th>
                <th className="px-4 py-3 font-bold">Message</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.map((r, i) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 text-slate-500 font-semibold">{(currentPage - 1) * PAGE_SIZE + i + 1}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-700">{formatCommTime(r.timestamp)}</td>
                  <td className="px-4 py-3"><ChannelBadge channel={r.channel} /></td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-800">{r.recipientName || '—'}</p>
                    <p className="text-[10px] text-slate-500">
                      {r.recipientRole} • <span className="font-mono">{r.recipientPhone || '—'}</span>
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-700">{r.flowTag}</p>
                    {r.entityId && <p className="text-[10px] font-mono text-slate-500">{r.entityId}</p>}
                  </td>
                  <td className="px-4 py-3 max-w-[260px]">
                    <p className="truncate text-slate-600" title={r.message}>
                      {(r.message || '').replace(/\n/g, ' ')}
                    </p>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setViewing(r)}
                        className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold rounded-lg transition flex items-center gap-1"
                      >
                        <Eye size={12} /> View
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(r)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        title="Delete record"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!pageRows.length && (
            <div className="py-14 flex flex-col items-center text-center text-slate-400">
              <Inbox size={28} />
              <p className="mt-2 text-xs font-semibold">
                {commLog.length ? 'No messages match these filters.' : 'No SMS or WhatsApp messages have been sent yet.'}
              </p>
            </div>
          )}
        </div>

        {/* Pagination */}
        {filtered.length > 0 && (
          <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of{' '}
              {filtered.length}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage(currentPage - 1)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 font-semibold disabled:opacity-40 hover:bg-slate-50"
              >
                Prev
              </button>
              <span className="px-2 font-semibold text-slate-700">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage(currentPage + 1)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 font-semibold disabled:opacity-40 hover:bg-slate-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <CommDetailModal record={viewing} onClose={() => setViewing(null)} />

      <ConfirmModal
        isOpen={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          deleteCommLogRecord(deleting.id);
          showToast('Message record deleted.');
          setDeleting(null);
        }}
        title="Delete message record?"
        message={deleting ? `Remove ${deleting.channel} to ${deleting.recipientName || deleting.recipientPhone} from the log? This cannot be undone.` : ''}
        confirmLabel="Delete"
        tone="danger"
      />
    </div>
  );
};

export const CommunicationLog = () => (
  <div className="space-y-6">
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">SMS & WhatsApp Log</h1>
        <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
          Send Register
        </span>
      </div>
      <p className="text-xs text-slate-500 mt-1">Every SMS and WhatsApp message sent to suppliers and buyers, with full message details.</p>
    </div>
    <CommunicationLogPanel />
  </div>
);

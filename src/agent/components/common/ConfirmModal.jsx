import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { Modal } from './Modal';

const TONES = {
  success: {
    icon: CheckCircle2,
    iconWrap: 'bg-emerald-50 text-emerald-700',
    button: 'bg-emerald-700 hover:bg-emerald-800'
  },
  danger: {
    icon: XCircle,
    iconWrap: 'bg-rose-50 text-rose-700',
    button: 'bg-rose-600 hover:bg-rose-700'
  },
  warning: {
    icon: AlertTriangle,
    iconWrap: 'bg-amber-50 text-amber-700',
    button: 'bg-amber-500 hover:bg-amber-600'
  }
};

/**
 * In-app replacement for window.confirm / window.prompt.
 *
 * props:
 *  - tone: 'success' | 'danger' | 'warning'
 *  - message: main question (node)
 *  - details: optional [{ label, value }] rows shown in a summary box
 *  - note: optional hint under the summary
 *  - input: optional { label, placeholder, defaultValue, required } — renders a textarea;
 *           its value is passed to onConfirm(value)
 */
export const ConfirmModal = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Please confirm',
  subtitle,
  message,
  details = [],
  note,
  input,
  tone = 'success',
  icon,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel'
}) => {
  const [value, setValue] = useState('');
  const t = TONES[tone] || TONES.success;
  const Icon = icon || t.icon;

  useEffect(() => {
    if (isOpen) setValue(input?.defaultValue || '');
  }, [isOpen, input?.defaultValue]);

  const blocked = Boolean(input?.required) && !value.trim();

  const handleConfirm = () => {
    if (blocked) return;
    onConfirm(input ? value.trim() : undefined);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} subtitle={subtitle} maxWidth="max-w-md">
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <span className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${t.iconWrap}`}>
            <Icon size={18} />
          </span>
          <div className="text-sm text-slate-700 pt-1.5">{message}</div>
        </div>

        {details.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 divide-y divide-slate-200">
            {details.map(d => (
              <div key={d.label} className="flex items-center justify-between gap-3 px-3 py-2 text-xs">
                <span className="text-slate-500">{d.label}</span>
                <span className="font-semibold text-slate-900 text-right break-all">{d.value}</span>
              </div>
            ))}
          </div>
        )}

        {note && (
          <p className="p-2.5 rounded-lg bg-sky-50 border border-sky-200 text-[11px] text-sky-900">{note}</p>
        )}

        {input && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {input.label}{input.required && <span className="text-rose-600"> *</span>}
            </label>
            <textarea
              rows={3}
              autoFocus
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={input.placeholder}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={blocked}
            className={`px-4 py-2 text-xs font-bold text-white rounded-lg inline-flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed ${t.button}`}
          >
            <Icon size={13} /> {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
};

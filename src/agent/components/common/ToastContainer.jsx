import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ToastContainer = () => {
  const { toasts, removeToast } = useApp();

  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-3 left-3 sm:left-auto sm:bottom-5 sm:right-5 z-50 flex flex-col items-end space-y-2 pointer-events-none">
      {toasts.map(toast => {
        let bgColor = 'bg-slate-900 text-white border-slate-700';
        let Icon = CheckCircle2;
        let iconColor = 'text-emerald-400';

        if (toast.type === 'error') {
          bgColor = 'bg-rose-950 text-rose-50 border-rose-800';
          Icon = AlertCircle;
          iconColor = 'text-rose-400';
        } else if (toast.type === 'warning') {
          bgColor = 'bg-amber-950 text-amber-50 border-amber-800';
          Icon = AlertCircle;
          iconColor = 'text-amber-400';
        } else if (toast.type === 'info') {
          bgColor = 'bg-sky-950 text-sky-50 border-sky-800';
          Icon = Info;
          iconColor = 'text-sky-400';
        }

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center justify-between space-x-3 px-4 py-3 rounded-xl border shadow-xl text-xs sm:text-sm font-medium animate-in slide-in-from-bottom-5 duration-200 w-full sm:w-auto sm:min-w-[280px] max-w-md ${bgColor}`}
          >
            <div className="flex items-center space-x-2.5">
              <Icon size={18} className={`shrink-0 ${iconColor}`} />
              <span className="leading-snug">{toast.message}</span>
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition"
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
};

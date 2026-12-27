import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed z-50 left-4 right-4 bottom-20 lg:bottom-6 lg:left-auto lg:right-6 lg:w-96 flex flex-col gap-2 pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto animate-slide-up flex items-center gap-3 px-4 py-3 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--foreground)] shadow-lg"
        >
          {toast.tone === 'success' && (
            <CheckCircle2 className="w-5 h-5 shrink-0 text-[var(--success)]" />
          )}
          {toast.tone === 'error' && (
            <AlertCircle className="w-5 h-5 shrink-0 text-[var(--danger)]" />
          )}
          {toast.tone === 'info' && (
            <Info className="w-5 h-5 shrink-0 text-[var(--accent)]" />
          )}
          <span className="text-sm font-medium flex-1 leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Cerrar notificación"
            className="p-1.5 rounded-md text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

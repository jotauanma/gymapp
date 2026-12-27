import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  errorTitle?: string;
  errorDetails?: string[];
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirmar',
  danger = false,
  errorTitle,
  errorDetails,
}) => {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      maxWidthClass="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-lg border border-[var(--border)] text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--surface-elevated)] transition-colors"
          >
            {errorTitle ? 'Entendido' : 'Cancelar'}
          </button>
          {!errorTitle && (
            <button
              type="button"
              onClick={onConfirm}
              className={`min-h-[44px] px-4 rounded-lg text-sm font-semibold transition-colors ${
                danger
                  ? 'bg-[var(--danger)] text-white hover:opacity-90'
                  : 'bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]'
              }`}
            >
              {confirmLabel}
            </button>
          )}
        </>
      }
    >
      {errorTitle ? (
        <div className="space-y-3">
          <div className="flex items-start gap-3 p-3.5 rounded-lg bg-[var(--danger-soft)] border border-[var(--danger)]/30">
            <AlertTriangle className="w-5 h-5 text-[var(--danger)] shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-[var(--foreground)]">{errorTitle}</p>
              {errorDetails && errorDetails.length > 0 && (
                <ul className="mt-2 space-y-1 text-[var(--muted)] list-disc list-inside">
                  {errorDetails.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : (
        <p className="text-sm text-[var(--muted)] leading-relaxed">{message}</p>
      )}
    </Modal>
  );
};

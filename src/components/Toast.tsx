import React, { useEffect } from 'react';
import { CheckCircle2, XCircle, AlertCircle } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title?: string;
  message: string;
}

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<{
  toasts: ToastMessage[];
  onDismiss?: (id: string) => void;
  onClose?: (id: string) => void;
}> = ({ toasts, onDismiss, onClose }) => {
  const handleDismiss = (id: string) => {
    if (onDismiss) onDismiss(id);
    if (onClose) onClose(id);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full">
      {toasts.map(toast => (
        <ToastItem key={toast.id} toast={toast} onDismiss={handleDismiss} />
      ))}
    </div>
  );
};

export const Toast = ToastContainer;

const ToastItem: React.FC<{ toast: ToastMessage; onDismiss: (id: string) => void }> = ({
  toast,
  onDismiss
}) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(toast.id);
    }, 4500);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const bgStyles = {
    success: 'bg-emerald-800 text-white border-emerald-700 shadow-emerald-900/20',
    error: 'bg-rose-800 text-white border-rose-700 shadow-rose-900/20',
    info: 'bg-blue-800 text-white border-blue-700 shadow-blue-900/20'
  };

  const icons = {
    success: <CheckCircle2 className="h-5 w-5 text-emerald-300 flex-shrink-0" />,
    error: <XCircle className="h-5 w-5 text-rose-300 flex-shrink-0" />,
    info: <AlertCircle className="h-5 w-5 text-blue-300 flex-shrink-0" />
  };

  return (
    <div
      className={`flex items-start gap-3 rounded-xl border p-3.5 text-xs font-medium shadow-lg transition-all animate-in slide-in-from-right-5 ${bgStyles[toast.type]}`}
    >
      {icons[toast.type]}
      <div className="flex-1">
        {toast.title && <p className="font-bold text-sm mb-0.5">{toast.title}</p>}
        <p className="leading-relaxed">{toast.message}</p>
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        className="text-slate-300 hover:text-white text-sm font-bold px-1"
      >
        ×
      </button>
    </div>
  );
};

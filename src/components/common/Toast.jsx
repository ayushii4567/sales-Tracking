import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';
import { useData } from '../../context/DataContext';

export default function ToastContainer() {
  const { toasts, removeToast } = useData();

  const icons = {
    success: <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />,
    warning: <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />,
    danger: <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />,
    error: <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />,
    info: <Info className="w-4 h-4 text-blue-600 shrink-0" />
  };

  const borderAccent = {
    success: 'border-l-emerald-600',
    warning: 'border-l-amber-500',
    danger: 'border-l-rose-600',
    error: 'border-l-rose-600',
    info: 'border-l-blue-600'
  };

  return (
    <div className="fixed bottom-18 lg:bottom-5 left-4 right-4 sm:left-auto sm:right-6 z-50 flex flex-col gap-2 sm:max-w-sm sm:w-full pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.15 }}
            className={`pointer-events-auto flex items-center justify-between px-3.5 py-2.5 rounded-md bg-white border border-slate-200 border-l-3 ${
              borderAccent[toast.type] || borderAccent.info
            } shadow-md`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {icons[toast.type] || icons.info}
              <p className="text-xs font-medium text-slate-800 leading-snug">{toast.message}</p>
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              aria-label="Dismiss notification"
              className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100 transition-colors ml-2 shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

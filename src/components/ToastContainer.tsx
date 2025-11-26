
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Info, CheckCircle, AlertTriangle } from 'lucide-react';

export interface ToastMsg {
  id: number;
  type: 'info' | 'success' | 'warning';
  text: string;
}

interface Props {
  toasts: ToastMsg[];
}

const ToastContainer: React.FC<Props> = ({ toasts }) => {
  return (
    <div className="absolute top-20 left-1/2 transform -translate-x-1/2 z-50 flex flex-col gap-2 w-full max-w-md pointer-events-none px-4">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className={`
              pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-lg shadow-2xl border backdrop-blur-md
              ${toast.type === 'success' ? 'bg-green-900/80 border-green-500 text-white' : ''}
              ${toast.type === 'warning' ? 'bg-yellow-900/80 border-yellow-500 text-white' : ''}
              ${toast.type === 'info' ? 'bg-slate-800/90 border-slate-500 text-white' : ''}
            `}
          >
            {toast.type === 'success' && <CheckCircle className="w-5 h-5 text-green-400" />}
            {toast.type === 'warning' && <AlertTriangle className="w-5 h-5 text-yellow-400" />}
            {toast.type === 'info' && <Info className="w-5 h-5 text-blue-400" />}
            
            <span className="font-medium text-sm">{toast.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default ToastContainer;

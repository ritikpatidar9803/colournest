import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function Toast() {
  const { toast, dismissToast } = useCart();

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.96 }}
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-2xl bg-brand-navy px-4 py-3 text-sm font-medium text-white shadow-xl"
        >
          {toast.type === 'error' ? (
            <AlertCircle className="h-5 w-5 text-brand-pink shrink-0" />
          ) : (
            <CheckCircle2 className="h-5 w-5 text-brand-yellow shrink-0" />
          )}
          <span>{toast.message}</span>
          <button onClick={dismissToast} className="ml-1 text-white/70 hover:text-white" aria-label="Dismiss">
            <X className="h-4 w-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

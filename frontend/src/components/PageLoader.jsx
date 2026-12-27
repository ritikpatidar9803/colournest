import { motion } from 'framer-motion';

export default function PageLoader() {
  return (
    <div className="flex min-h-[65vh] flex-col items-center justify-center px-4 py-16">
      <motion.div
        animate={{ scale: [1, 1.08, 1], rotate: [0, -4, 4, 0] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
        className="h-14 w-14 rounded-2xl bg-brand-purpleLight/70 p-2 shadow-soft"
      >
        <img src="/logo.png" alt="Loading ColourNest" className="h-full w-full object-contain" />
      </motion.div>

      <div className="mt-4 flex items-center gap-1.5">
        {[0, 1, 2].map((dot) => (
          <motion.span
            key={dot}
            animate={{ y: [0, -6, 0], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 0.7, repeat: Infinity, delay: dot * 0.15 }}
            className={`h-2.5 w-2.5 rounded-full ${
              dot === 0 ? 'bg-brand-purple' : dot === 1 ? 'bg-brand-pink' : 'bg-brand-yellow'
            }`}
          />
        ))}
      </div>
      <p className="mt-2.5 text-xs font-bold uppercase tracking-widest text-gray-400">Loading ColourNest...</p>
    </div>
  );
}

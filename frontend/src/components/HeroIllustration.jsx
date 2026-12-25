import { motion } from 'framer-motion';

export default function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-[340px] sm:max-w-lg select-none">
      {/* Soft pastel blobs */}
      <div className="absolute -top-4 -left-4 h-36 w-36 sm:h-56 sm:w-56 rounded-full bg-brand-pink/35 blur-2xl" />
      <div className="absolute -bottom-6 -right-3 h-40 w-40 sm:h-60 sm:w-60 rounded-full bg-brand-yellow/60 blur-2xl" />
      <div className="absolute top-10 right-6 h-28 w-28 sm:h-40 sm:w-40 rounded-full bg-brand-purple/20 blur-xl" />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative rounded-[1.75rem] sm:rounded-[2.2rem] bg-white/90 p-3 sm:p-5 shadow-soft border border-purple-100 backdrop-blur-sm"
      >
        <svg viewBox="0 0 540 420" className="w-full h-auto" xmlns="http://www.w3.org/2000/svg">
          {/* Background soft card */}
          <rect x="10" y="10" width="520" height="400" rx="28" fill="#FFFCF7" />

          {/* Printable Worksheet Stack (back) */}
          <g transform="rotate(-7 200 210)">
            <rect x="75" y="65" width="220" height="280" rx="18" fill="#EDE9FE" stroke="#8B5CF6" strokeWidth="3" />
            <text x="185" y="110" fontSize="18" fontWeight="800" fill="#8B5CF6" textAnchor="middle">
              A B C Tracing
            </text>
            <line x1="105" y1="150" x2="265" y2="150" stroke="#8B5CF6" strokeWidth="2.5" strokeDasharray="8 6" />
            <line x1="105" y1="195" x2="265" y2="195" stroke="#8B5CF6" strokeWidth="2.5" strokeDasharray="8 6" />
            <circle cx="145" cy="260" r="28" fill="#FDE68A" stroke="#25233A" strokeWidth="3" />
            <polygon points="225,232 252,285 198,285" fill="#F9A8D4" stroke="#25233A" strokeWidth="3" />
          </g>

          {/* Main Colouring Book (front) */}
          <g transform="rotate(4 310 215)">
            <rect x="200" y="55" width="245" height="305" rx="22" fill="#FFFFFF" stroke="#25233A" strokeWidth="4" />
            <rect x="200" y="55" width="30" height="305" rx="8" fill="#8B5CF6" />
            <rect x="248" y="82" width="176" height="170" rx="16" fill="#FEF3C7" stroke="#25233A" strokeWidth="3" />
            {/* Happy Sun & Rainbow inside book */}
            <circle cx="336" cy="145" r="34" fill="#FDE68A" stroke="#25233A" strokeWidth="3.5" />
            <circle cx="325" cy="138" r="4" fill="#25233A" />
            <circle cx="347" cy="138" r="4" fill="#25233A" />
            <path d="M324 152 Q336 164 348 152" fill="none" stroke="#25233A" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M275 232 Q336 175 397 232" fill="none" stroke="#F9A8D4" strokeWidth="10" strokeLinecap="round" />
            <path d="M292 232 Q336 192 380 232" fill="none" stroke="#8B5CF6" strokeWidth="8" strokeLinecap="round" />
            <rect x="248" y="270" width="176" height="36" rx="12" fill="#FCE7F3" />
            <text x="336" y="294" fontSize="15" fontWeight="800" fill="#25233A" textAnchor="middle">
              Colour &amp; Learn!
            </text>
            <text x="336" y="330" fontSize="12" fontWeight="700" fill="#8B5CF6" textAnchor="middle">
              INSTANT PDF • A4
            </text>
          </g>

          {/* Crayons & Pencils */}
          <g transform="translate(48, 285) rotate(-25)">
            <rect x="0" y="24" width="26" height="90" rx="5" fill="#F9A8D4" stroke="#25233A" strokeWidth="3" />
            <polygon points="0,24 13,0 26,24" fill="#FDE68A" stroke="#25233A" strokeWidth="3" />
            <rect x="0" y="44" width="26" height="12" fill="#25233A" opacity="0.2" />
          </g>
          <g transform="translate(92, 305) rotate(-12)">
            <rect x="0" y="24" width="26" height="86" rx="5" fill="#8B5CF6" stroke="#25233A" strokeWidth="3" />
            <polygon points="0,24 13,0 26,24" fill="#FDE68A" stroke="#25233A" strokeWidth="3" />
            <rect x="0" y="44" width="26" height="12" fill="#FFFFFF" opacity="0.35" />
          </g>
          <g transform="translate(432, 270) rotate(22)">
            <rect x="0" y="26" width="22" height="92" rx="4" fill="#FDE68A" stroke="#25233A" strokeWidth="3" />
            <polygon points="0,26 11,0 22,26" fill="#FCE7F3" stroke="#25233A" strokeWidth="3" />
            <polygon points="7,10 11,0 15,10" fill="#25233A" />
          </g>

          {/* Decorative Stars */}
          <polygon
            points="460,68 467,84 484,86 471,98 474,115 460,106 446,115 449,98 436,86 453,84"
            fill="#FDE68A"
            stroke="#25233A"
            strokeWidth="2.5"
          />
          <circle cx="72" cy="110" r="10" fill="#F9A8D4" />
          <circle cx="482" cy="195" r="8" fill="#8B5CF6" opacity="0.45" />
        </svg>

        {/* Floating badge */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-brand-purpleLight/70 px-4 py-2.5 text-xs font-bold text-brand-navy">
          <span>✨ 100% Printable A4 PDFs</span>
          <span>⚡ Instant Download After UPI / Card</span>
        </div>
      </motion.div>
    </div>
  );
}

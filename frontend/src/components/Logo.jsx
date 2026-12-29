export default function Logo({ size = 'md', showTagline = true, showDomain = false }) {
  const sizes = {
    sm: { box: 'h-9 w-9', text: 'text-lg', tag: 'text-[9px]' },
    md: { box: 'h-11 w-11', text: 'text-xl sm:text-2xl', tag: 'text-[10px]' },
    lg: { box: 'h-14 w-14', text: 'text-2xl sm:text-3xl', tag: 'text-xs' },
  };
  const s = sizes[size] || sizes.md;

  return (
    <div className="inline-flex items-center gap-2.5 select-none group">
      <div className={`${s.box} shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3`}>
        <img src="/logo.png" alt="ColourNest Logo" width="44" height="44" decoding="async" className="h-full w-full object-contain drop-shadow-sm" />
      </div>

      <div className="leading-none">
        <span className={`font-display ${s.text} font-bold tracking-tight text-brand-navy`}>
          Colour<span className="text-brand-purple">Nest</span>
          {showDomain && <span className="text-brand-purple/80 text-base font-semibold">.in</span>}
        </span>
        {showTagline && (
          <span className={`block ${s.tag} font-bold uppercase tracking-widest text-gray-400 mt-0.5`}>
            Printable Kids E-Books
          </span>
        )}
      </div>
    </div>
  );
}

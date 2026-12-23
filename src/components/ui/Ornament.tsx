export default function Ornament({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-4 text-gold/70 ${className}`} aria-hidden>
      <span className="h-px w-16 bg-gradient-to-r from-transparent to-gold/60 md:w-28" />
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4">
        <path d="M7 3h10M7 21h10M8 3c0 6 4 7 4 9s-4 3-4 9M16 3c0 6-4 7-4 9s4 3 4 9" />
      </svg>
      <span className="h-px w-16 bg-gradient-to-l from-transparent to-gold/60 md:w-28" />
    </div>
  )
}

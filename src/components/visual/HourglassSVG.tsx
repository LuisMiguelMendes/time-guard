import { useId } from 'react'

interface Props {
  /** 0..1 — quanto da areia já caiu. */
  progress?: number
  className?: string
  /** Mostra o fio de areia caindo (animação CSS). */
  flowing?: boolean
  glow?: boolean
}

/**
 * Ampulheta em SVG. É o símbolo da marca, o loader e o fallback do modo leve.
 */
export default function HourglassSVG({ progress = 0.35, className, flowing = true, glow = true }: Props) {
  const uid = useId().replace(/:/g, '')
  const p = Math.min(1, Math.max(0, progress))

  // Superfície da areia: em cima desce, embaixo sobe
  const topY = 62 + 92 * p
  const botY = 290 - 124 * p
  const showTop = p < 0.985
  const showBot = p > 0.01

  const glass =
    'M54 28C54 112 98 138 98 160C98 182 54 208 54 292L146 292C146 208 102 182 102 160C102 138 146 112 146 28Z'

  return (
    <svg viewBox="0 0 200 320" className={className} role="img" aria-label="Ampulheta">
      <defs>
        <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff2cf" />
          <stop offset="0.45" stopColor="#f2c879" />
          <stop offset="1" stopColor="#8c6a2a" />
        </linearGradient>
        <linearGradient id={`${uid}-sand`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6d08a" />
          <stop offset="1" stopColor="#c8892e" />
        </linearGradient>
        <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#bfeef2" stopOpacity="0.22" />
          <stop offset="0.5" stopColor="#bfeef2" stopOpacity="0.04" />
          <stop offset="1" stopColor="#bfeef2" stopOpacity="0.2" />
        </linearGradient>
        <clipPath id={`${uid}-clip`}>
          <path d={glass} />
        </clipPath>
        {glow && (
          <filter id={`${uid}-blur`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
        )}
      </defs>

      {glow && (
        <ellipse cx="100" cy="160" rx="62" ry="110" fill="#d4a24c" opacity="0.18" filter={`url(#${uid}-blur)`} />
      )}

      {/* Areia */}
      <g clipPath={`url(#${uid}-clip)`}>
        {showTop && (
          <path d={`M40 ${topY} H160 V166 H40Z`} fill={`url(#${uid}-sand)`} />
        )}
        {showBot && <path d={`M40 ${botY} Q100 ${botY - 14} 160 ${botY} V300 H40Z`} fill={`url(#${uid}-sand)`} />}
      </g>

      {/* Fio de areia */}
      {flowing && showTop && showBot && (
        <line
          x1="100"
          y1="154"
          x2="100"
          y2={botY - 4}
          stroke="#ffd68f"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeDasharray="2 6"
          className="animate-sand-fall"
        />
      )}

      {/* Vidro */}
      <path d={glass} fill={`url(#${uid}-glass)`} stroke="#d9f4f6" strokeOpacity="0.5" strokeWidth="1.4" />
      <path d="M62 40C64 100 92 128 92 150" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />

      {/* Moldura */}
      <g fill={`url(#${uid}-gold)`}>
        <rect x="28" y="12" width="144" height="16" rx="4" />
        <rect x="28" y="292" width="144" height="16" rx="4" />
        <rect x="35" y="28" width="6" height="264" rx="3" />
        <rect x="159" y="28" width="6" height="264" rx="3" />
        <circle cx="38" cy="14" r="5" />
        <circle cx="162" cy="14" r="5" />
        <circle cx="38" cy="306" r="5" />
        <circle cx="162" cy="306" r="5" />
      </g>
      <path d="M46 20H154M46 300H154" stroke="#fff2cf" strokeOpacity="0.5" strokeWidth="1" />
    </svg>
  )
}

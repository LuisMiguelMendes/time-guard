import { useEffect, useId, useMemo, useRef } from 'react'
import anime from 'animejs'

interface Props {
  size?: number
  /** Quando vira true, o selo racha ao meio e as metades se afastam. */
  broken?: boolean
  /** Reproduz a "carimbada" ao montar. */
  stamp?: boolean
  className?: string
}

/** Blob irregular de cera, determinístico. */
function waxPath(): string {
  const pts: [number, number][] = []
  const n = 22
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const r = 50 + Math.sin(i * 2.3) * 3 + Math.cos(i * 4.1) * 2.2 + (i % 3 === 0 ? 2 : -1)
    pts.push([60 + Math.cos(a) * r, 60 + Math.sin(a) * r])
  }
  let d = `M${((pts[0][0] + pts[n - 1][0]) / 2).toFixed(1)} ${((pts[0][1] + pts[n - 1][1]) / 2).toFixed(1)}`
  for (let i = 0; i < n; i++) {
    const p = pts[i]
    const q = pts[(i + 1) % n]
    d += ` Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${((p[0] + q[0]) / 2).toFixed(1)} ${((p[1] + q[1]) / 2).toFixed(1)}`
  }
  return d + 'Z'
}

const CRACK: [number, number][] = [
  [60, -2],
  [54, 22],
  [66, 40],
  [52, 60],
  [68, 82],
  [58, 100],
  [60, 122],
]

function polygon(side: 'left' | 'right'): string {
  const edge = side === 'left' ? [[-2, -2], ...CRACK, [-2, 122]] : [[122, -2], ...CRACK, [122, 122]]
  return edge.map(([x, y]) => `${x},${y}`).join(' ')
}

function SealArt({ uid }: { uid: string }) {
  const path = useMemo(waxPath, [])
  return (
    <g>
      <path d={path} fill={`url(#${uid}-wax)`} filter={`url(#${uid}-shadow)`} />
      <circle cx="60" cy="60" r="38" fill="none" stroke="#3a0a0e" strokeOpacity="0.55" strokeWidth="2" />
      <circle cx="60" cy="60" r="38" fill="none" stroke="#e2776f" strokeOpacity="0.35" strokeWidth="1" transform="translate(-1 -1)" />
      {/* Ampulheta em relevo */}
      <g transform="translate(0.8 0.8)" fill="none" stroke="#2c0508" strokeOpacity="0.7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M44 38h32M44 82h32M47 38c0 14 13 17 13 22s-13 8-13 22M73 38c0 14-13 17-13 22s13 8 13 22" />
      </g>
      <g fill="none" stroke="#f0a59b" strokeOpacity="0.8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M44 38h32M44 82h32M47 38c0 14 13 17 13 22s-13 8-13 22M73 38c0 14-13 17-13 22s13 8 13 22" />
      </g>
      <ellipse cx="46" cy="30" rx="14" ry="6" fill="#fff" opacity="0.14" transform="rotate(-30 46 30)" />
    </g>
  )
}

export default function WaxSeal({ size = 120, broken = false, stamp = false, className }: Props) {
  const uid = useId().replace(/:/g, '')
  const left = useRef<SVGGElement>(null)
  const right = useRef<SVGGElement>(null)
  const whole = useRef<SVGGElement>(null)

  // Carimbada ao montar
  useEffect(() => {
    if (!stamp || !whole.current) return
    const a = anime({
      targets: whole.current,
      scale: [1.7, 1],
      opacity: [0, 1],
      rotate: [-14, 0],
      duration: 650,
      easing: 'easeOutBack',
    })
    return () => a.pause()
  }, [stamp])

  // Quebra
  useEffect(() => {
    if (!broken || !left.current || !right.current) return
    const l = anime({
      targets: left.current,
      translateX: -46,
      translateY: 26,
      rotate: -24,
      opacity: [1, 0],
      duration: 1500,
      easing: 'easeInCubic',
    })
    const r = anime({
      targets: right.current,
      translateX: 46,
      translateY: 34,
      rotate: 22,
      opacity: [1, 0],
      duration: 1500,
      easing: 'easeInCubic',
    })
    return () => {
      l.pause()
      r.pause()
    }
  }, [broken])

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={className}
      style={{ overflow: 'visible' }}
      role="img"
      aria-label="Selo de cera"
    >
      <defs>
        <radialGradient id={`${uid}-wax`} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#c0383f" />
          <stop offset="0.55" stopColor="#8c2229" />
          <stop offset="1" stopColor="#4f0f14" />
        </radialGradient>
        <filter id={`${uid}-shadow`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#000" floodOpacity="0.6" />
        </filter>
        <clipPath id={`${uid}-l`}>
          <polygon points={polygon('left')} />
        </clipPath>
        <clipPath id={`${uid}-r`}>
          <polygon points={polygon('right')} />
        </clipPath>
      </defs>

      {!broken ? (
        <g ref={whole} style={{ transformOrigin: '60px 60px' }}>
          <SealArt uid={uid} />
        </g>
      ) : (
        <>
          <g clipPath={`url(#${uid}-l)`}>
            <g ref={left} style={{ transformOrigin: '30px 60px' }}>
              <SealArt uid={uid} />
            </g>
          </g>
          <g clipPath={`url(#${uid}-r)`}>
            <g ref={right} style={{ transformOrigin: '90px 60px' }}>
              <SealArt uid={uid} />
            </g>
          </g>
        </>
      )}
    </svg>
  )
}

import { useEffect, useId, useRef } from 'react'
import anime from 'animejs'

interface Props {
  className?: string
  text?: string
  /** Quando muda para true, os anéis se "desenham" de novo. */
  draw?: boolean
}

/**
 * Anel de runas: círculos concêntricos que se desenham (anime.js), marcas de relógio
 * e uma inscrição em latim girando devagar.
 */
export default function RuneRing({
  className,
  text = 'TEMPUS FUGIT · MEMORIA MANET · CUSTODI TEMPUS · ',
  draw = true,
}: Props) {
  const root = useRef<SVGSVGElement>(null)
  const uid = useId().replace(/:/g, '')

  useEffect(() => {
    const svg = root.current
    if (!svg || !draw) return
    const rings = svg.querySelectorAll<SVGElement>('.ring-draw')
    const ticks = svg.querySelectorAll<SVGElement>('.tick')

    const a = anime({
      targets: rings,
      strokeDashoffset: [anime.setDashoffset, 0],
      easing: 'easeInOutSine',
      duration: 2600,
      delay: anime.stagger(280),
    })
    const b = anime({
      targets: ticks,
      opacity: [0, 1],
      easing: 'easeOutQuad',
      duration: 600,
      delay: anime.stagger(14, { start: 600 }),
    })
    return () => {
      a.pause()
      b.pause()
    }
  }, [draw])

  const ticks = Array.from({ length: 72 }, (_, i) => {
    const a = (i / 72) * Math.PI * 2
    const long = i % 6 === 0
    const r1 = 176
    const r2 = long ? 164 : 170
    return (
      <line
        key={i}
        className="tick"
        x1={200 + Math.cos(a) * r1}
        y1={200 + Math.sin(a) * r1}
        x2={200 + Math.cos(a) * r2}
        y2={200 + Math.sin(a) * r2}
        stroke="#d4a24c"
        strokeOpacity={long ? 0.9 : 0.45}
        strokeWidth={long ? 1.6 : 1}
      />
    )
  })

  return (
    <svg ref={root} viewBox="0 0 400 400" className={className} aria-hidden>
      <defs>
        <path id={`${uid}-circle`} d="M200 200 m-146 0 a146 146 0 1 1 292 0 a146 146 0 1 1 -292 0" />
      </defs>
      <g fill="none" stroke="#d4a24c">
        <circle className="ring-draw" cx="200" cy="200" r="190" strokeOpacity="0.8" strokeWidth="1.4" />
        <circle className="ring-draw" cx="200" cy="200" r="180" strokeOpacity="0.35" strokeWidth="0.8" />
        <circle className="ring-draw" cx="200" cy="200" r="132" strokeOpacity="0.55" strokeWidth="1" />
        <circle className="ring-draw" cx="200" cy="200" r="100" strokeOpacity="0.3" strokeWidth="0.8" strokeDasharray="3 6" />
      </g>
      <g className="origin-center animate-spin-slow" style={{ transformOrigin: '200px 200px' }}>
        {ticks}
      </g>
      <g className="origin-center animate-spin-slow-rev" style={{ transformOrigin: '200px 200px' }}>
        <text fill="#d4a24c" fillOpacity="0.8" fontFamily="Cinzel, serif" fontSize="15" letterSpacing="5">
          <textPath href={`#${uid}-circle`}>{text.repeat(2)}</textPath>
        </text>
      </g>
    </svg>
  )
}

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'

export interface BurstHandle {
  burst: (x: number, y: number, count?: number) => void
}

interface P {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  size: number
  hue: number
}

/** Explosão de brasas douradas em tela cheia (canvas 2D). */
const ParticleBurst = forwardRef<BurstHandle>(function ParticleBurst(_, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const parts = useRef<P[]>([])
  const raf = useRef(0)
  const running = useRef(false)

  const loop = useRef<(t: number) => void>(() => {})

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      canvas.width = window.innerWidth * dpr
      canvas.height = window.innerHeight * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    let last = performance.now()
    loop.current = (t: number) => {
      const dt = Math.min(40, t - last) / 16.67
      last = t
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
      ctx.globalCompositeOperation = 'lighter'

      const alive: P[] = []
      for (const p of parts.current) {
        p.life += dt
        if (p.life >= p.max) continue
        p.vy += 0.025 * dt
        p.vx *= 0.992
        p.x += p.vx * dt
        p.y += p.vy * dt
        const k = 1 - p.life / p.max
        const r = p.size * (0.4 + k)
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3)
        g.addColorStop(0, `hsla(${p.hue},95%,70%,${k})`)
        g.addColorStop(1, `hsla(${p.hue},95%,50%,0)`)
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(p.x, p.y, r * 3, 0, Math.PI * 2)
        ctx.fill()
        alive.push(p)
      }
      parts.current = alive

      if (alive.length) {
        raf.current = requestAnimationFrame(loop.current)
      } else {
        running.current = false
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
      }
    }

    return () => {
      cancelAnimationFrame(raf.current)
      window.removeEventListener('resize', resize)
    }
  }, [])

  useImperativeHandle(ref, () => ({
    burst(x, y, count = 180) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2
        const sp = Math.random() * 9 + 1.5
        parts.current.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 2,
          life: 0,
          max: 50 + Math.random() * 90,
          size: Math.random() * 2.6 + 0.8,
          hue: 28 + Math.random() * 24,
        })
      }
      if (!running.current) {
        running.current = true
        raf.current = requestAnimationFrame(loop.current)
      }
    },
  }))

  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-[55] h-full w-full" aria-hidden />
})

export default ParticleBurst

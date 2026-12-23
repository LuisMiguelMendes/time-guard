import { useEffect, useRef } from 'react'

interface Particle {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  tw: number
}

/** Poeira dourada em canvas 2D com paralaxe do mouse. Leve e sempre ativa. */
export default function DustCanvas({ count = 70, className = '' }: { count?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let w = 0
    let h = 0
    let raf = 0
    let last = performance.now()

    const parts: Particle[] = Array.from({ length: reduce ? 18 : count }, () => ({
      x: Math.random(),
      y: Math.random(),
      z: Math.random() * 0.8 + 0.2,
      vx: (Math.random() - 0.5) * 0.00004,
      vy: -(Math.random() * 0.00008 + 0.00002),
      tw: Math.random() * Math.PI * 2,
    }))
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 }

    // O brilho é o mesmo gradiente radial de antes, desenhado uma vez só e reaproveitado
    const sprite = document.createElement('canvas')
    sprite.width = sprite.height = 64
    const sctx = sprite.getContext('2d')
    if (sctx) {
      const g = sctx.createRadialGradient(32, 32, 0, 32, 32, 32)
      g.addColorStop(0, 'rgba(242,200,121,1)')
      g.addColorStop(1, 'rgba(242,200,121,0)')
      sctx.fillStyle = g
      sctx.fillRect(0, 0, 64, 64)
    }

    const resize = () => {
      w = canvas.clientWidth || window.innerWidth
      h = canvas.clientHeight || window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    const onMove = (e: PointerEvent) => {
      mouse.tx = e.clientX / window.innerWidth - 0.5
      mouse.ty = e.clientY / window.innerHeight - 0.5
    }

    const tick = (t: number) => {
      const dt = Math.min(50, t - last)
      last = t
      mouse.x += (mouse.tx - mouse.x) * 0.05
      mouse.y += (mouse.ty - mouse.y) * 0.05
      ctx.clearRect(0, 0, w, h)

      for (const p of parts) {
        if (!reduce) {
          p.x += p.vx * dt
          p.y += p.vy * dt
          p.tw += dt * 0.002
        }
        if (p.y < -0.02) {
          p.y = 1.02
          p.x = Math.random()
        }
        if (p.x < -0.02) p.x = 1.02
        if (p.x > 1.02) p.x = -0.02

        const px = (p.x - mouse.x * 0.035 * p.z) * w
        const py = (p.y - mouse.y * 0.035 * p.z) * h
        const a = (0.22 + 0.4 * Math.sin(p.tw) ** 2) * p.z
        const r = p.z * 1.7

        ctx.globalAlpha = a
        ctx.drawImage(sprite, px - r * 4, py - r * 4, r * 8, r * 8)
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(tick)
    }

    const onVisibility = () => {
      cancelAnimationFrame(raf)
      if (!document.hidden) {
        last = performance.now()
        raf = requestAnimationFrame(tick)
      }
    }

    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove)
    document.addEventListener('visibilitychange', onVisibility)
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [count])

  return <canvas ref={ref} className={`pointer-events-none fixed inset-0 z-0 h-full w-full ${className}`} aria-hidden />
}

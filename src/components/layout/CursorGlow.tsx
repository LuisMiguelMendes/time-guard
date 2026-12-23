import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'

/** Halo dourado que segue o cursor (só em dispositivos com mouse). */
export default function CursorGlow() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !window.matchMedia('(pointer: fine)').matches) return

    gsap.set(el, { xPercent: -50, yPercent: -50, x: window.innerWidth / 2, y: window.innerHeight / 2 })
    const xTo = gsap.quickTo(el, 'x', { duration: 0.7, ease: 'power3' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.7, ease: 'power3' })
    const move = (e: PointerEvent) => {
      xTo(e.clientX)
      yTo(e.clientY)
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [])

  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[58] hidden h-[440px] w-[440px] rounded-full opacity-60 mix-blend-screen md:block"
      style={{ background: 'radial-gradient(circle, rgba(212,162,76,0.15), transparent 65%)' }}
    />
  )
}

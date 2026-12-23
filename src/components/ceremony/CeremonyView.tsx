import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { gsap } from '@/lib/gsap'
import { playSound } from '@/lib/audio'
import WaxSeal from '@/components/visual/WaxSeal'
import RuneRing from '@/components/visual/RuneRing'
import ParticleBurst, { type BurstHandle } from '@/components/visual/ParticleBurst'
import HourglassSVG from '@/components/visual/HourglassSVG'
import { Button } from '@/components/ui/Button'

type Phase = 'locked' | 'breaking' | 'opening' | 'ready'

interface Props {
  title: string
  subtitle?: string
  onDone: () => void
  onBack?: () => void
}

const HOLD_MS = 1600

/** A cerimônia: segure o selo para rompê-lo. Luz, brasas, som e a entrada na retrospectiva. */
export default function CeremonyView({ title, subtitle, onDone, onBack }: Props) {
  const [phase, setPhase] = useState<Phase>('locked')
  const [hold, setHold] = useState(0)
  const raf = useRef(0)
  const burst = useRef<BurstHandle>(null)
  const flash = useRef<HTMLDivElement>(null)
  const sealWrap = useRef<HTMLDivElement>(null)
  const timers = useRef<number[]>([])

  useEffect(() => {
    const list = timers.current
    return () => {
      cancelAnimationFrame(raf.current)
      list.forEach((t) => window.clearTimeout(t))
    }
  }, [])

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }

  const breakSeal = useCallback(() => {
    setPhase('breaking')
    setHold(1)
    playSound('break')

    const rect = sealWrap.current?.getBoundingClientRect()
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2
    const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2
    burst.current?.burst(x, y, 220)
    later(() => burst.current?.burst(x, y, 120), 220)

    if (flash.current) {
      gsap
        .timeline()
        .set(flash.current, { opacity: 0 })
        .to(flash.current, { opacity: 1, duration: 0.18, ease: 'power2.in' })
        .to(flash.current, { opacity: 0, duration: 1.8, ease: 'power2.out' })
    }

    later(() => setPhase('opening'), 1100)
    later(() => setPhase('ready'), 4200)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const start = () => {
    if (phase !== 'locked') return
    const t0 = performance.now()
    playSound('sand')
    const loop = (t: number) => {
      const p = Math.min(1, (t - t0) / HOLD_MS)
      setHold(p)
      if (p >= 1) {
        breakSeal()
        return
      }
      raf.current = requestAnimationFrame(loop)
    }
    raf.current = requestAnimationFrame(loop)
  }

  const cancel = () => {
    if (phase !== 'locked') return
    cancelAnimationFrame(raf.current)
    setHold(0)
  }

  // Acessível por teclado: segurar Espaço/Enter
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
        e.preventDefault()
        start()
      }
    }
    const up = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') cancel()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  const shake = phase === 'locked' ? hold : 0
  const jx = (Math.random() - 0.5) * shake * 7
  const jy = (Math.random() - 0.5) * shake * 7

  return (
    <div className="fixed inset-0 z-30 overflow-hidden bg-ink-900 text-center">
      <ParticleBurst ref={burst} />

      {/* Luz que cresce durante a pressão */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 50%, rgba(242,200,121,${0.06 + hold * 0.4}), transparent ${35 + hold * 45}%)`,
        }}
      />

      {onBack && phase === 'locked' && (
        <button
          type="button"
          onClick={onBack}
          className="absolute left-5 top-5 z-20 font-mono text-[11px] uppercase tracking-[0.28em] text-parchment-deep transition hover:text-gold-light"
        >
          ← Voltar
        </button>
      )}

      <div className="relative z-10 grid h-full place-items-center px-5">
        <AnimatePresence mode="wait">
          {phase !== 'opening' && phase !== 'ready' ? (
            <motion.div
              key="seal"
              exit={{ opacity: 0, scale: 1.3, filter: 'blur(14px)' }}
              transition={{ duration: 0.9 }}
              className="flex flex-col items-center"
            >
              <p className="eyebrow mb-4">{subtitle ?? 'O tempo chegou'}</p>
              <h1 className="text-gold-gradient mb-12 max-w-2xl text-3xl md:text-5xl">{title}</h1>

              <div
                ref={sealWrap}
                className="relative grid h-[340px] w-[340px] touch-none select-none place-items-center md:h-[420px] md:w-[420px]"
                onPointerDown={start}
                onPointerUp={cancel}
                onPointerLeave={cancel}
                onPointerCancel={cancel}
                role="button"
                aria-label="Segure para quebrar o selo"
                tabIndex={0}
                style={{ cursor: phase === 'locked' ? 'pointer' : 'default' }}
              >
                <RuneRing className="absolute inset-0 h-full w-full opacity-70" />

                {/* Anel de progresso */}
                <svg viewBox="0 0 200 200" className="absolute inset-[10%] h-[80%] w-[80%] -rotate-90" aria-hidden>
                  <circle cx="100" cy="100" r="94" fill="none" stroke="rgba(212,162,76,0.15)" strokeWidth="2" />
                  <circle
                    cx="100"
                    cy="100"
                    r="94"
                    fill="none"
                    stroke="#f2c879"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 94}
                    strokeDashoffset={2 * Math.PI * 94 * (1 - hold)}
                    style={{ filter: 'drop-shadow(0 0 8px rgba(242,200,121,0.9))' }}
                  />
                </svg>

                <div style={{ transform: `translate(${jx}px, ${jy}px) scale(${1 + hold * 0.08})` }}>
                  <WaxSeal size={190} broken={phase === 'breaking'} />
                </div>
              </div>

              <p className={`mt-10 font-mono text-[11px] uppercase tracking-[0.35em] transition-opacity ${phase === 'locked' ? 'animate-flicker text-gold-light' : 'opacity-0'}`}>
                Segure o selo para quebrá-lo
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="opening"
              initial={{ opacity: 0, scale: 0.9, filter: 'blur(16px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
              className="flex max-w-2xl flex-col items-center"
            >
              <motion.div
                initial={{ rotate: 0 }}
                animate={{ rotate: 180 }}
                transition={{ duration: 1.8, delay: 0.4, ease: [0.65, 0, 0.35, 1] }}
                className="mb-8 h-44 w-28"
              >
                <HourglassSVG progress={1} flowing={false} className="h-full w-full" />
              </motion.div>
              <motion.h2
                initial={{ opacity: 0, y: 20, letterSpacing: '0.5em' }}
                animate={{ opacity: 1, y: 0, letterSpacing: '0.15em' }}
                transition={{ duration: 2, delay: 0.6 }}
                className="text-gold-gradient mb-5 text-4xl uppercase md:text-6xl"
              >
                O selo se partiu
              </motion.h2>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 1.5, delay: 1.6 }}
                className="mb-10 font-serif text-2xl italic text-parchment-dim"
              >
                Tudo o que foi guardado volta à luz.
              </motion.p>

              {phase === 'ready' && (
                <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
                  <Button onClick={onDone}>Ver a retrospectiva</Button>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Clarão */}
      <div ref={flash} aria-hidden className="pointer-events-none absolute inset-0 z-40 bg-[#fff2cf] opacity-0" />
    </div>
  )
}

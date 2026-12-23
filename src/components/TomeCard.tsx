import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { Link } from 'react-router-dom'
import { coverOf, Emblem } from '@/lib/emblems'
import { capsulePhase, elapsedProgress, formatShort, humanSpan } from '@/lib/format'
import { useNow } from '@/hooks/useNow'
import WaxSeal from '@/components/visual/WaxSeal'
import type { Capsule } from '@/lib/types'

interface PreviewProps {
  title: string
  emblem: string
  cover: string
  subtitle?: string
  ready?: boolean
  sealed?: boolean
}

/** Capa de livro com inclinação 3D. Usada na estante e no assistente "Forjar tomo". */
export function TomeCover({ title, emblem, cover, subtitle, ready, sealed }: PreviewProps) {
  const c = coverOf(cover)
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 140, damping: 16 })
  const sy = useSpring(my, { stiffness: 140, damping: 16 })
  const rotateY = useTransform(sx, [-0.5, 0.5], [-14, 14])
  const rotateX = useTransform(sy, [-0.5, 0.5], [12, -12])
  const glareX = useTransform(sx, [-0.5, 0.5], ['20%', '80%'])
  const glareY = useTransform(sy, [-0.5, 0.5], ['20%', '80%'])
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, rgba(255,255,255,.35), transparent 55%)`

  return (
    <div
      className="[perspective:1000px]"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        mx.set((e.clientX - r.left) / r.width - 0.5)
        my.set((e.clientY - r.top) / r.height - 0.5)
      }}
      onPointerLeave={() => {
        mx.set(0)
        my.set(0)
      }}
    >
      <motion.div
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className={`relative mx-auto aspect-[3/4] w-full max-w-[260px] rounded-r-md rounded-l-sm ${ready ? 'animate-pulse-glow' : ''}`}
      >
        {/* Folhas à direita */}
        <div
          aria-hidden
          className="absolute inset-y-[3px] -right-[7px] w-3 rounded-r-sm"
          style={{
            background:
              'repeating-linear-gradient(180deg,#e9dcc0 0 2px,#bba97f 2px 3px)',
            boxShadow: 'inset 3px 0 6px rgba(0,0,0,.45)',
          }}
        />
        {/* Capa */}
        <div
          className="absolute inset-0 overflow-hidden rounded-r-md rounded-l-sm border border-black/50"
          style={{
            background: `linear-gradient(145deg, ${c.from}, ${c.to})`,
            boxShadow: '0 30px 50px -18px rgba(0,0,0,.9), inset 0 0 0 1px rgba(255,255,255,.05)',
          }}
        >
          {/* Lombada */}
          <div
            aria-hidden
            className="absolute inset-y-0 left-0 w-5"
            style={{ background: 'linear-gradient(90deg, rgba(0,0,0,.55), rgba(255,255,255,.06) 60%, transparent)' }}
          />
          {/* Moldura de ouro */}
          <div
            aria-hidden
            className="absolute inset-3 rounded-[2px] border"
            style={{ borderColor: `${c.accent}66` }}
          />
          <div
            aria-hidden
            className="absolute inset-[18px] rounded-[2px] border"
            style={{ borderColor: `${c.accent}33` }}
          />

          <div className="absolute inset-0 flex flex-col items-center justify-between px-7 py-9 text-center">
            <p className="font-mono text-[9px] uppercase tracking-[0.35em]" style={{ color: `${c.accent}aa` }}>
              Tomo
            </p>
            <div className="flex flex-col items-center gap-4">
              <Emblem name={emblem} className="h-16 w-16" strokeWidth={1.3} />
              <h3 className="line-clamp-3 font-display text-lg font-semibold leading-tight tracking-wider" style={{ color: c.accent }}>
                {title || 'Sem título'}
              </h3>
            </div>
            <p className="min-h-[1rem] font-serif text-sm italic" style={{ color: `${c.accent}b0` }}>
              {subtitle}
            </p>
          </div>

          {/* Brilho que segue o cursor */}
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-0 mix-blend-overlay"
            style={{ background: glare }}
          />
        </div>

        {sealed && !ready && (
          <div className="absolute -bottom-4 -right-3 drop-shadow-xl" style={{ transform: 'translateZ(40px)' }}>
            <WaxSeal size={58} />
          </div>
        )}
      </motion.div>
    </div>
  )
}

/** Cartão da estante: capa + estado do tomo + progresso do tempo. */
export default function TomeCard({
  capsule,
  index = 0,
  mine = false,
  onDelete,
  deleting = false,
}: {
  capsule: Capsule
  index?: number
  /** Eu forjei este tomo. */
  mine?: boolean
  /** Só passado ao forjador: mostra o botão "Apagar". */
  onDelete?: () => void
  deleting?: boolean
}) {
  const now = useNow(30_000)
  const phase = capsulePhase(capsule, now)
  const progress = elapsedProgress(capsule, now)
  const ready = phase === 'unlocked'

  const label =
    phase === 'unlocked'
      ? 'Pronto para abrir'
      : phase === 'sealed'
        ? `Lacrado · abre em ${humanSpan(new Date(capsule.unlock_at).getTime() - now)}`
        : 'Aceitando memórias'

  return (
    <motion.div
      initial={{ opacity: 0, y: 40, rotateX: -10 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ duration: 0.7, delay: index * 0.09, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link to={`/tomo/${capsule.id}`} className="group block">
        <TomeCover
          title={capsule.title}
          emblem={capsule.emblem}
          cover={capsule.cover}
          subtitle={formatShort(capsule.unlock_at)}
          ready={ready}
          sealed={phase !== 'writing'}
        />
        <div className="mx-auto mt-7 max-w-[260px]">
          <div className="h-[3px] overflow-hidden rounded-full bg-white/10">
            <motion.div
              className="h-full bg-gradient-to-r from-gold-dark to-gold-light"
              initial={{ width: 0 }}
              animate={{ width: `${progress * 100}%` }}
              transition={{ duration: 1.4, delay: 0.3 + index * 0.09, ease: 'easeOut' }}
            />
          </div>
          <p className={`mt-3 text-center font-mono text-[10px] uppercase tracking-[0.25em] ${ready ? 'text-gold-light' : 'text-parchment-dim'}`}>
            {label}
          </p>
        </div>
      </Link>
      {(mine || onDelete) && (
        <div className="mx-auto mt-2 flex max-w-[260px] items-center justify-between font-mono text-[9px] uppercase tracking-[0.2em]">
          <span className="text-gold/70">{mine ? 'Forjado por você' : ''}</span>
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              disabled={deleting}
              className="text-parchment-deep transition hover:text-[#e9a3a0] disabled:opacity-40"
            >
              {deleting ? 'Apagando…' : 'Apagar'}
            </button>
          )}
        </div>
      )}
    </motion.div>
  )
}

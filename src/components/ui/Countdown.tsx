import { AnimatePresence, motion } from 'framer-motion'
import { useNow } from '@/hooks/useNow'
import { splitDuration } from '@/lib/format'

function Unit({ value, label }: { value: number; label: string }) {
  const text = String(value).padStart(2, '0')
  // Dias podem ter 3 ou 4 dígitos (ex.: 1.451): a caixa e a fonte se ajustam para o número nunca vazar
  const size =
    text.length <= 2
      ? 'w-[3.6rem] sm:w-[4.2rem] md:w-24'
      : text.length === 3
        ? 'w-[4.8rem] sm:w-[5.6rem] md:w-32'
        : 'w-[6rem] sm:w-[7rem] md:w-40'
  const font = text.length <= 2 ? 'text-3xl sm:text-4xl md:text-6xl' : text.length === 3 ? 'text-3xl sm:text-4xl md:text-6xl' : 'text-3xl sm:text-4xl md:text-5xl'
  return (
    <div className="flex flex-col items-center">
      <div className={`relative h-[4.5rem] overflow-hidden rounded-sm border border-gold/30 bg-ink-700/80 shadow-[inset_0_0_20px_rgba(0,0,0,0.7)] sm:h-20 md:h-28 ${size}`}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={text}
            initial={{ y: '-100%', opacity: 0, filter: 'blur(4px)' }}
            animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
            exit={{ y: '100%', opacity: 0, filter: 'blur(4px)' }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className={`text-gold-gradient absolute inset-0 grid place-items-center whitespace-nowrap font-display font-semibold tabular-nums ${font}`}
          >
            {text}
          </motion.span>
        </AnimatePresence>
        <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-black/60" />
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/5 to-transparent" />
      </div>
      <span className="mt-3 font-mono text-[10px] uppercase tracking-[0.22em] text-parchment-dim sm:tracking-[0.32em]">{label}</span>
    </div>
  )
}

/** Contagem regressiva em "cartelas" que viram a cada segundo. */
export default function Countdown({ target }: { target: string | Date }) {
  const now = useNow(1000)
  const ms = new Date(target).getTime() - now
  const { days, hours, minutes, seconds } = splitDuration(ms)

  return (
    <div className="flex max-w-full items-start justify-center gap-1.5 sm:gap-3 md:gap-5">
      <Unit value={days} label="dias" />
      <Unit value={hours} label="horas" />
      <Unit value={minutes} label="min" />
      <Unit value={seconds} label="seg" />
    </div>
  )
}

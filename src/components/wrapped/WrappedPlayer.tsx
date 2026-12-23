import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, type Variants } from 'framer-motion'
import anime from 'animejs'
import { gsap } from '@/lib/gsap'
import { playSound } from '@/lib/audio'
import { downloadShareCard } from '@/lib/shareCard'
import { formatDate, formatShort, KIND_LABEL_PLURAL, plural } from '@/lib/format'
import { KindGlyph } from '@/lib/emblems'
import { authorName, type WrappedData } from '@/lib/wrapped'
import type { Item, ItemKind } from '@/lib/types'
import MediaView from '@/components/ui/MediaView'
import { MusicCover } from '@/components/ui/MusicCard'
import { useItemUrl } from '@/hooks/useItemUrl'
import Avatar from '@/components/ui/Avatar'
import HourglassSVG from '@/components/visual/HourglassSVG'
import { Button } from '@/components/ui/Button'

/* ------------------------------ utilitários ------------------------------ */

function CountUp({ value, duration = 1800, delay = 0, className }: { value: number; duration?: number; delay?: number; className?: string }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    const obj = { v: 0 }
    const a = anime({
      targets: obj,
      v: value,
      round: 1,
      duration,
      delay,
      easing: 'easeOutExpo',
      update: () => setN(obj.v),
    })
    return () => a.pause()
  }, [value, duration, delay])
  return <span className={className}>{n.toLocaleString('pt-BR')}</span>
}

function Typewriter({ text, speed = 32, delay = 700, className }: { text: string; speed?: number; delay?: number; className?: string }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    setN(0)
    let i = 0
    let interval: number | undefined
    const start = window.setTimeout(() => {
      interval = window.setInterval(() => {
        i++
        setN(i)
        if (i >= text.length) window.clearInterval(interval)
      }, speed)
    }, delay)
    return () => {
      window.clearTimeout(start)
      window.clearInterval(interval)
    }
  }, [text, speed, delay])
  return (
    <span className={className}>
      {text.slice(0, n)}
      <span className="animate-flicker text-gold">|</span>
    </span>
  )
}

const rise = (delay = 0) => ({
  initial: { opacity: 0, y: 36, filter: 'blur(8px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  transition: { duration: 1, delay, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
})

function SceneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="pointer-events-none flex h-full w-full flex-col items-center justify-center px-6 py-24 text-center md:px-16">
      {children}
    </div>
  )
}

/* -------------------------------- cenas -------------------------------- */

function SceneIntro({ data }: { data: WrappedData }) {
  return (
    <SceneFrame>
      <motion.p {...rise(0.1)} className="eyebrow mb-6">
        {data.capsule.title}
      </motion.p>
      <motion.h2 {...rise(0.4)} className="text-gold-gradient mb-10 text-5xl md:text-8xl">
        O tempo passou.
      </motion.h2>
      <motion.div {...rise(1.1)} className="flex items-baseline gap-4">
        <CountUp value={data.daysSealed} delay={1200} duration={2600} className="font-display text-7xl font-bold text-parchment md:text-9xl" />
        <span className="eyebrow !text-lg">dias</span>
      </motion.div>
      <motion.p {...rise(1.8)} className="mt-8 max-w-xl font-serif text-2xl italic text-parchment-dim">
        desde que, em {formatDate(data.capsule.created_at)}, este tomo foi forjado.
      </motion.p>
    </SceneFrame>
  )
}

function SceneGuardians({ data }: { data: WrappedData }) {
  const list = data.guardians.slice(0, 8)
  const top = list[0]?.count ?? 0
  return (
    <SceneFrame>
      <motion.p {...rise(0.1)} className="eyebrow mb-4">
        Quem guardou
      </motion.p>
      <motion.h2 {...rise(0.3)} className="text-gold-gradient mb-14 text-4xl md:text-6xl">
        {plural(data.members.length, 'Guardião', 'Guardiões')}
      </motion.h2>
      <div className="flex max-w-4xl flex-wrap items-start justify-center gap-x-10 gap-y-10">
        {list.map((g, i) => {
          const name = g.member.profile?.display_name ?? 'Guardião'
          const champion = i === 0 && top > 0
          return (
            <motion.div
              key={g.member.user_id}
              initial={{ opacity: 0, scale: 0.4, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: 0.8 + i * 0.18, type: 'spring', stiffness: 180, damping: 14 }}
              className="flex w-32 flex-col items-center gap-3"
            >
              <Avatar
                name={name}
                url={g.member.profile?.avatar_url}
                className={`h-24 w-24 text-3xl !border-2 ${
                  champion
                    ? '!border-gold-light !bg-gold/20 shadow-[0_0_40px_rgba(242,200,121,0.55)]'
                    : '!border-gold/40 !bg-ink-700/70 !text-gold'
                }`}
              />
              <p className="font-serif text-xl leading-tight text-parchment">{name.split(' ')[0]}</p>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-parchment-dim">
                {plural(g.count, 'página', 'páginas')}
              </p>
              {champion && <p className="font-mono text-[9px] uppercase tracking-[0.25em] text-gold-light">Mais prolífico</p>}
            </motion.div>
          )
        })}
      </div>
    </SceneFrame>
  )
}

const KINDS: ItemKind[] = ['photo', 'text', 'video', 'audio', 'music']

function SceneNumbers({ data }: { data: WrappedData }) {
  const max = Math.max(1, ...KINDS.map((k) => data.counts[k]))
  return (
    <SceneFrame>
      <motion.p {...rise(0.1)} className="eyebrow mb-4">
        O que foi guardado
      </motion.p>
      <motion.div {...rise(0.3)} className="mb-12 flex items-baseline gap-4">
        <CountUp value={data.total} delay={500} className="text-gold-gradient font-display text-7xl font-bold md:text-9xl" />
        <span className="eyebrow !text-lg">memórias</span>
      </motion.div>

      <div className="grid w-full max-w-3xl gap-4">
        {KINDS.filter((k) => data.counts[k] > 0).map((k, i) => (
          <motion.div
            key={k}
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1 + i * 0.15, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-4"
          >
            <KindGlyph kind={k} className="h-7 w-7 shrink-0 text-gold" />
            <span className="w-24 text-left font-serif text-xl text-parchment-dim">{KIND_LABEL_PLURAL[k]}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-gold-dark to-gold-light"
                initial={{ width: 0 }}
                animate={{ width: `${(data.counts[k] / max) * 100}%` }}
                transition={{ delay: 1.2 + i * 0.15, duration: 1.4, ease: 'easeOut' }}
              />
            </div>
            <CountUp value={data.counts[k]} delay={1200 + i * 150} className="w-10 text-right font-display text-2xl text-gold-light" />
          </motion.div>
        ))}
      </div>

      {data.busiestMonth && (
        <motion.p {...rise(2.2)} className="mt-12 font-serif text-2xl italic text-parchment-dim">
          O mês mais movimentado foi <span className="text-gold-light">{data.busiestMonth}</span>.
        </motion.p>
      )}
    </SceneFrame>
  )
}

/** Vídeo da linha do tempo: toca mudo e em loop, como um "live photo". */
function VideoCard({ item }: { item: Item }) {
  const { url } = useItemUrl(item)
  return (
    <div className="panel p-2 shadow-[0_24px_50px_-12px_rgba(0,0,0,0.9)]">
      <div className="relative aspect-square overflow-hidden bg-black">
        {url ? (
          <video src={url} muted loop autoPlay playsInline preload="auto" className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full w-full place-items-center text-gold">
            <KindGlyph kind="video" className="h-14 w-14" />
          </div>
        )}
        <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.2em] text-gold-light backdrop-blur">
          ▶ Vídeo
        </span>
      </div>
      <p className="mt-2 truncate text-center font-serif text-lg italic text-parchment">{item.title ?? 'Vídeo'}</p>
    </div>
  )
}

function TimelineCard({ item, index, data }: { item: Item; index: number; data: WrappedData }) {
  const tilt = (index % 2 ? 1 : -1) * (1.5 + (index % 3))
  return (
    <motion.div
      initial={{ opacity: 0, y: 80, rotate: tilt * 2 }}
      animate={{ opacity: 1, y: 0, rotate: tilt }}
      transition={{ delay: 0.6 + index * 0.12, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      className="w-[260px] shrink-0 md:w-[300px]"
    >
      {item.kind === 'photo' ? (
        <div className="bg-[#eadfc4] p-3 pb-12 shadow-[0_24px_50px_-12px_rgba(0,0,0,0.9)]">
          <div className="aspect-square overflow-hidden bg-ink-700">
            <MediaView item={item} cover />
          </div>
          <p className="mt-3 truncate text-center font-serif text-lg italic text-[#3a2d17]">{item.title ?? formatShort(item.created_at)}</p>
        </div>
      ) : item.kind === 'text' ? (
        <div className="parchment-sheet flex aspect-[4/5] flex-col justify-between p-6 text-left">
          <p className="line-clamp-[8] font-serif text-xl italic leading-snug">{item.body}</p>
          <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.2em] opacity-70">
            {authorName(data.members, item.author_id).split(' ')[0]} · {formatShort(item.created_at)}
          </p>
        </div>
      ) : item.kind === 'video' ? (
        <VideoCard item={item} />
      ) : item.kind === 'music' ? (
        <div className="panel flex aspect-square flex-col items-center justify-center gap-4 p-6 text-center">
          <MusicCover cover={item.meta?.cover} className="h-32 w-32 !rounded-full shadow-[0_0_40px_rgba(242,200,121,0.25)]" />
          <div className="min-w-0 max-w-full">
            <p className="truncate font-serif text-xl text-parchment">{item.title ?? 'Música'}</p>
            {item.meta?.artist && (
              <p className="truncate font-mono text-[10px] uppercase tracking-[0.2em] text-parchment-dim">{item.meta.artist}</p>
            )}
          </div>
        </div>
      ) : (
        <div className="panel grid aspect-square place-items-center p-6">
          <div className="flex flex-col items-center gap-3 text-gold">
            <KindGlyph kind={item.kind} className="h-14 w-14" />
            <p className="font-serif text-xl text-parchment">{item.title ?? 'Memória'}</p>
          </div>
        </div>
      )}
    </motion.div>
  )
}

function SceneTimeline({ data }: { data: WrappedData }) {
  const strip = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = strip.current
    if (!el) return
    const max = Math.max(0, el.scrollWidth - window.innerWidth + 96)
    const a = anime({
      targets: el,
      translateX: [0, -max],
      duration: 6800,
      delay: 1400,
      easing: 'easeInOutSine',
    })
    return () => a.pause()
  }, [])

  return (
    <div className="pointer-events-none flex h-full flex-col justify-center overflow-hidden py-20">
      <div className="mb-12 px-6 text-center">
        <motion.p {...rise(0.1)} className="eyebrow mb-4">
          Folheando
        </motion.p>
        <motion.h2 {...rise(0.3)} className="text-gold-gradient text-4xl md:text-6xl">
          As páginas viradas
        </motion.h2>
      </div>
      <div ref={strip} className="flex w-max items-center gap-8 px-12">
        {data.timeline.map((it, i) => (
          <TimelineCard key={it.id} item={it} index={i} data={data} />
        ))}
      </div>
    </div>
  )
}

function MemoryPanel({ label, item, data, delay }: { label: string; item: Item; data: WrappedData; delay: number }) {
  return (
    <motion.div {...rise(delay)} className="panel w-full max-w-md p-5 text-left">
      <p className="eyebrow mb-4">{label}</p>
      {item.kind === 'text' ? (
        <div className="parchment-sheet p-5">
          <p className="line-clamp-6 font-serif text-xl italic">{item.body}</p>
        </div>
      ) : (
        <div className="aspect-[4/3] overflow-hidden bg-ink-700">
          <MediaView item={item} cover />
        </div>
      )}
      <p className="mt-4 font-serif text-xl text-parchment">{authorName(data.members, item.author_id)}</p>
      <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-parchment-dim">{formatDate(item.created_at)}</p>
    </motion.div>
  )
}

function SceneMusic({ data }: { data: WrappedData }) {
  const tracks = data.items.filter((i) => i.kind === 'music').slice(0, 3)
  return (
    <SceneFrame>
      <motion.p {...rise(0.1)} className="eyebrow mb-4">
        A trilha do tomo
      </motion.p>
      <motion.h2 {...rise(0.3)} className="text-gold-gradient mb-14 text-4xl md:text-6xl">
        {plural(data.counts.music, 'música guardada', 'músicas guardadas')}
      </motion.h2>
      <div className="flex max-w-5xl flex-wrap items-start justify-center gap-x-12 gap-y-10">
        {tracks.map((t, i) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 60, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.8 + i * 0.25, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="flex w-56 flex-col items-center gap-4"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 9, repeat: Infinity, ease: 'linear' }}
              className="rounded-full p-1.5 shadow-[0_0_50px_rgba(242,200,121,0.3)]"
              style={{ background: 'radial-gradient(circle, #16131d 55%, #2c2638 100%)' }}
            >
              <MusicCover cover={t.meta?.cover} className="h-44 w-44 !rounded-full" />
            </motion.div>
            <div className="min-w-0 max-w-full">
              <p className="truncate font-serif text-2xl text-parchment">{t.title ?? 'Música'}</p>
              <p className="truncate font-mono text-[10px] uppercase tracking-[0.2em] text-parchment-dim">
                {[t.meta?.artist, `por ${authorName(data.members, t.author_id).split(' ')[0]}`].filter(Boolean).join(' · ')}
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </SceneFrame>
  )
}

function SceneFirstLast({ data }: { data: WrappedData }) {
  return (
    <SceneFrame>
      <motion.h2 {...rise(0.2)} className="text-gold-gradient mb-12 text-4xl md:text-6xl">
        Começo e fim
      </motion.h2>
      <div className="flex w-full max-w-4xl flex-col items-center justify-center gap-8 md:flex-row md:items-stretch">
        {data.first && <MemoryPanel label="A primeira memória" item={data.first} data={data} delay={0.7} />}
        {data.last && data.last.id !== data.first?.id && (
          <MemoryPanel label="A mais recente" item={data.last} data={data} delay={1.2} />
        )}
      </div>
    </SceneFrame>
  )
}

function SceneMessage({ data }: { data: WrappedData }) {
  const msg = data.featuredText
  return (
    <SceneFrame>
      <motion.p {...rise(0.1)} className="eyebrow mb-8">
        Uma voz do passado
      </motion.p>
      {msg ? (
        <>
          <p className="max-w-3xl font-serif text-3xl italic leading-snug text-parchment md:text-5xl">
            “<Typewriter text={msg.body ?? ''} speed={28} delay={900} />”
          </p>
          <motion.p {...rise(Math.min(7, 1.2 + (msg.body?.length ?? 0) * 0.028))} className="mt-10 font-serif text-2xl text-gold-light">
            — {authorName(data.members, msg.author_id)}, em {formatDate(msg.created_at)}
          </motion.p>
        </>
      ) : (
        <p className="max-w-2xl font-serif text-4xl italic text-parchment">Nem tudo precisa de palavras.</p>
      )}
    </SceneFrame>
  )
}

function SceneOutro({ data, onRestart, onExit, exitLabel }: { data: WrappedData; onRestart: () => void; onExit: () => void; exitLabel: string }) {
  const glass = useRef<HTMLDivElement>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const tween = gsap.to(glass.current, { rotation: 180, duration: 2.2, delay: 0.8, ease: 'power3.inOut' })
    return () => {
      tween.kill()
    }
  }, [])

  return (
    <SceneFrame>
      <div ref={glass} className="mb-10 h-48 w-32">
        <HourglassSVG progress={1} flowing={false} className="h-full w-full" />
      </div>
      <motion.h2 {...rise(0.4)} className="text-gold-gradient mb-4 text-4xl md:text-7xl">
        O tempo guardou.
      </motion.h2>
      <motion.p {...rise(1)} className="mb-12 font-serif text-3xl italic text-parchment-dim md:text-4xl">
        Agora é de vocês.
      </motion.p>
      <motion.div {...rise(1.6)} className="pointer-events-auto flex flex-col items-center gap-4 sm:flex-row">
        <Button
          onClick={async () => {
            setSaving(true)
            try {
              await downloadShareCard(data)
            } finally {
              setSaving(false)
            }
          }}
          disabled={saving}
        >
          {saving ? 'Gerando…' : 'Baixar cartão'}
        </Button>
        <Button variant="ghost" onClick={onRestart}>
          Rever
        </Button>
        <Button variant="ghost" onClick={onExit}>
          {exitLabel}
        </Button>
      </motion.div>
    </SceneFrame>
  )
}

/* -------------------------------- player -------------------------------- */

const BG = [
  'radial-gradient(ellipse at 50% 20%, #3a2a12 0%, #0b0a0f 70%)',
  'radial-gradient(ellipse at 20% 80%, #2a1228 0%, #0b0a0f 70%)',
  'radial-gradient(ellipse at 80% 30%, #12303a 0%, #0b0a0f 70%)',
  'radial-gradient(ellipse at 50% 60%, #3a1a14 0%, #0b0a0f 70%)',
  'radial-gradient(ellipse at 30% 30%, #1d2a1a 0%, #0b0a0f 70%)',
  'radial-gradient(ellipse at 50% 50%, #35240f 0%, #0b0a0f 70%)',
  'radial-gradient(ellipse at 50% 30%, #4a3414 0%, #0b0a0f 75%)',
  'radial-gradient(ellipse at 70% 70%, #2a1a3a 0%, #0b0a0f 70%)',
]

const sceneVariants: Variants = {
  initial: { opacity: 0, scale: 1.08, filter: 'blur(18px)', clipPath: 'circle(0% at 50% 50%)' },
  animate: {
    opacity: 1,
    scale: 1,
    filter: 'blur(0px)',
    clipPath: 'circle(150% at 50% 50%)',
    transition: { duration: 1.1, ease: [0.22, 1, 0.36, 1] },
  },
  exit: { opacity: 0, scale: 0.96, filter: 'blur(12px)', transition: { duration: 0.45 } },
}

interface SceneDef {
  key: string
  duration: number // 0 = não avança sozinha
  render: () => ReactNode
}

interface Props {
  data: WrappedData
  onExit: () => void
  exitLabel?: string
}

export default function WrappedPlayer({ data, onExit, exitLabel = 'Voltar ao tomo' }: Props) {
  const [index, setIndex] = useState(0)
  const [progress, setProgress] = useState(0)
  const [paused, setPaused] = useState(false)

  const scenes = useMemo<SceneDef[]>(() => {
    const list: SceneDef[] = [{ key: 'intro', duration: 7500, render: () => <SceneIntro data={data} /> }]
    if (data.members.length) list.push({ key: 'guardians', duration: 7500, render: () => <SceneGuardians data={data} /> })
    if (data.total) list.push({ key: 'numbers', duration: 8500, render: () => <SceneNumbers data={data} /> })
    if (data.timeline.length) list.push({ key: 'timeline', duration: 10500, render: () => <SceneTimeline data={data} /> })
    if (data.counts.music > 0) list.push({ key: 'music', duration: 8500, render: () => <SceneMusic data={data} /> })
    if (data.first) list.push({ key: 'firstlast', duration: 8000, render: () => <SceneFirstLast data={data} /> })
    list.push({ key: 'message', duration: 10000, render: () => <SceneMessage data={data} /> })
    list.push({
      key: 'outro',
      duration: 0,
      render: () => <SceneOutro data={data} onRestart={() => setIndex(0)} onExit={onExit} exitLabel={exitLabel} />,
    })
    return list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, exitLabel])

  const last = scenes.length - 1
  const scene = scenes[index]

  const go = useCallback(
    (delta: number) => {
      setIndex((i) => Math.min(last, Math.max(0, i + delta)))
    },
    [last],
  )

  // Som a cada troca de cena (o primeiro é o sino de abertura)
  const mounted = useRef(false)
  useEffect(() => {
    playSound(!mounted.current || index === 0 ? 'chime' : 'page')
    mounted.current = true
  }, [index])

  // Reinicia o relógio da cena
  const progressRef = useRef(0)
  useEffect(() => {
    progressRef.current = 0
    setProgress(0)
  }, [index])

  // Avanço automático. Dispara UMA vez por cena: antes o relógio continuava rodando depois de
  // chegar a 100% (e o updater do setState rodava 2x no StrictMode), então a demonstração
  // pulava várias cenas de uma vez e caía direto na última.
  useEffect(() => {
    if (paused || scene.duration === 0) return
    let raf = 0
    let prev = performance.now()
    let fired = false
    const tick = (t: number) => {
      const dt = Math.min(100, t - prev)
      prev = t
      if (!document.hidden && !fired) {
        progressRef.current = Math.min(1, progressRef.current + dt / scene.duration)
        setProgress(progressRef.current)
        if (progressRef.current >= 1) {
          fired = true
          go(1)
          return
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [index, paused, scene.duration, go])

  // Teclado
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault()
        go(1)
      } else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'Escape') onExit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, onExit])

  return (
    <div className="fixed inset-0 z-30 overflow-hidden bg-ink-900">
      {/* Fundo que muda de cor a cada cena */}
      <AnimatePresence>
        <motion.div
          key={`bg-${index}`}
          className="absolute inset-0"
          style={{ background: BG[index % BG.length] }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.3 }}
        />
      </AnimatePresence>

      {/* Ampulheta-marcador: pequena e visível, esvazia ao longo da retrospectiva
          (antes era uma ampulheta de 92vh a 7% de opacidade, que ninguém enxergava) */}
      <div
        className="pointer-events-none absolute bottom-5 left-5 z-30 flex items-center gap-3 md:bottom-7 md:left-7"
        aria-label={`Cena ${index + 1} de ${scenes.length}`}
      >
        <div className="h-16 w-10 drop-shadow-[0_0_14px_rgba(242,200,121,0.35)]">
          <HourglassSVG progress={index / Math.max(1, last)} glow={false} className="h-full w-full" />
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-parchment-dim">
          {index + 1} / {scenes.length}
        </span>
      </div>

      {/* Cena atual */}
      <AnimatePresence mode="wait">
        <motion.div
          key={scene.key}
          variants={sceneVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="absolute inset-0 z-20"
        >
          {scene.render()}
        </motion.div>
      </AnimatePresence>

      {/* Zonas de toque: esquerda volta, direita avança */}
      <button
        type="button"
        aria-label="Cena anterior"
        onClick={() => go(-1)}
        className="absolute inset-y-0 left-0 z-10 w-1/3 cursor-w-resize"
      />
      <button
        type="button"
        aria-label="Próxima cena"
        onClick={() => go(1)}
        className="absolute inset-y-0 right-0 z-10 w-2/3 cursor-e-resize"
      />

      {/* Barras de progresso (estilo stories) */}
      <div className="absolute inset-x-0 top-0 z-30 flex gap-1.5 px-4 pt-4">
        {scenes.map((s, i) => (
          <div key={s.key} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full bg-gradient-to-r from-gold to-gold-light"
              style={{ width: i < index ? '100%' : i === index ? `${progress * 100}%` : '0%' }}
            />
          </div>
        ))}
      </div>

      <div className="absolute right-4 top-9 z-30 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-parchment-dim transition hover:border-gold/60 hover:text-gold-light"
          aria-label={paused ? 'Continuar' : 'Pausar'}
        >
          {paused ? (
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          )}
        </button>
        <button
          type="button"
          onClick={onExit}
          className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-parchment-dim transition hover:border-gold/60 hover:text-gold-light"
          aria-label="Fechar"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </div>
  )
}

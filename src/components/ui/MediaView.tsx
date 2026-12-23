import { useRef, useState } from 'react'
import { useItemUrl } from '@/hooks/useItemUrl'
import { useLinkPreview } from '@/hooks/useLinkPreview'
import { KindGlyph } from '@/lib/emblems'
import { providerName } from '@/lib/music'
import type { Item } from '@/lib/types'
import MusicCard, { MusicCover } from '@/components/ui/MusicCard'

export function AudioPlayer({
  url,
  title,
  cover,
  subtitle,
}: {
  url: string | null
  title?: string | null
  /** Só para músicas: capa e artista (tags do arquivo). */
  cover?: string | null
  subtitle?: string | null
}) {
  const ref = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)

  const toggle = () => {
    const a = ref.current
    if (!a) return
    if (a.paused) void a.play()
    else a.pause()
  }

  return (
    <div className="flex items-center gap-4 rounded-sm border border-gold/25 bg-ink-800/80 p-4">
      {(cover || subtitle) && <MusicCover cover={cover} className="h-14 w-14" />}
      <button
        type="button"
        onClick={toggle}
        disabled={!url}
        className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-gold/50 text-gold-light transition hover:bg-gold/15 disabled:opacity-40"
        aria-label={playing ? 'Pausar' : 'Tocar'}
      >
        {playing ? (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
            <rect x="6" y="5" width="4" height="14" rx="1" />
            <rect x="14" y="5" width="4" height="14" rx="1" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate font-serif text-lg italic text-parchment">{title || 'Sem título'}</p>
        {subtitle && <p className="truncate font-mono text-[10px] uppercase tracking-[0.18em] text-parchment-dim">{subtitle}</p>}
        <div className="mt-2 flex h-6 items-end gap-[3px]" aria-hidden>
          {Array.from({ length: 36 }, (_, i) => (
            <span
              key={i}
              className="w-[3px] rounded-full bg-gold/70"
              style={{
                height: `${30 + ((i * 37) % 70)}%`,
                animation: playing ? `floaty ${0.6 + (i % 5) * 0.15}s ease-in-out ${i * 0.03}s infinite` : undefined,
                opacity: playing ? 1 : 0.5,
              }}
            />
          ))}
        </div>
      </div>
      {url && (
        <audio
          ref={ref}
          src={url}
          preload="none"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
        />
      )}
    </div>
  )
}

/** Música por link: cartão com capa e nome. Itens antigos (sem `meta`) buscam a prévia na hora. */
function ExternalMusic({ item, className }: { item: Item; className: string }) {
  const href = item.external_url as string
  const stored = item.meta
  const needsFetch = !stored?.cover && !stored?.artist
  const q = useLinkPreview(href, needsFetch)

  const live = q.data
  const cover = stored?.cover ?? live?.cover ?? null
  const provider = stored?.provider ?? live?.provider ?? providerName(href)
  const artist = stored?.artist ?? live?.artist ?? null
  const subtitle = [artist, provider].filter(Boolean).join(' · ')

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={`group block transition hover:[&>div]:border-gold/60 ${className}`}
    >
      <MusicCard
        title={item.title || live?.title || 'Música'}
        subtitle={subtitle || null}
        cover={cover}
        loading={needsFetch && q.isLoading}
        action={
          <span className="shrink-0 pr-1 font-mono text-[10px] uppercase tracking-[0.2em] text-gold-light transition group-hover:text-gold">
            Ouvir ↗
          </span>
        }
      />
    </a>
  )
}

interface Props {
  item: Item
  className?: string
  /** Para fotos: preencher o contêiner. */
  cover?: boolean
}

/** Renderiza qualquer tipo de memória (texto, foto, vídeo, áudio, música). */
export default function MediaView({ item, className = '', cover = false }: Props) {
  const { url, loading, error } = useItemUrl(item)

  if (item.kind === 'text') {
    return <p className={`whitespace-pre-wrap font-serif text-xl italic leading-relaxed ${className}`}>{item.body}</p>
  }

  if (loading) {
    return (
      <div className={`grid place-items-center bg-ink-700/60 ${className}`}>
        <span className="eyebrow animate-flicker">Desvendando…</span>
      </div>
    )
  }

  if (error) {
    return <div className={`grid place-items-center bg-ink-700/60 p-4 text-sm text-parchment-dim ${className}`}>Não foi possível abrir este arquivo.</div>
  }

  if (item.kind === 'photo') {
    return url ? (
      <img
        src={url}
        alt={item.title ?? 'Foto do tomo'}
        loading="lazy"
        className={`${cover ? 'h-full w-full object-cover' : 'max-h-[70vh] w-full object-contain'} ${className}`}
      />
    ) : null
  }

  if (item.kind === 'video') {
    return url ? (
      <video src={url} controls preload="metadata" className={`w-full bg-black ${className}`} />
    ) : (
      <div className={`grid place-items-center bg-ink-700/60 p-6 ${className}`}>
        <KindGlyph kind="video" className="h-10 w-10 text-gold/70" />
        <p className="mt-2 text-parchment-dim">{item.title}</p>
      </div>
    )
  }

  if (item.kind === 'music' && item.external_url && !item.storage_path) {
    return <ExternalMusic item={item} className={className} />
  }

  return (
    <AudioPlayer
      url={url}
      title={item.title}
      cover={item.kind === 'music' ? item.meta?.cover : null}
      subtitle={item.kind === 'music' ? item.meta?.artist : null}
    />
  )
}

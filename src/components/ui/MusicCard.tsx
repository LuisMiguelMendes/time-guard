import type { ReactNode } from 'react'
import { KindGlyph } from '@/lib/emblems'

/** Capa quadrada; sem imagem, mostra a nota musical sobre um fundo de capa de livro. */
export function MusicCover({ cover, className = 'h-16 w-16' }: { cover?: string | null; className?: string }) {
  return (
    <span
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-sm border border-gold/25 bg-gradient-to-br from-ink-500 to-ink-800 ${className}`}
    >
      {cover ? (
        <img src={cover} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
      ) : (
        <KindGlyph kind="music" className="h-1/2 w-1/2 text-gold/70" />
      )}
    </span>
  )
}

interface Props {
  title: string
  /** Artista · serviço. */
  subtitle?: string | null
  cover?: string | null
  /** Botão de tocar, "Ouvir ↗"… */
  action?: ReactNode
  loading?: boolean
  className?: string
}

/** Cartão de música no estilo dos players (Spotify etc.): capa, nome e quem toca. */
export default function MusicCard({ title, subtitle, cover, action, loading, className = '' }: Props) {
  return (
    <div className={`flex items-center gap-4 rounded-sm border border-gold/25 bg-ink-800/80 p-3 ${className}`}>
      {loading ? <span className="h-16 w-16 shrink-0 animate-pulse rounded-sm bg-ink-500/70" /> : <MusicCover cover={cover} />}
      <div className="min-w-0 flex-1">
        {loading ? (
          <>
            <span className="block h-4 w-3/4 animate-pulse rounded-sm bg-ink-500/70" />
            <span className="mt-2 block h-3 w-1/3 animate-pulse rounded-sm bg-ink-500/50" />
          </>
        ) : (
          <>
            <p className="truncate font-serif text-lg font-medium leading-tight text-parchment">{title}</p>
            {subtitle && (
              <p className="mt-1 truncate font-mono text-[10px] uppercase tracking-[0.18em] text-parchment-dim">{subtitle}</p>
            )}
          </>
        )}
      </div>
      {action}
    </div>
  )
}

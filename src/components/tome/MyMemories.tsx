import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { KindGlyph } from '@/lib/emblems'
import { formatShort, KIND_LABEL } from '@/lib/format'
import type { Item } from '@/lib/types'

interface Props {
  items: Item[]
  canDelete: boolean
  onDelete: (item: Item) => Promise<void>
}

export default function MyMemories({ items, canDelete, onDelete }: Props) {
  const [pending, setPending] = useState<string | null>(null)

  if (!items.length) {
    return (
      <p className="py-10 text-center font-serif text-xl italic text-parchment-deep">
        Você ainda não inscreveu nenhuma página.
      </p>
    )
  }

  return (
    <ul className="space-y-3">
      <AnimatePresence initial={false}>
        {items.map((it) => (
          <motion.li
            key={it.id}
            layout
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -40 }}
            className="flex items-center gap-4 rounded-sm border border-gold/15 bg-ink-800/70 p-4"
          >
            {it.kind === 'music' && it.meta?.cover ? (
              <img src={it.meta.cover} alt="" referrerPolicy="no-referrer" className="h-11 w-11 shrink-0 rounded-sm border border-gold/30 object-cover" />
            ) : (
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-gold/30 text-gold">
                <KindGlyph kind={it.kind} className="h-5 w-5" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-serif text-lg text-parchment">
                {it.title || (it.kind === 'text' ? it.body : KIND_LABEL[it.kind])}
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-parchment-deep">
                {KIND_LABEL[it.kind]}
                {it.kind === 'music' && it.meta?.artist ? ` · ${it.meta.artist}` : ''} · {formatShort(it.created_at)}
              </p>
            </div>
            {canDelete && (
              <button
                type="button"
                disabled={pending === it.id}
                onClick={async () => {
                  if (!window.confirm('Remover esta página do tomo?')) return
                  setPending(it.id)
                  try {
                    await onDelete(it)
                  } finally {
                    setPending(null)
                  }
                }}
                className="font-mono text-[10px] uppercase tracking-[0.2em] text-parchment-deep transition hover:text-[#e9a3a0] disabled:opacity-40"
              >
                Remover
              </button>
            )}
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  )
}

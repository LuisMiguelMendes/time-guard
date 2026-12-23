import { motion } from 'framer-motion'
import MediaView from '@/components/ui/MediaView'
import { formatShort, KIND_LABEL } from '@/lib/format'
import { authorAvatar, authorName } from '@/lib/wrapped'
import Avatar from '@/components/ui/Avatar'
import type { Item, Member } from '@/lib/types'

/** A estante de um tomo já aberto: todas as memórias de todos os Guardiões. */
export default function Library({ items, members }: { items: Item[]; members: Member[] }) {
  if (!items.length) {
    return <p className="py-16 text-center font-serif text-2xl italic text-parchment-deep">Este tomo foi aberto vazio. O tempo também guarda o silêncio.</p>
  }

  return (
    <div className="columns-1 gap-6 md:columns-2 lg:columns-3">
      {items.map((it, i) => (
        <motion.article
          key={it.id}
          initial={{ opacity: 0, y: 40, rotate: (i % 2 ? 1 : -1) * 1.2 }}
          whileInView={{ opacity: 1, y: 0, rotate: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="panel mb-6 break-inside-avoid overflow-hidden"
        >
          {it.kind === 'text' ? (
            <div className="parchment-sheet p-6">
              <MediaView item={it} className="text-[#2a2013]" />
            </div>
          ) : (
            <div className="p-3">
              <MediaView item={it} />
            </div>
          )}
          <footer className="flex items-center justify-between gap-3 border-t border-gold/15 px-4 py-3">
            <span className="flex min-w-0 items-center gap-2 text-parchment-dim">
              <Avatar name={authorName(members, it.author_id)} url={authorAvatar(members, it.author_id)} className="h-7 w-7 text-[10px]" />
              <span className="truncate font-serif text-base">{authorName(members, it.author_id)}</span>
            </span>
            <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.18em] text-parchment-deep">
              {KIND_LABEL[it.kind]} · {formatShort(it.created_at)}
            </span>
          </footer>
        </motion.article>
      ))}
    </div>
  )
}

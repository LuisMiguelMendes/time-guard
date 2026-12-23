import { useState } from 'react'
import { Button } from '@/components/ui/Button'

export default function InvitePanel({ code, title }: { code: string; title: string }) {
  const [copied, setCopied] = useState(false)
  const link = `${window.location.origin}/convite/${code}`

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      window.prompt('Copie o link do convite:', link)
    }
  }

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Convite para o tomo "${title}"`,
          text: `Venha guardar memórias comigo no tomo "${title}".`,
          url: link,
        })
        return
      } catch {
        /* cancelado */
      }
    }
    void copy()
  }

  return (
    <div className="panel p-6">
      <p className="eyebrow mb-3">Selo de convite</p>
      <p className="mb-4 font-serif text-lg text-parchment-dim">Quem tiver este link pode se tornar um Guardião deste tomo.</p>
      <div className="mb-4 break-all rounded-sm border border-gold/20 bg-ink-800/80 px-3 py-2 font-mono text-xs text-parchment-dim">{link}</div>
      <div className="flex gap-3">
        <Button variant="ghost" className="flex-1 !px-3 !py-3 !text-[11px]" onClick={copy}>
          {copied ? 'Copiado ✓' : 'Copiar link'}
        </Button>
        <Button className="flex-1 !px-3 !py-3 !text-[11px]" onClick={share}>
          Compartilhar
        </Button>
      </div>
    </div>
  )
}

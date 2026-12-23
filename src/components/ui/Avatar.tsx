import { useEffect, useState } from 'react'
import { initials } from '@/lib/format'

interface Props {
  name: string
  url?: string | null
  /** Classes de tamanho/forma, ex.: "h-10 w-10 text-sm". */
  className?: string
}

/** Foto de perfil redonda; sem foto (ou se ela falhar ao carregar) mostra as iniciais. */
export default function Avatar({ name, url, className = 'h-10 w-10 text-sm' }: Props) {
  const [broken, setBroken] = useState(false)
  useEffect(() => setBroken(false), [url])

  return (
    <span
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full border border-gold/40 bg-gold/10 font-display text-gold-light ${className}`}
    >
      {url && !broken ? (
        <img
          src={url}
          alt={`Foto de ${name}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        initials(name)
      )}
    </span>
  )
}

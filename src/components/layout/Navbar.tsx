import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useApp, useQuality } from '@/store/useApp'
import { startAmbient, stopAmbient } from '@/lib/audio'
import { isSupabaseConfigured } from '@/lib/supabase'
import HourglassSVG from '@/components/visual/HourglassSVG'
import Avatar from '@/components/ui/Avatar'

function Logo() {
  return (
    <Link to="/" className="group flex items-center gap-3" aria-label="Time Guard — início">
      <span className="block h-9 w-6 transition-transform duration-700 group-hover:rotate-180">
        <HourglassSVG progress={0.4} glow={false} flowing={false} className="h-full w-full" />
      </span>
      <span className="font-display text-[15px] font-semibold uppercase tracking-[0.32em] text-gold-light">
        Time Guard
      </span>
    </Link>
  )
}

function Toggle({
  on,
  onClick,
  label,
  children,
}: {
  on: boolean
  onClick: () => void
  label: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      title={label}
      className={`flex h-9 items-center gap-2 rounded-sm border px-3 font-mono text-[10px] uppercase tracking-[0.2em] transition ${
        on ? 'border-gold/60 text-gold-light' : 'border-white/10 text-parchment-deep hover:border-gold/30'
      }`}
    >
      {children}
    </button>
  )
}

/** Avatar + nome: abre o menu da conta (perfil, tomos, sair). Também é a navegação no celular. */
function UserMenu() {
  const { signOut, displayName, avatarUrl } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const item =
    'flex w-full items-center px-4 py-3 text-left font-mono text-[11px] uppercase tracking-[0.22em] text-parchment-dim transition hover:bg-gold/10 hover:text-gold-light'

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-9 items-center gap-2 rounded-full border border-white/10 py-0.5 pl-0.5 pr-3 transition hover:border-gold/40"
        title={displayName}
      >
        <Avatar name={displayName} url={avatarUrl} className="h-8 w-8 text-[11px]" />
        <span className="hidden max-w-[110px] truncate font-serif text-base text-parchment sm:block">{displayName.split(' ')[0]}</span>
      </button>

      {open && (
        <div role="menu" className="panel absolute right-0 top-11 z-50 w-56 overflow-hidden !backdrop-blur-xl">
          <div className="border-b border-gold/15 px-4 py-3">
            <p className="truncate font-serif text-lg text-parchment">{displayName}</p>
          </div>
          <Link role="menuitem" to="/perfil" className={item} onClick={() => setOpen(false)}>
            Meu perfil
          </Link>
          <Link role="menuitem" to="/estante" className={item} onClick={() => setOpen(false)}>
            Meus tomos
          </Link>
          <Link role="menuitem" to="/forjar" className={item} onClick={() => setOpen(false)}>
            Forjar tomo
          </Link>
          <Link role="menuitem" to="/demo/wrapped" className={`${item} md:hidden`} onClick={() => setOpen(false)}>
            Demonstração
          </Link>
          <button
            role="menuitem"
            type="button"
            className={`${item} border-t border-gold/15`}
            onClick={async () => {
              setOpen(false)
              await signOut()
              navigate('/')
            }}
          >
            Sair
          </button>
        </div>
      )}
    </div>
  )
}

export default function Navbar() {
  const { user } = useAuth()
  const quality = useQuality()
  const soundOn = useApp((s) => s.soundOn)
  const toggleSound = useApp((s) => s.toggleSound)
  const setQualityPref = useApp((s) => s.setQualityPref)

  useEffect(() => {
    if (soundOn) startAmbient()
    else stopAmbient()
    return () => stopAmbient()
  }, [soundOn])

  const link = ({ isActive }: { isActive: boolean }) =>
    `font-mono text-[11px] uppercase tracking-[0.28em] transition ${
      isActive ? 'text-gold-light' : 'text-parchment-dim hover:text-gold-light'
    }`

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-gold/10 bg-gradient-to-b from-ink/90 to-ink/40 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5">
        <Logo />

        <nav className="hidden items-center gap-8 md:flex">
          {user && (
            <>
              <NavLink to="/estante" className={link}>
                Estante
              </NavLink>
              <NavLink to="/forjar" className={link}>
                Forjar tomo
              </NavLink>
            </>
          )}
          <NavLink to="/demo/wrapped" className={link}>
            Demonstração
          </NavLink>
        </nav>

        <div className="flex items-center gap-2">
          <Toggle on={soundOn} onClick={toggleSound} label="Som ambiente e efeitos">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M4 9v6h4l5 4V5L8 9z" />
              {soundOn ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" /> : <path d="M17 9l5 6M22 9l-5 6" />}
            </svg>
            <span className="hidden sm:inline">Som</span>
          </Toggle>

          <Toggle
            on={quality === 'high'}
            onClick={() => setQualityPref(quality === 'high' ? 'low' : 'high')}
            label="Alterna entre o modo cinematográfico (3D) e o modo leve"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z M12 12l8-4.5M12 12v9M12 12L4 7.5" />
            </svg>
            <span className="hidden sm:inline">{quality === 'high' ? 'Cinema' : 'Leve'}</span>
          </Toggle>

          {user ? (
            <UserMenu />
          ) : (
            isSupabaseConfigured && (
              <Link
                to="/entrar"
                className="flex h-9 items-center rounded-sm border border-gold/50 px-4 font-mono text-[10px] uppercase tracking-[0.22em] text-gold-light transition hover:bg-gold/10"
              >
                Entrar
              </Link>
            )
          )}
        </div>
      </div>
    </header>
  )
}

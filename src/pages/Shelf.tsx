import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'
import { deleteCapsule, friendlyError, listCapsules } from '@/lib/api'
import { capsulePhase } from '@/lib/format'
import type { Capsule } from '@/lib/types'
import TomeCard from '@/components/TomeCard'
import { Button, ButtonLink } from '@/components/ui/Button'
import Ornament from '@/components/ui/Ornament'
import HourglassSVG from '@/components/visual/HourglassSVG'
import LoadingHourglass from '@/components/visual/LoadingHourglass'

type Filter = 'all' | 'mine' | 'guest'

export default function Shelf() {
  const { displayName, user } = useAuth()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [code, setCode] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const { data, isLoading, error } = useQuery({ queryKey: ['capsules'], queryFn: listCapsules })

  const mineCount = (data ?? []).filter((c) => c.owner_id === user?.id).length
  const guestCount = (data ?? []).length - mineCount

  const sorted = useMemo(() => {
    const now = Date.now()
    const rank = { unlocked: 0, writing: 1, sealed: 2 } as const
    const visible = (data ?? []).filter((c) =>
      filter === 'all' ? true : filter === 'mine' ? c.owner_id === user?.id : c.owner_id !== user?.id,
    )
    return visible.sort((a, b) => {
      const ra = rank[capsulePhase(a, now)]
      const rb = rank[capsulePhase(b, now)]
      if (ra !== rb) return ra - rb
      return new Date(a.unlock_at).getTime() - new Date(b.unlock_at).getTime()
    })
  }, [data, filter, user?.id])

  const remove = async (c: Capsule) => {
    const opened = capsulePhase(c) === 'unlocked'
    const ok = window.confirm(
      opened
        ? `"${c.title}" já foi aberto. Apagar agora remove todas as memórias de todos os Guardiões, para sempre. Continuar?`
        : `Apagar "${c.title}"? As memórias de todos os Guardiões serão perdidas e o convite deixará de funcionar. Isso não pode ser desfeito.`,
    )
    if (!ok) return
    setDeletingId(c.id)
    setDeleteError(null)
    try {
      await deleteCapsule(c)
      await qc.invalidateQueries({ queryKey: ['capsules'] })
    } catch (e) {
      setDeleteError(friendlyError(e))
    } finally {
      setDeletingId(null)
    }
  }

  const join = (e: FormEvent) => {
    e.preventDefault()
    const clean = code.trim().split('/').filter(Boolean).pop()
    if (clean) navigate(`/convite/${clean}`)
  }

  return (
    <div className="mx-auto max-w-7xl px-5 pb-32 pt-14">
      <header className="mb-16 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow mb-3">Sua estante</p>
          <h1 className="text-gold-gradient text-4xl md:text-6xl">Olá, {displayName}</h1>
          <p className="mt-4 max-w-xl font-serif text-xl text-parchment-dim">
            Cada tomo guarda um pedaço do tempo. Os que já podem ser abertos aparecem primeiro.
          </p>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <form onSubmit={join} className="flex">
            <input
              className="field !rounded-r-none !py-2.5 text-base sm:w-52"
              placeholder="Código do convite"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              aria-label="Código do convite"
            />
            <button className="rounded-r-sm border border-l-0 border-gold/40 px-4 font-mono text-[10px] uppercase tracking-[0.2em] text-gold-light transition hover:bg-gold/10">
              Entrar
            </button>
          </form>
          <ButtonLink to="/forjar">Forjar tomo</ButtonLink>
        </div>
      </header>

      <Ornament className="mb-16" />

      {isLoading && <LoadingHourglass label="Procurando seus tomos…" />}

      {error && (
        <div className="panel mx-auto max-w-lg p-8 text-center">
          <p className="mb-4 text-lg text-[#e9a3a0]">Não foi possível abrir a estante.</p>
          <p className="text-parchment-dim">{(error as Error).message}</p>
        </div>
      )}

      {deleteError && <p className="mb-8 text-center text-base text-[#e9a3a0]">{deleteError}</p>}

      {!isLoading && !error && (data ?? []).length > 0 && (
        <div role="tablist" aria-label="Filtrar tomos" className="mb-12 flex flex-wrap justify-center gap-3">
          {(
            [
              ['all', 'Todos', (data ?? []).length],
              ['mine', 'Forjados por mim', mineCount],
              ['guest', 'Convidado', guestCount],
            ] as [Filter, string, number][]
          ).map(([key, label, n]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              onClick={() => setFilter(key)}
              className={`rounded-sm border px-4 py-2 font-mono text-[10px] uppercase tracking-[0.22em] transition ${
                filter === key ? 'border-gold bg-gold/10 text-gold-light' : 'border-white/10 text-parchment-dim hover:border-gold/40'
              }`}
            >
              {label} · {n}
            </button>
          ))}
        </div>
      )}

      {!isLoading && !error && (data ?? []).length > 0 && sorted.length === 0 && (
        <p className="py-10 text-center font-serif text-2xl italic text-parchment-deep">
          {filter === 'mine' ? 'Você ainda não forjou nenhum tomo.' : 'Você ainda não foi convidado para nenhum tomo.'}
        </p>
      )}

      {!isLoading && !error && (data ?? []).length === 0 && (
        <div className="panel mx-auto max-w-xl p-10 text-center">
          <div className="mx-auto mb-6 h-36 w-24 opacity-90">
            <HourglassSVG progress={0.05} className="h-full w-full" />
          </div>
          <h2 className="mb-3 text-2xl text-parchment">A estante está vazia</h2>
          <p className="mb-8 font-serif text-xl text-parchment-dim">
            Forje seu primeiro tomo e convide quem você quer reencontrar no futuro.
          </p>
          <ButtonLink to="/forjar">Forjar meu primeiro tomo</ButtonLink>
        </div>
      )}

      {sorted.length > 0 && (
        <div className="grid grid-cols-1 gap-x-10 gap-y-20 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {sorted.map((c, i) => (
            <TomeCard
              key={c.id}
              capsule={c}
              index={i}
              mine={c.owner_id === user?.id}
              onDelete={c.owner_id === user?.id ? () => void remove(c) : undefined}
              deleting={deletingId === c.id}
            />
          ))}
        </div>
      )}

      {sorted.length > 0 && (
        <div className="mt-24 text-center">
          <Button variant="ghost" onClick={() => navigate('/forjar')}>
            Forjar outro tomo
          </Button>
        </div>
      )}
    </div>
  )
}

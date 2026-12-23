import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import { useAuth } from '@/hooks/useAuth'
import { useNow } from '@/hooks/useNow'
import { useQuality } from '@/store/useApp'
import {
  deleteCapsule,
  deleteItem,
  friendlyError,
  getCapsule,
  getMembers,
  getStats,
  listItems,
  sealCapsule,
} from '@/lib/api'
import { capsulePhase, elapsedProgress, formatDateTime, openedKey, plural } from '@/lib/format'
import { LIMITS } from '@/lib/media'
import { playSound } from '@/lib/audio'
import type { Item } from '@/lib/types'
import { Button, ButtonLink } from '@/components/ui/Button'
import Countdown from '@/components/ui/Countdown'
import Ornament from '@/components/ui/Ornament'
import Avatar from '@/components/ui/Avatar'
import HourglassSVG from '@/components/visual/HourglassSVG'
import LoadingHourglass from '@/components/visual/LoadingHourglass'
import RuneRing from '@/components/visual/RuneRing'
import WaxSeal from '@/components/visual/WaxSeal'
import InvitePanel from '@/components/tome/InvitePanel'
import MemoryComposer from '@/components/tome/MemoryComposer'
import MyMemories from '@/components/tome/MyMemories'
import Library from '@/components/tome/Library'

const HourglassStage = lazy(() => import('@/scene/HourglassStage'))

export default function Tome() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const qc = useQueryClient()
  const quality = useQuality()
  const now = useNow(1000)

  const capsuleQ = useQuery({ queryKey: ['capsule', id], queryFn: () => getCapsule(id), enabled: Boolean(id) })
  const membersQ = useQuery({ queryKey: ['members', id], queryFn: () => getMembers(id), enabled: Boolean(id) })
  const statsQ = useQuery({ queryKey: ['stats', id], queryFn: () => getStats(id), enabled: Boolean(id) })
  const itemsQ = useQuery({ queryKey: ['items', id], queryFn: () => listItems(id), enabled: Boolean(id) })

  const capsule = capsuleQ.data
  const phase = capsule ? capsulePhase(capsule, now) : null

  const [forgedBanner, setForgedBanner] = useState(Boolean((location.state as { forged?: boolean } | null)?.forged))
  const [sealing, setSealing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Ao mudar de fase (escrita → lacrado → aberto) recarrega tudo
  const lastPhase = useRef(phase)
  useEffect(() => {
    if (phase && lastPhase.current && phase !== lastPhase.current) {
      void qc.invalidateQueries({ queryKey: ['items', id] })
      void qc.invalidateQueries({ queryKey: ['stats', id] })
      if (phase === 'unlocked') playSound('chime')
    }
    lastPhase.current = phase
  }, [phase, id, qc])

  useEffect(() => {
    if (!forgedBanner) return
    const t = window.setTimeout(() => setForgedBanner(false), 4200)
    return () => window.clearTimeout(t)
  }, [forgedBanner])

  if (capsuleQ.isLoading) return <LoadingHourglass label="Abrindo o tomo…" />

  if (capsuleQ.isError || !capsule || !phase) {
    return (
      <div className="mx-auto max-w-lg px-5 py-32 text-center">
        <h1 className="mb-4 text-3xl text-parchment">Tomo não encontrado</h1>
        <p className="mb-8 font-serif text-xl text-parchment-dim">
          Ele não existe, ou você ainda não é um Guardião dele.
        </p>
        <ButtonLink to="/estante">Voltar à estante</ButtonLink>
      </div>
    )
  }

  const members = membersQ.data ?? []
  const items = itemsQ.data ?? []
  const stats = statsQ.data
  const isOwner = capsule.owner_id === user?.id
  const myItems = items.filter((i) => i.author_id === user?.id)
  const progress = elapsedProgress(capsule, now)
  const opened = typeof window !== 'undefined' && localStorage.getItem(openedKey(capsule.id)) === '1'

  const refreshItems = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['items', id] }),
      qc.invalidateQueries({ queryKey: ['stats', id] }),
    ])
  }

  const remove = async (item: Item) => {
    await deleteItem(item)
    await refreshItems()
  }

  const sealNow = async () => {
    if (!window.confirm('Lacrar agora? Ninguém poderá inscrever novas memórias.')) return
    setSealing(true)
    setError(null)
    try {
      await sealCapsule(capsule.id)
      playSound('seal')
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['capsule', id] }),
        qc.invalidateQueries({ queryKey: ['capsules'] }),
      ])
    } catch (e) {
      setError(friendlyError(e))
    } finally {
      setSealing(false)
    }
  }

  const deleteTome = async () => {
    const ok = window.confirm(
      phase === 'unlocked'
        ? `"${capsule.title}" já foi aberto. Apagar agora remove todas as memórias de todos os Guardiões, para sempre. Continuar?`
        : `Apagar "${capsule.title}"? As memórias de todos os Guardiões serão perdidas e o convite deixará de funcionar. Isso não pode ser desfeito.`,
    )
    if (!ok) return
    setDeleting(true)
    setError(null)
    try {
      await deleteCapsule(capsule)
      qc.removeQueries({ queryKey: ['capsule', id] })
      await qc.invalidateQueries({ queryKey: ['capsules'] })
      navigate('/estante', { replace: true })
    } catch (e) {
      setError(friendlyError(e))
      setDeleting(false)
    }
  }

  const phaseLabel = { writing: 'Aceitando memórias', sealed: 'Lacrado', unlocked: 'Pronto para abrir' }[phase]

  return (
    <div className="mx-auto max-w-6xl px-5 pb-32 pt-12">
      {/* Aviso de tomo recém-forjado */}
      <AnimatePresence>
        {forgedBanner && (
          <motion.div
            initial={{ opacity: 0, y: -30, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            className="panel fixed left-1/2 top-24 z-40 flex -translate-x-1/2 items-center gap-4 px-6 py-4"
          >
            <WaxSeal size={44} stamp />
            <p className="font-serif text-xl text-parchment">Tomo forjado. Convide seus Guardiões.</p>
          </motion.div>
        )}
      </AnimatePresence>

      <Link to="/estante" className="eyebrow mb-8 inline-block transition hover:text-gold-light">
        ← Estante
      </Link>

      {/* Cabeçalho + ampulheta */}
      <header className="relative mb-16 text-center">
        <div className="relative mx-auto h-[360px] max-w-md md:h-[420px]">
          <RuneRing className="absolute left-1/2 top-1/2 h-[520px] w-[520px] max-w-none -translate-x-1/2 -translate-y-1/2 opacity-40" />
          <div
            className="absolute inset-0"
            style={{
              WebkitMaskImage: 'radial-gradient(ellipse at center, #000 40%, transparent 72%)',
              maskImage: 'radial-gradient(ellipse at center, #000 40%, transparent 72%)',
            }}
          >
            {quality === 'high' ? (
              <Suspense fallback={null}>
                <HourglassStage progress={progress} />
              </Suspense>
            ) : (
              <div className="grid h-full place-items-center">
                <HourglassSVG progress={progress} className="h-[300px] w-auto animate-floaty" />
              </div>
            )}
          </div>
        </div>

        <p className="eyebrow mb-3 mt-2">{phaseLabel}</p>
        <h1 className="text-gold-gradient mb-4 text-4xl md:text-6xl">{capsule.title}</h1>
        {capsule.description && (
          <p className="mx-auto max-w-2xl font-serif text-2xl italic text-parchment-dim">“{capsule.description}”</p>
        )}
      </header>

      {error && <p className="mb-6 text-center text-base text-[#e9a3a0]">{error}</p>}

      {/* FASE: ESCRITA */}
      {phase === 'writing' && (
        <div className="grid items-start gap-10 lg:grid-cols-[1fr_340px]">
          <div className="space-y-10">
            {user && (
              <MemoryComposer
                capsuleId={capsule.id}
                userId={user.id}
                remaining={LIMITS.perPerson - myItems.length}
                onAdded={refreshItems}
              />
            )}
            <section>
              <h2 className="mb-5 text-xl text-parchment">Suas páginas ({myItems.length})</h2>
              <MyMemories items={myItems} canDelete onDelete={remove} />
              <p className="mt-6 font-serif text-lg italic text-parchment-deep">
                Só você vê estas páginas. As dos outros Guardiões permanecem ocultas até a abertura.
              </p>
            </section>
          </div>

          <aside className="space-y-6 lg:sticky lg:top-24">
            <div className="panel p-6 text-center">
              <p className="eyebrow mb-4">O lacre se fecha em</p>
              <Countdown target={capsule.seal_at} />
              <p className="mt-5 font-serif text-lg text-parchment-dim">
                Abertura: <span className="text-gold-light">{formatDateTime(capsule.unlock_at)}</span>
              </p>
              {isOwner && (
                <Button variant="ghost" className="mt-6 w-full !text-[11px]" onClick={sealNow} disabled={sealing}>
                  {sealing ? 'Lacrando…' : 'Lacrar agora'}
                </Button>
              )}
            </div>
            <InvitePanel code={capsule.invite_code} title={capsule.title} />
            <MembersPanel members={members} ownerId={capsule.owner_id} />
          </aside>
        </div>
      )}

      {/* FASE: LACRADO */}
      {phase === 'sealed' && (
        <div className="mx-auto max-w-3xl space-y-14">
          <div className="text-center">
            <p className="eyebrow mb-5">O selo se quebra em</p>
            <Countdown target={capsule.unlock_at} />
            <p className="mt-6 font-serif text-xl text-parchment-dim">{formatDateTime(capsule.unlock_at)}</p>
          </div>

          <Ornament />

          <div className="text-center">
            <p className="mb-8 font-serif text-2xl text-parchment">
              {stats
                ? `${plural(stats.item_count, 'memória lacrada', 'memórias lacradas')} por ${plural(stats.member_count, 'Guardião', 'Guardiões')}.`
                : 'As memórias estão lacradas.'}
            </p>
            <div className="mx-auto flex max-w-xl flex-wrap justify-center gap-3">
              {Array.from({ length: Math.min(stats?.item_count ?? 0, 24) }, (_, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.4 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.04, type: 'spring', stiffness: 220, damping: 14 }}
                  className="panel grid h-20 w-14 place-items-center"
                  style={{ transform: `rotate(${((i * 53) % 9) - 4}deg)` }}
                >
                  <WaxSeal size={34} />
                </motion.div>
              ))}
            </div>
            <p className="mt-8 font-serif text-lg italic text-parchment-deep">
              Nem você, nem ninguém, pode espiar. É assim que a surpresa se mantém.
            </p>
          </div>

          {myItems.length > 0 && (
            <section>
              <h2 className="mb-5 text-xl text-parchment">Suas páginas ({myItems.length})</h2>
              <MyMemories items={myItems} canDelete={false} onDelete={remove} />
            </section>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            <InvitePanel code={capsule.invite_code} title={capsule.title} />
            <MembersPanel members={members} ownerId={capsule.owner_id} />
          </div>
        </div>
      )}

      {/* FASE: ABERTO */}
      {phase === 'unlocked' && (
        <div>
          {!opened ? (
            <div className="mx-auto max-w-xl text-center">
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="mx-auto mb-8 w-fit"
              >
                <WaxSeal size={150} />
              </motion.div>
              <h2 className="text-gold-gradient mb-4 text-3xl md:text-4xl">O tempo chegou</h2>
              <p className="mb-10 font-serif text-2xl text-parchment-dim">
                {plural(items.length || stats?.item_count || 0, 'memória espera', 'memórias esperam')} por você e pelos{' '}
                outros Guardiões. Quando estiver pronto, quebre o selo.
              </p>
              <Button onClick={() => navigate(`/tomo/${capsule.id}/abertura`)}>Quebrar o selo</Button>
            </div>
          ) : (
            <div className="space-y-12">
              <div className="flex flex-col items-center gap-5 text-center">
                <p className="font-serif text-2xl text-parchment-dim">O selo foi quebrado. Todas as memórias estão à luz.</p>
                <ButtonLink to={`/tomo/${capsule.id}/retrospectiva`}>Rever a retrospectiva</ButtonLink>
              </div>
              <Ornament />
              <Library items={items} members={members} />
            </div>
          )}
        </div>
      )}

      {isOwner && (
        <div className="mt-28 border-t border-white/10 pt-10 text-center">
          <Button variant="danger" className="!text-[11px]" onClick={deleteTome} disabled={deleting}>
            {deleting ? 'Apagando…' : 'Apagar este tomo'}
          </Button>
          <p className="mx-auto mt-4 max-w-md font-serif text-lg italic text-parchment-deep">
            Só o forjador pode apagar. As memórias de todos os Guardiões são removidas para sempre.
          </p>
        </div>
      )}
    </div>
  )
}

function MembersPanel({
  members,
  ownerId,
}: {
  members: { user_id: string; profile: { display_name: string; avatar_url: string | null } | null }[]
  ownerId: string
}) {
  return (
    <div className="panel p-6">
      <p className="eyebrow mb-4">Guardiões ({members.length})</p>
      <ul className="space-y-3">
        {members.map((m) => {
          const name = m.profile?.display_name ?? 'Guardião'
          return (
            <li key={m.user_id} className="flex items-center gap-3">
              <Avatar name={name} url={m.profile?.avatar_url} className="h-10 w-10 text-sm" />
              <span className="font-serif text-lg text-parchment">{name}</span>
              {m.user_id === ownerId && (
                <span className="ml-auto font-mono text-[9px] uppercase tracking-[0.2em] text-gold/70">Forjador</span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

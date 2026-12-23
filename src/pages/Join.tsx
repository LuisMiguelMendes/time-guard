import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'
import { friendlyError, getPreview, joinCapsule } from '@/lib/api'
import { formatDateTime, humanSpan, plural } from '@/lib/format'
import { playSound } from '@/lib/audio'
import { isSupabaseConfigured } from '@/lib/supabase'
import { TomeCover } from '@/components/TomeCard'
import { Button, ButtonLink } from '@/components/ui/Button'
import LoadingHourglass from '@/components/visual/LoadingHourglass'

export default function Join() {
  const { code = '' } = useParams()
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const qc = useQueryClient()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['preview', code],
    queryFn: () => getPreview(code),
    enabled: isSupabaseConfigured && Boolean(code),
  })

  if (!isSupabaseConfigured) {
    return (
      <div className="mx-auto max-w-lg px-5 py-32 text-center font-serif text-xl text-parchment-dim">
        O Supabase ainda não foi configurado neste ambiente.
      </div>
    )
  }
  if (isLoading || loading) return <LoadingHourglass label="Lendo o selo do convite…" />

  if (!data) {
    return (
      <div className="mx-auto max-w-lg px-5 py-32 text-center">
        <h1 className="mb-4 text-3xl text-parchment">Convite inválido</h1>
        <p className="mb-8 font-serif text-xl text-parchment-dim">Este selo não corresponde a nenhum tomo.</p>
        <ButtonLink to="/">Voltar ao início</ButtonLink>
      </div>
    )
  }

  const opened = new Date(data.unlock_at).getTime() <= Date.now()

  const accept = async () => {
    setBusy(true)
    setError(null)
    try {
      const id = await joinCapsule(code)
      playSound('seal')
      await qc.invalidateQueries({ queryKey: ['capsules'] })
      navigate(`/tomo/${id}`, { replace: true })
    } catch (e) {
      setError(friendlyError(e))
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-5xl items-center gap-14 px-5 py-16 md:grid-cols-2">
      <TomeCover title={data.title} emblem={data.emblem} cover={data.cover} sealed={false} />

      <div className="text-center md:text-left">
        <p className="eyebrow mb-4">Você foi convocado</p>
        <h1 className="text-gold-gradient mb-5 text-4xl">{data.title}</h1>
        <p className="mb-6 font-serif text-xl text-parchment-dim">
          {data.owner_name ?? 'Um Guardião'} convida você a guardar memórias neste tomo, que se abre em{' '}
          <span className="text-gold-light">{formatDateTime(data.unlock_at)}</span>
          {opened ? '' : ` (daqui a ${humanSpan(new Date(data.unlock_at).getTime() - Date.now())})`}.
        </p>
        {data.description && <p className="mb-6 font-serif text-xl italic text-parchment-deep">“{data.description}”</p>}
        <p className="mb-8 font-mono text-[11px] uppercase tracking-[0.25em] text-parchment-deep">
          {plural(Number(data.member_count), 'Guardião', 'Guardiões')} até agora
        </p>

        {error && <p className="mb-5 text-base text-[#e9a3a0]">{error}</p>}

        {opened ? (
          <p className="font-serif text-xl text-parchment-dim">Este tomo já foi aberto e não aceita novos Guardiões.</p>
        ) : user ? (
          <Button onClick={accept} disabled={busy}>
            {busy ? 'Aceitando…' : 'Aceitar o convite'}
          </Button>
        ) : (
          <div className="space-y-4">
            <ButtonLink to="/entrar" state={{ from: location.pathname }}>
              Entrar para aceitar
            </ButtonLink>
            <p className="text-base text-parchment-deep">
              Ainda sem conta? É grátis: <Link to="/entrar" state={{ from: location.pathname }} className="text-gold-light underline underline-offset-4">crie a sua</Link>.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'
import { friendlyError, listCapsules, removeAvatarFiles, uploadAvatar } from '@/lib/api'
import { capsulePhase } from '@/lib/format'
import { Button, ButtonLink } from '@/components/ui/Button'
import Avatar from '@/components/ui/Avatar'
import Ornament from '@/components/ui/Ornament'

const NAME_MAX = 40

/** Perfil do Guardião: foto e nome, como em qualquer rede social. */
export default function Profile() {
  const { user, displayName, avatarUrl, updateProfile } = useAuth()
  const qc = useQueryClient()
  const fileInput = useRef<HTMLInputElement>(null)

  const [name, setName] = useState(displayName)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [removePhoto, setRemovePhoto] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const capsulesQ = useQuery({ queryKey: ['capsules'], queryFn: listCapsules })

  const localPreview = useMemo(() => (pendingFile ? URL.createObjectURL(pendingFile) : null), [pendingFile])
  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview)
    }
  }, [localPreview])

  useEffect(() => {
    if (!saved) return
    const t = window.setTimeout(() => setSaved(false), 3200)
    return () => window.clearTimeout(t)
  }, [saved])

  const shownPhoto = localPreview ?? (removePhoto ? null : avatarUrl)
  const trimmed = name.trim()
  const dirty = trimmed !== displayName || Boolean(pendingFile) || removePhoto

  const forged = (capsulesQ.data ?? []).filter((c) => c.owner_id === user?.id).length
  const guarding = (capsulesQ.data ?? []).length
  const ready = (capsulesQ.data ?? []).filter((c) => capsulePhase(c) === 'unlocked').length

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!f.type.startsWith('image/')) return setError('Escolha um arquivo de imagem.')
    if (f.size > 10 * 1024 * 1024) return setError('A foto passa de 10 MB.')
    setError(null)
    setRemovePhoto(false)
    setPendingFile(f)
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    if (!trimmed) return setError('Diga como os outros Guardiões devem te chamar.')
    setBusy(true)
    setError(null)
    try {
      let nextUrl: string | null = avatarUrl
      if (pendingFile) nextUrl = await uploadAvatar(user.id, pendingFile)
      else if (removePhoto) {
        nextUrl = null
        await removeAvatarFiles(user.id).catch(() => undefined)
      }
      await updateProfile({ name: trimmed, avatarUrl: nextUrl })
      setPendingFile(null)
      setRemovePhoto(false)
      setSaved(true)
      // quem divide tomo com você passa a ver o nome e a foto novos
      void qc.invalidateQueries({ queryKey: ['members'] })
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-5 pb-32 pt-14">
      <header className="mb-12 text-center">
        <p className="eyebrow mb-3">Seu perfil</p>
        <h1 className="text-gold-gradient text-4xl md:text-5xl">Perfil do Guardião</h1>
        <p className="mx-auto mt-4 max-w-xl font-serif text-xl text-parchment-dim">
          É assim que os outros Guardiões te veem nos tomos que vocês dividem.
        </p>
      </header>

      <form onSubmit={save} className="panel p-6 md:p-10">
        <div className="flex flex-col items-center gap-8 md:flex-row md:items-start">
          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="group relative rounded-full"
              aria-label="Trocar foto de perfil"
            >
              <Avatar name={trimmed || displayName} url={shownPhoto} className="h-36 w-36 !border-2 text-5xl" />
              <span className="absolute inset-0 grid place-items-center rounded-full bg-ink-900/70 font-mono text-[10px] uppercase tracking-[0.2em] text-gold-light opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                Trocar foto
              </span>
            </button>
            <input ref={fileInput} type="file" accept="image/*" className="sr-only" onChange={pick} />
            <div className="flex gap-4 font-mono text-[10px] uppercase tracking-[0.2em]">
              <button type="button" onClick={() => fileInput.current?.click()} className="text-gold-light transition hover:text-gold">
                {shownPhoto ? 'Trocar' : 'Adicionar foto'}
              </button>
              {shownPhoto && (
                <button
                  type="button"
                  onClick={() => {
                    setPendingFile(null)
                    setRemovePhoto(true)
                  }}
                  className="text-parchment-deep transition hover:text-[#e9a3a0]"
                >
                  Remover
                </button>
              )}
            </div>
          </div>

          <div className="w-full flex-1 space-y-6">
            <div>
              <label htmlFor="profile-name" className="label">
                Nome
              </label>
              <input
                id="profile-name"
                className="field"
                value={name}
                maxLength={NAME_MAX}
                onChange={(e) => setName(e.target.value)}
                placeholder="Como você quer ser chamado"
              />
              <p className="mt-2 text-right font-mono text-[10px] tracking-[0.2em] text-parchment-deep">
                {trimmed.length}/{NAME_MAX}
              </p>
            </div>

            <div>
              <label className="label">E-mail</label>
              <p className="rounded-sm border border-white/10 bg-ink-800/60 px-4 py-3 font-serif text-lg text-parchment-dim">
                {user?.email ?? '—'}
              </p>
              <p className="mt-2 font-serif text-base italic text-parchment-deep">O e-mail não aparece para os outros Guardiões.</p>
            </div>
          </div>
        </div>

        {error && <p className="mt-6 text-base text-[#e9a3a0]">{error}</p>}

        <div className="mt-8 flex items-center justify-end gap-5">
          {saved && <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-gold-light">Perfil salvo</span>}
          <Button type="submit" disabled={busy || !dirty || !trimmed}>
            {busy ? 'Salvando…' : 'Salvar perfil'}
          </Button>
        </div>
      </form>

      <Ornament className="my-14" />

      <section className="text-center">
        <p className="eyebrow mb-6">Seus tomos</p>
        <div className="mx-auto mb-8 grid max-w-xl grid-cols-3 gap-4">
          {[
            { n: forged, l: 'forjados por você' },
            { n: guarding, l: 'guardando' },
            { n: ready, l: 'prontos p/ abrir' },
          ].map((s) => (
            <div key={s.l} className="panel p-5">
              <p className="text-gold-gradient font-display text-4xl font-bold">{capsulesQ.isLoading ? '–' : s.n}</p>
              <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.22em] text-parchment-dim">{s.l}</p>
            </div>
          ))}
        </div>
        <ButtonLink to="/estante">Ver meus tomos</ButtonLink>
        <p className="mt-8">
          <Link to="/forjar" className="font-mono text-[11px] uppercase tracking-[0.25em] text-parchment-dim transition hover:text-gold-light">
            Forjar um novo tomo →
          </Link>
        </p>
      </section>
    </div>
  )
}

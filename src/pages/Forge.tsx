import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import { createCapsule, friendlyError } from '@/lib/api'
import { addDays, addMonths, formatDateTime, humanSpan, toLocalInput } from '@/lib/format'
import { COVER_KEYS, COVERS, Emblem, EMBLEM_KEYS, emblemLabel } from '@/lib/emblems'
import { playSound } from '@/lib/audio'
import { TomeCover } from '@/components/TomeCard'
import { Button } from '@/components/ui/Button'

const STEPS = ['O nome', 'A capa', 'O tempo', 'O selo']

const PRESETS: { label: string; months: number }[] = [
  { label: '6 meses', months: 6 },
  { label: '1 ano', months: 12 },
  { label: '3 anos', months: 36 },
  { label: '5 anos', months: 60 },
  { label: '10 anos', months: 119 },
]

const slide = {
  initial: { opacity: 0, x: 40, filter: 'blur(6px)' },
  animate: { opacity: 1, x: 0, filter: 'blur(0px)' },
  exit: { opacity: 0, x: -40, filter: 'blur(6px)' },
}

export default function Forge() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const now = useMemo(() => new Date(), [])

  const [step, setStep] = useState(0)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [emblem, setEmblem] = useState('hourglass')
  const [cover, setCover] = useState('bordo')
  const [sealAt, setSealAt] = useState(() => toLocalInput(addDays(now, 7)))
  const [unlockAt, setUnlockAt] = useState(() => toLocalInput(addMonths(now, 12)))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const seal = new Date(sealAt)
  const unlock = new Date(unlockAt)
  const maxUnlock = addDays(addMonths(new Date(), 120), -2)

  const datesError = useMemo(() => {
    if (Number.isNaN(seal.getTime()) || Number.isNaN(unlock.getTime())) return 'Escolha as duas datas.'
    if (seal.getTime() < Date.now() + 60_000) return 'O selamento precisa estar no futuro.'
    if (unlock.getTime() < seal.getTime()) return 'O tomo só pode abrir depois de lacrado.'
    if (unlock.getTime() > maxUnlock.getTime()) return 'O limite é de 10 anos.'
    return null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sealAt, unlockAt])

  const canNext =
    (step === 0 && title.trim().length > 0) || step === 1 || (step === 2 && !datesError) || step === 3

  const forge = async () => {
    setBusy(true)
    setError(null)
    try {
      const c = await createCapsule({
        title,
        description,
        emblem,
        cover,
        seal_at: seal.toISOString(),
        unlock_at: unlock.toISOString(),
      })
      playSound('seal')
      await qc.invalidateQueries({ queryKey: ['capsules'] })
      navigate(`/tomo/${c.id}`, { state: { forged: true } })
    } catch (e) {
      setError(friendlyError(e))
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-5 pb-32 pt-14">
      <p className="eyebrow mb-3 text-center">Forjar tomo</p>
      <h1 className="text-gold-gradient mb-10 text-center text-4xl md:text-5xl">Um novo volume para o arquivo</h1>

      {/* Passos */}
      <ol className="mx-auto mb-14 flex max-w-xl items-center justify-between">
        {STEPS.map((s, i) => (
          <li key={s} className="flex flex-1 items-center last:flex-none">
            <div className="flex flex-col items-center gap-2">
              <span
                className={`grid h-9 w-9 place-items-center rounded-full border font-display text-sm transition ${
                  i <= step ? 'border-gold bg-gold/15 text-gold-light' : 'border-white/15 text-parchment-deep'
                }`}
              >
                {['I', 'II', 'III', 'IV'][i]}
              </span>
              <span className={`font-mono text-[9px] uppercase tracking-[0.25em] ${i <= step ? 'text-gold-light' : 'text-parchment-deep'}`}>
                {s}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <span className="mx-3 mb-6 h-px flex-1 bg-white/10">
                <motion.span
                  className="block h-full bg-gold/70"
                  initial={false}
                  animate={{ width: i < step ? '100%' : '0%' }}
                  transition={{ duration: 0.6 }}
                />
              </span>
            )}
          </li>
        ))}
      </ol>

      <div className="grid items-start gap-14 md:grid-cols-[1fr_300px]">
        <div className="panel min-h-[420px] p-7 md:p-10">
          <AnimatePresence mode="wait">
            <motion.div key={step} variants={slide} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.35 }}>
              {step === 0 && (
                <div className="space-y-7">
                  <div>
                    <label className="label" htmlFor="title">
                      Nome do tomo
                    </label>
                    <input
                      id="title"
                      className="field"
                      maxLength={80}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Ex.: Verão de 2026 na casa da praia"
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="desc">
                      Uma epígrafe (opcional)
                    </label>
                    <textarea
                      id="desc"
                      className="field min-h-[120px] resize-y"
                      maxLength={500}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Uma frase para quem abrir este tomo no futuro."
                    />
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-9">
                  <div>
                    <span className="label">Cor da capa</span>
                    <div className="flex flex-wrap gap-3">
                      {COVER_KEYS.map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setCover(k)}
                          title={COVERS[k].label}
                          aria-pressed={cover === k}
                          className={`h-12 w-12 rounded-full border-2 transition hover:scale-110 ${cover === k ? 'border-gold-light shadow-[0_0_18px_rgba(242,200,121,0.5)]' : 'border-white/15'}`}
                          style={{ background: `linear-gradient(145deg, ${COVERS[k].from}, ${COVERS[k].to})` }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="label">Emblema</span>
                    <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
                      {EMBLEM_KEYS.map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setEmblem(k)}
                          title={emblemLabel(k)}
                          aria-pressed={emblem === k}
                          className={`grid aspect-square place-items-center rounded-sm border transition hover:border-gold/60 ${emblem === k ? 'border-gold bg-gold/10 text-gold-light' : 'border-white/10 text-parchment-dim'}`}
                        >
                          <Emblem name={k} className="h-8 w-8" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-8">
                  <div>
                    <label className="label" htmlFor="seal">
                      Lacre (último momento para inscrever memórias)
                    </label>
                    <input id="seal" type="datetime-local" className="field" value={sealAt} onChange={(e) => setSealAt(e.target.value)} />
                  </div>
                  <div>
                    <label className="label" htmlFor="unlock">
                      Abertura (quando o selo se quebra)
                    </label>
                    <input id="unlock" type="datetime-local" className="field" value={unlockAt} onChange={(e) => setUnlockAt(e.target.value)} />
                    <div className="mt-4 flex flex-wrap gap-2">
                      {PRESETS.map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => setUnlockAt(toLocalInput(addMonths(new Date(sealAt || now), p.months)))}
                          className="rounded-sm border border-gold/30 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-parchment-dim transition hover:border-gold hover:text-gold-light"
                        >
                          +{p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  {datesError ? (
                    <p className="text-base text-[#e9a3a0]">{datesError}</p>
                  ) : (
                    <p className="font-serif text-lg italic text-parchment-dim">
                      O tomo ficará lacrado por {humanSpan(unlock.getTime() - Date.now())}.
                    </p>
                  )}
                  <p className="text-base text-parchment-deep">
                    Depois do lacre, as datas não podem mais ser alteradas, e a abertura nunca pode ser antecipada.
                  </p>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-6">
                  <h2 className="text-2xl text-parchment">Revise antes de lacrar o destino</h2>
                  <dl className="space-y-4 font-serif text-xl">
                    <div>
                      <dt className="label">Tomo</dt>
                      <dd className="text-parchment">{title}</dd>
                    </div>
                    {description && (
                      <div>
                        <dt className="label">Epígrafe</dt>
                        <dd className="italic text-parchment-dim">“{description}”</dd>
                      </div>
                    )}
                    <div>
                      <dt className="label">Aceita memórias até</dt>
                      <dd className="text-parchment">{formatDateTime(seal)}</dd>
                    </div>
                    <div>
                      <dt className="label">Se abre em</dt>
                      <dd className="text-gold-light">{formatDateTime(unlock)}</dd>
                    </div>
                  </dl>
                  {error && <p className="text-base text-[#e9a3a0]">{error}</p>}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="mt-10 flex items-center justify-between">
            <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0 || busy}>
              Voltar
            </Button>
            {step < 3 ? (
              <Button onClick={() => setStep((s) => s + 1)} disabled={!canNext}>
                Continuar
              </Button>
            ) : (
              <Button onClick={forge} disabled={busy}>
                {busy ? 'Forjando…' : 'Forjar o tomo'}
              </Button>
            )}
          </div>
        </div>

        {/* Pré-visualização ao vivo */}
        <aside className="md:sticky md:top-28">
          <p className="eyebrow mb-6 text-center">Pré-visualização</p>
          <TomeCover title={title} emblem={emblem} cover={cover} subtitle={step >= 2 && !datesError ? formatDateTime(unlock).split(',')[0] : undefined} />
        </aside>
      </div>
    </div>
  )
}

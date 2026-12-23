import { useEffect, useState, type FormEvent } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useAuth } from '@/hooks/useAuth'
import { friendlyError } from '@/lib/api'
import { isSupabaseConfigured } from '@/lib/supabase'
import { Button } from '@/components/ui/Button'
import RuneRing from '@/components/visual/RuneRing'

export default function Auth() {
  const { user, signIn, signUp, signInGoogle } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/estante'

  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  useEffect(() => {
    if (user) navigate(from, { replace: true })
  }, [user, from, navigate])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setInfo(null)
    setBusy(true)
    try {
      if (mode === 'in') {
        await signIn(email, password)
      } else {
        const r = await signUp(name.trim() || 'Guardião', email, password)
        if (r.needsConfirmation) setInfo('Enviamos um selo de confirmação para o seu e-mail. Abra-o para entrar.')
      }
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center justify-center px-5 py-16">
      <RuneRing className="pointer-events-none absolute left-1/2 top-1/2 h-[820px] w-[820px] max-w-[190vw] -translate-x-1/2 -translate-y-1/2 opacity-30" />

      <div className="panel relative z-10 w-full max-w-md p-8 md:p-10">
        <p className="eyebrow mb-3 text-center">A porta da biblioteca</p>
        <h1 className="text-gold-gradient mb-8 text-center text-3xl">
          {mode === 'in' ? 'Identifique-se, Guardião' : 'Torne-se um Guardião'}
        </h1>

        {!isSupabaseConfigured && (
          <div className="mb-6 rounded-sm border border-ember/50 bg-ember/10 p-4 text-base text-parchment">
            O Supabase ainda não foi configurado. Preencha <code className="font-mono text-sm">.env.local</code> (veja o
            README) ou explore a{' '}
            <Link to="/demo/wrapped" className="text-gold-light underline underline-offset-4">
              demonstração
            </Link>
            .
          </div>
        )}

        <form onSubmit={submit} className="space-y-5">
          <AnimatePresence initial={false}>
            {mode === 'up' && (
              <motion.div
                key="name"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <label className="label" htmlFor="name">
                  Como devemos chamá-lo?
                </label>
                <input id="name" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome" autoComplete="name" />
              </motion.div>
            )}
          </AnimatePresence>

          <div>
            <label className="label" htmlFor="email">
              E-mail
            </label>
            <input id="email" type="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@exemplo.com" autoComplete="email" />
          </div>
          <div>
            <label className="label" htmlFor="password">
              Senha
            </label>
            <input id="password" type="password" required minLength={6} className="field" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} />
          </div>

          {error && <p className="text-base text-[#e9a3a0]">{error}</p>}
          {info && <p className="text-base text-gold-light">{info}</p>}

          <Button type="submit" className="w-full" disabled={busy || !isSupabaseConfigured}>
            {busy ? 'Um instante…' : mode === 'in' ? 'Entrar' : 'Criar conta'}
          </Button>
        </form>

        <div className="my-6 flex items-center gap-4 text-parchment-deep">
          <span className="h-px flex-1 bg-gold/20" />
          <span className="font-mono text-[10px] uppercase tracking-[0.3em]">ou</span>
          <span className="h-px flex-1 bg-gold/20" />
        </div>

        <Button
          type="button"
          variant="ghost"
          className="w-full"
          disabled={!isSupabaseConfigured}
          onClick={async () => {
            try {
              await signInGoogle()
            } catch (err) {
              setError(friendlyError(err))
            }
          }}
        >
          Continuar com Google
        </Button>

        <p className="mt-8 text-center text-lg text-parchment-dim">
          {mode === 'in' ? 'Ainda não tem um selo?' : 'Já é um Guardião?'}{' '}
          <button
            type="button"
            className="text-gold-light underline underline-offset-4"
            onClick={() => {
              setMode(mode === 'in' ? 'up' : 'in')
              setError(null)
              setInfo(null)
            }}
          >
            {mode === 'in' ? 'Criar conta' : 'Entrar'}
          </button>
        </p>
      </div>
    </div>
  )
}

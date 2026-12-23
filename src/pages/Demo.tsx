import { useNavigate } from 'react-router-dom'
import CeremonyView from '@/components/ceremony/CeremonyView'
import WrappedPlayer from '@/components/wrapped/WrappedPlayer'
import { demoCapsule, demoWrapped } from '@/lib/demo'

/** Rotas /demo/*: cerimônia e retrospectiva com dados fictícios, sem Supabase. */
export default function Demo({ mode }: { mode: 'ceremony' | 'wrapped' }) {
  const navigate = useNavigate()

  return (
    <>
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-[65] -translate-x-1/2 rounded-full border border-gold/30 bg-ink/80 px-4 py-1.5 font-mono text-[9px] uppercase tracking-[0.3em] text-gold/80 backdrop-blur">
        Modo demonstração · dados fictícios
      </div>

      {mode === 'ceremony' ? (
        <CeremonyView
          title={demoCapsule.title}
          subtitle="Demonstração"
          onBack={() => navigate('/')}
          onDone={() => navigate('/demo/wrapped')}
        />
      ) : (
        <WrappedPlayer data={demoWrapped} onExit={() => navigate('/')} exitLabel="Voltar ao início" />
      )}
    </>
  )
}

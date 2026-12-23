import { Component, lazy, Suspense, useLayoutEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { gsap, ScrollTrigger } from '@/lib/gsap'
import { scrollState } from '@/lib/scrollState'
import { useQuality } from '@/store/useApp'
import { useAuth } from '@/hooks/useAuth'
import { ButtonLink } from '@/components/ui/Button'
import Ornament from '@/components/ui/Ornament'
import HourglassSVG from '@/components/visual/HourglassSVG'
import RuneRing from '@/components/visual/RuneRing'
import WaxSeal from '@/components/visual/WaxSeal'
import DustCanvas from '@/components/visual/DustCanvas'
import { Emblem } from '@/lib/emblems'

const LibraryScene = lazy(() => import('@/scene/LibraryScene'))

const STEPS = [
  {
    numeral: 'I',
    emblem: 'quill',
    title: 'Forje o tomo',
    text: 'Dê um nome, escolha a capa e o emblema e marque o dia em que ele deverá se abrir. Pode ser daqui a seis meses ou daqui a dez anos.',
  },
  {
    numeral: 'II',
    emblem: 'key',
    title: 'Convoque os Guardiões',
    text: 'Envie o selo de convite. Quem aceitar passa a guardar o tomo com você e pode inscrever as próprias memórias.',
  },
  {
    numeral: 'III',
    emblem: 'rose',
    title: 'Inscreva as memórias',
    text: 'Fotos, vídeos, músicas, áudios e mensagens. Cada Guardião enxerga somente o que escreveu: ninguém espia as páginas dos outros.',
  },
  {
    numeral: 'IV',
    emblem: 'hourglass',
    title: 'Quebre o selo',
    text: 'Quando a última areia cai, o tomo se abre para todos ao mesmo tempo, com uma retrospectiva feita só de vocês.',
  },
]

/** Se a cena 3D der erro (WebGL indisponível, por ex.), mostra a cena leve em vez de uma tela vazia. */
class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(err: unknown) {
    console.warn('[Time Guard] cena 3D indisponível, usando o modo leve.', err)
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

/** Ampulheta SVG (modo leve). Celular/tela estreita: no alto (texto embaixo). Tela larga: no terço direito. */
function LightScene() {
  return (
    <div className="flex h-full items-start justify-center pt-[7vh] lg:items-center lg:justify-end lg:pr-[9vw] lg:pt-0">
      <div className="relative">
        <RuneRing className="absolute left-1/2 top-1/2 h-[640px] w-[640px] max-w-[150vw] -translate-x-1/2 -translate-y-1/2 opacity-50 lg:h-[980px] lg:w-[980px]" />
        <HourglassSVG progress={0.45} className="relative h-[46vh] max-h-[700px] w-auto animate-floaty lg:h-[80vh]" />
      </div>
    </div>
  )
}

/** Brilhos suaves que respiram atrás das seções, para o fundo nunca ficar chapado. */
function AmbientGlow({ tone = 'gold' }: { tone?: 'gold' | 'cyan' }) {
  const a = tone === 'gold' ? 'rgba(212,162,76,0.16)' : 'rgba(111,211,217,0.12)'
  const b = tone === 'gold' ? 'rgba(111,211,217,0.07)' : 'rgba(212,162,76,0.10)'
  return (
    <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
      <div
        className="absolute -left-[10%] top-[8%] h-[60%] w-[55%] animate-flicker rounded-full blur-3xl"
        style={{ background: `radial-gradient(closest-side, ${a}, transparent)` }}
      />
      <div
        className="absolute -right-[10%] bottom-[2%] h-[55%] w-[50%] animate-floaty rounded-full blur-3xl"
        style={{ background: `radial-gradient(closest-side, ${b}, transparent)` }}
      />
    </div>
  )
}

export default function Landing() {
  const root = useRef<HTMLDivElement>(null)
  const quality = useQuality()
  const { user } = useAuth()

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      // Entrada do herói
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } })
      tl.from('.hero-eyebrow', { opacity: 0, y: 20, duration: 1, delay: 0.3 })
        .from(
          '.hero-letter',
          { opacity: 0, yPercent: 110, rotateX: -70, filter: 'blur(12px)', stagger: 0.06, duration: 1.3, transformPerspective: 600 },
          '-=0.6',
        )
        .from('.hero-sub', { opacity: 0, y: 24, duration: 1.1 }, '-=0.8')
        .from('.hero-cta', { opacity: 0, y: 24, duration: 1, stagger: 0.12 }, '-=0.8')
        .from('.hero-scroll', { opacity: 0, duration: 1 }, '-=0.4')

      // Progresso do scroll alimenta a câmera 3D
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          scrollState.progress = self.progress
        },
      })

      // A cena de fundo escurece aos poucos ao sair do herói (as seções são translúcidas)
      gsap.fromTo(
        '.scene-dim',
        { opacity: 0 },
        {
          opacity: 0.62,
          ease: 'none',
          scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 20%', scrub: true },
        },
      )

      // O herói se dissolve ao rolar
      gsap.to('.hero-content', {
        opacity: 0,
        y: -90,
        scale: 0.96,
        ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 25%', scrub: true },
      })

      // Passos do ritual
      gsap.utils.toArray<HTMLElement>('.step').forEach((el) => {
        gsap.from(el.querySelectorAll('.step-reveal'), {
          opacity: 0,
          y: 60,
          filter: 'blur(8px)',
          stagger: 0.12,
          duration: 1.1,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 72%' },
        })
        const numeral = el.querySelector('.step-numeral')
        if (numeral) {
          gsap.to(numeral, {
            yPercent: -30,
            ease: 'none',
            scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
          })
        }
      })

      gsap.utils.toArray<HTMLElement>('.reveal').forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 50,
          duration: 1.1,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 82%' },
        })
      })

      // Cofre: as páginas lacradas "acordam" em sequência
      gsap.from('.vault-slot', {
        opacity: 0,
        scale: 0.85,
        y: 40,
        stagger: 0.08,
        duration: 0.9,
        ease: 'back.out(1.4)',
        scrollTrigger: { trigger: '.vault', start: 'top 70%' },
      })

      // Retrospectiva: cartões entram de lados opostos
      gsap.from('.wrap-card', {
        opacity: 0,
        x: (i) => (i % 2 ? 120 : -120),
        rotate: (i) => (i % 2 ? 6 : -6),
        stagger: 0.15,
        duration: 1.2,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.wrapped-teaser', start: 'top 70%' },
      })
    }, root)

    return () => {
      ctx.revert()
      scrollState.progress = 0
    }
  }, [])

  return (
    <div ref={root} className="relative">
      {/* Cena de fundo (fixa) */}
      <div className="fixed inset-0 z-0">
        {quality === 'high' ? (
          <SceneBoundary fallback={<LightScene />}>
            <Suspense fallback={null}>
              <LibraryScene />
            </Suspense>
          </SceneBoundary>
        ) : (
          <LightScene />
        )}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(11,10,15,0.75)_100%)]" />
        <div className="scene-dim pointer-events-none absolute inset-0 bg-ink opacity-0" />
      </div>

      {/* Poeira dourada por cima das seções: continua viva na página inteira (modo Cinema e Leve) */}
      <DustCanvas count={55} className="!z-[15]" />

      {/* HERÓI */}
      <section className="hero relative z-10 flex min-h-screen items-end justify-center px-5 pb-24 lg:items-center lg:justify-start lg:pb-0">
        <div className="hero-content mx-auto max-w-4xl text-center lg:mx-0 lg:ml-[6vw] lg:text-left">
          <p className="hero-eyebrow eyebrow mb-6">Arquivo do Tempo · Cápsulas digitais</p>
          <h1
            className="mb-6 text-[clamp(2.1rem,9vw,7.5rem)] font-bold uppercase lg:text-[clamp(3rem,6vw,5.5rem)] leading-none tracking-[0.12em] drop-shadow-[0_4px_30px_rgba(212,162,76,0.35)]"
            aria-label="Time Guard"
          >
            {['TIME', 'GUARD'].map((word, w) => (
              <span key={word} className="inline-block whitespace-nowrap">
                {word.split('').map((ch, i) => (
                  <span key={i} className="inline-block overflow-hidden px-[0.02em] pb-[0.1em] align-bottom" aria-hidden>
                    <span className="hero-letter inline-block">
                      <span className="text-gold-gradient inline-block">{ch}</span>
                    </span>
                  </span>
                ))}
                {w === 0 && ' '}
              </span>
            ))}
          </h1>
          <p className="hero-sub mx-auto mb-3 font-serif lg:mx-0 text-[clamp(1.4rem,3.6vw,2.4rem)] italic text-parchment">
            Sele hoje. Abra no futuro.
          </p>
          <p className="hero-sub mx-auto mb-10 max-w-2xl lg:mx-0 font-serif text-lg text-parchment-dim md:text-xl">
            Cápsulas do tempo para quem guarda o que importa. Fotos, vídeos, músicas, áudios e mensagens
            lacrados por quem você ama, até o dia em que o tempo decidir abri-los.
          </p>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row lg:justify-start">
            <div className="hero-cta">
              <ButtonLink to={user ? '/estante' : '/forjar'}>{user ? 'Ir para a estante' : 'Forjar meu primeiro tomo'}</ButtonLink>
            </div>
            <div className="hero-cta">
              <ButtonLink to="/demo/abertura" variant="ghost">
                Ver uma abertura
              </ButtonLink>
            </div>
          </div>
          <div className="hero-scroll mt-16 hidden flex-col items-center gap-3 sm:flex lg:items-start text-parchment-deep">
            <span className="font-mono text-[10px] uppercase tracking-[0.4em]">Role para entrar</span>
            <span className="block h-12 w-px bg-gradient-to-b from-gold/70 to-transparent" />
          </div>
        </div>
      </section>

      {/* O RITUAL */}
      <section className="relative z-10 bg-gradient-to-b from-transparent via-ink/50 to-ink/60">
        <div className="mx-auto max-w-6xl px-5 pb-12 pt-40 text-center">
          <p className="reveal eyebrow mb-4">O Ritual</p>
          <h2 className="reveal text-gold-gradient text-4xl md:text-6xl">Quatro movimentos</h2>
          <Ornament className="reveal mt-8" />
        </div>

        {STEPS.map((s, i) => (
          <article key={s.numeral} className="step relative mx-auto flex min-h-[78vh] max-w-6xl items-center overflow-hidden px-5">
            <span
              className="step-numeral pointer-events-none absolute -top-6 select-none font-display text-[clamp(10rem,32vw,26rem)] font-bold leading-none text-gold/[0.06]"
              style={i % 2 ? { right: '2%' } : { left: '2%' }}
              aria-hidden
            >
              {s.numeral}
            </span>
            <div className={`relative z-10 flex w-full flex-col gap-10 md:flex-row md:items-center ${i % 2 ? 'md:flex-row-reverse' : ''}`}>
              <div className="step-reveal grid h-40 w-40 shrink-0 place-items-center self-center rounded-full border border-gold/30 text-gold md:h-56 md:w-56">
                <Emblem name={s.emblem} className="h-20 w-20 md:h-28 md:w-28" strokeWidth={1} />
              </div>
              <div className="max-w-xl">
                <p className="step-reveal eyebrow mb-3">Movimento {s.numeral}</p>
                <h3 className="step-reveal mb-5 text-3xl text-parchment md:text-5xl">{s.title}</h3>
                <p className="step-reveal font-serif text-xl leading-relaxed text-parchment-dim md:text-2xl">{s.text}</p>
              </div>
            </div>
          </article>
        ))}
      </section>

      {/* O COFRE */}
      <section className="vault relative z-10 overflow-hidden bg-ink/60 px-5 py-36">
        <AmbientGlow />
        <div className="mx-auto max-w-5xl text-center">
          <p className="reveal eyebrow mb-4">O Cofre</p>
          <h2 className="reveal text-gold-gradient mb-6 text-4xl md:text-6xl">Só o tempo tem a chave</h2>
          <p className="reveal mx-auto mb-14 max-w-2xl font-serif text-xl text-parchment-dim md:text-2xl">
            A regra mora no servidor, não no navegador. Até a data marcada, as memórias dos outros Guardiões
            simplesmente não existem para você: nem a página, nem o arquivo, nem o endereço.
          </p>

          <div className="mx-auto grid max-w-3xl grid-cols-3 gap-4 md:grid-cols-6">
            {Array.from({ length: 12 }, (_, i) => (
              <div
                key={i}
                className="vault-slot panel relative grid aspect-[3/4] place-items-center overflow-hidden"
                style={{ transform: `rotate(${((i * 37) % 7) - 3}deg)` }}
              >
                <span className="pointer-events-none absolute inset-0 animate-flicker bg-[radial-gradient(circle,rgba(242,200,121,0.16),transparent_65%)]" style={{ animationDelay: `${(i % 6) * 0.45}s` }} />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(242,200,121,0.18),transparent_70%)]" />
                <WaxSeal size={46} />
              </div>
            ))}
          </div>

          <p className="reveal mt-12 font-mono text-[11px] uppercase tracking-[0.3em] text-parchment-deep">
            Contribuição cega · Bucket privado · Links assinados que expiram
          </p>
        </div>
      </section>

      {/* RETROSPECTIVA */}
      <section className="wrapped-teaser relative z-10 overflow-hidden bg-gradient-to-b from-ink/60 to-ink/70 px-5 py-36">
        <AmbientGlow tone="cyan" />
        <div className="mx-auto grid max-w-6xl items-center gap-16 md:grid-cols-2">
          <div>
            <p className="reveal eyebrow mb-4">A Retrospectiva</p>
            <h2 className="reveal text-gold-gradient mb-6 text-4xl md:text-6xl">Um filme feito de vocês</h2>
            <p className="reveal mb-8 font-serif text-xl text-parchment-dim md:text-2xl">
              Ao quebrar o selo, a biblioteca se acende e conta a história do tomo: quanto tempo passou, quem
              escreveu mais, a primeira memória, a mais bonita, a mais engraçada.
            </p>
            <div className="reveal">
              <ButtonLink to="/demo/wrapped" variant="ghost">
                Assistir a demonstração
              </ButtonLink>
            </div>
          </div>
          <div className="relative h-[420px]">
            {[
              { n: '1.451', l: 'dias de espera', r: -6, top: 0, left: '4%' },
              { n: '5', l: 'guardiões', r: 5, top: '30%', left: '42%' },
              { n: '26', l: 'memórias', r: -3, top: '62%', left: '10%' },
            ].map((c) => (
              <div
                key={c.l}
                className="wrap-card panel absolute w-56 p-6 text-center"
                style={{ top: c.top, left: c.left, transform: `rotate(${c.r}deg)` }}
              >
                <p className="text-gold-gradient font-display text-5xl font-bold">{c.n}</p>
                <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.3em] text-parchment-dim">{c.l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="relative z-10 overflow-hidden bg-gradient-to-b from-ink/70 to-ink/85 px-5 pb-28 pt-24 text-center">
        <AmbientGlow />
        <div className="reveal relative mx-auto mb-8 h-44 w-28">
          <RuneRing className="absolute left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 opacity-40" />
          <HourglassSVG progress={0.2} className="relative h-full w-full animate-floaty" />
        </div>
        <h2 className="reveal text-gold-gradient mb-4 text-4xl md:text-6xl">O tempo já começou</h2>
        <p className="reveal mx-auto mb-10 max-w-xl font-serif text-xl text-parchment-dim">
          Forjar um tomo é gratuito. Comece hoje, e deixe o futuro agradecer.
        </p>
        <div className="reveal">
          <ButtonLink to={user ? '/forjar' : '/entrar'}>Começar agora</ButtonLink>
        </div>
        <footer className="mt-24 font-mono text-[10px] uppercase tracking-[0.3em] text-parchment-deep">
          Time Guard · <Link to="/demo/wrapped" className="hover:text-gold-light">Demonstração</Link>
        </footer>
      </section>
    </div>
  )
}

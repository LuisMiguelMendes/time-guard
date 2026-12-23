import { ButtonLink } from '@/components/ui/Button'
import HourglassSVG from '@/components/visual/HourglassSVG'

export default function NotFound() {
  return (
    <div className="mx-auto grid min-h-[80vh] max-w-xl place-items-center px-5 text-center">
      <div>
        <div className="mx-auto mb-8 h-40 w-24 rotate-[20deg] opacity-80">
          <HourglassSVG progress={1} flowing={false} className="h-full w-full" />
        </div>
        <p className="eyebrow mb-3">Erro 404</p>
        <h1 className="text-gold-gradient mb-4 text-4xl">Página extraviada</h1>
        <p className="mb-10 font-serif text-xl text-parchment-dim">
          Esta página não está em nenhuma estante do arquivo. Talvez o tempo a tenha levado.
        </p>
        <ButtonLink to="/">Voltar ao início</ButtonLink>
      </div>
    </div>
  )
}

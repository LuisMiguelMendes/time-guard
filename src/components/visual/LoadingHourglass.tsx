import { useEffect, useState } from 'react'
import HourglassSVG from './HourglassSVG'

/** Loader da marca: a ampulheta se esvazia e vira, em loop. */
export default function LoadingHourglass({ label = 'Folheando o arquivo…' }: { label?: string }) {
  const [p, setP] = useState(0)
  const [flip, setFlip] = useState(0)

  useEffect(() => {
    let raf = 0
    const start = performance.now()
    const loop = (t: number) => {
      const cycle = ((t - start) % 2800) / 2800
      setP(cycle)
      setFlip(Math.floor((t - start) / 2800))
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="flex flex-col items-center gap-6">
        <div
          className="h-28 w-[70px] transition-transform duration-700"
          style={{ transform: `rotate(${flip * 180}deg)` }}
        >
          <HourglassSVG progress={p} glow={false} className="h-full w-full" />
        </div>
        <p className="eyebrow animate-flicker">{label}</p>
      </div>
    </div>
  )
}

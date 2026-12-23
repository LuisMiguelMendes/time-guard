import DustCanvas from '@/components/visual/DustCanvas'

/** Camadas fixas de atmosfera: luz, poeira, vinheta e grão de filme. */
export default function Atmosphere() {
  return (
    <>
      <div className="fixed inset-0 -z-10 bg-ink" aria-hidden />
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        aria-hidden
        style={{
          background:
            'radial-gradient(ellipse at 50% 0%, rgba(212,162,76,0.10), transparent 55%), radial-gradient(ellipse at 50% 100%, rgba(111,211,217,0.05), transparent 50%)',
        }}
      />
      <DustCanvas />
      <div className="vignette" aria-hidden />
      <div className="grain" aria-hidden />
    </>
  )
}

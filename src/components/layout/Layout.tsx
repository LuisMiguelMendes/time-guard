import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import Atmosphere from './Atmosphere'
import CursorGlow from './CursorGlow'
import Navbar from './Navbar'
import { useSmoothScroll } from '@/hooks/useSmoothScroll'

/** Rotas em tela cheia (sem barra superior). */
export function isImmersive(path: string) {
  return /\/(abertura|retrospectiva)$/.test(path) || path.startsWith('/demo/')
}

export default function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  useSmoothScroll()

  const immersive = isImmersive(pathname)

  return (
    <>
      <Atmosphere />
      <CursorGlow />
      {!immersive && <Navbar />}
      <main className={immersive ? '' : 'pt-16'}>{children}</main>
    </>
  )
}

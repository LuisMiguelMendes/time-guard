import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, type Variants } from 'framer-motion'
import Layout, { isImmersive } from '@/components/layout/Layout'
import RequireAuth from '@/components/layout/RequireAuth'
import LoadingHourglass from '@/components/visual/LoadingHourglass'
import Landing from '@/pages/Landing'
import { scrollToTop } from '@/hooks/useSmoothScroll'

const Auth = lazy(() => import('@/pages/Auth'))
const Shelf = lazy(() => import('@/pages/Shelf'))
const Forge = lazy(() => import('@/pages/Forge'))
const Tome = lazy(() => import('@/pages/Tome'))
const Join = lazy(() => import('@/pages/Join'))
const Profile = lazy(() => import('@/pages/Profile'))
const CeremonyPage = lazy(() => import('@/pages/CeremonyPage'))
const WrappedPage = lazy(() => import('@/pages/WrappedPage'))
const Demo = lazy(() => import('@/pages/Demo'))
const NotFound = lazy(() => import('@/pages/NotFound'))

const page: Variants = {
  initial: { opacity: 0, filter: 'blur(14px)', scale: 1.015 },
  animate: {
    opacity: 1,
    filter: 'blur(0px)',
    scale: 1,
    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
  },
  exit: { opacity: 0, filter: 'blur(10px)', scale: 0.99, transition: { duration: 0.28 } },
}

/**
 * Telas imersivas (cerimônia, retrospectiva, demonstração) usam `position: fixed`.
 * Um `filter` (mesmo `blur(0px)`) ou `transform` no ancestral vira o "bloco de contenção"
 * do elemento fixo, e a tela inteira colapsava para altura 0 (demonstração em branco).
 * Por isso nelas a transição é só de opacidade.
 */
const pageFlat: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, transition: { duration: 0.25 } },
}

function AnimatedRoutes() {
  const location = useLocation()
  const firstPath = useRef(location.pathname)
  const [navigated, setNavigated] = useState(false)
  const immersive = isImmersive(location.pathname)

  useEffect(() => {
    if (location.pathname !== firstPath.current) setNavigated(true)
  }, [location.pathname])

  return (
    <>
      {/* Cortina dourada que varre a tela a cada troca de página */}
      {navigated && (
        <motion.div
          key={`curtain-${location.pathname}`}
          aria-hidden
          className="pointer-events-none fixed inset-0 z-[70] bg-gradient-to-r from-ink-900 via-ink-600 to-ink-900"
          initial={{ scaleX: 0, originX: 0 }}
          animate={{ scaleX: [0, 1, 1, 0], originX: [0, 0, 1, 1] }}
          transition={{ duration: 0.95, times: [0, 0.42, 0.5, 1], ease: 'easeInOut' }}
        >
          <div className="absolute inset-y-0 right-0 w-px bg-gold/70 shadow-[0_0_24px_4px_rgba(242,200,121,0.5)]" />
        </motion.div>
      )}

      <AnimatePresence mode="wait" onExitComplete={scrollToTop}>
        <motion.div
          key={location.pathname}
          variants={immersive ? pageFlat : page}
          initial="initial"
          animate="animate"
          exit="exit"
          // `blur(0px)` ainda conta como filtro: ao terminar, remove de vez para não prender elementos fixos
          onAnimationComplete={(def) => {
            if (def === 'animate') document.getElementById('page-root')?.style.setProperty('filter', 'none')
          }}
          id="page-root"
        >
          <Suspense fallback={<LoadingHourglass />}>
            <Routes location={location}>
              <Route path="/" element={<Landing />} />
              <Route path="/entrar" element={<Auth />} />
              <Route path="/estante" element={<RequireAuth><Shelf /></RequireAuth>} />
              <Route path="/forjar" element={<RequireAuth><Forge /></RequireAuth>} />
              <Route path="/perfil" element={<RequireAuth><Profile /></RequireAuth>} />
              <Route path="/tomo/:id" element={<RequireAuth><Tome /></RequireAuth>} />
              <Route path="/tomo/:id/abertura" element={<RequireAuth><CeremonyPage /></RequireAuth>} />
              <Route path="/tomo/:id/retrospectiva" element={<RequireAuth><WrappedPage /></RequireAuth>} />
              <Route path="/convite/:code" element={<Join />} />
              <Route path="/demo/abertura" element={<Demo mode="ceremony" />} />
              <Route path="/demo/wrapped" element={<Demo mode="wrapped" />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </motion.div>
      </AnimatePresence>
    </>
  )
}

export default function App() {
  return (
    <Layout>
      <AnimatedRoutes />
    </Layout>
  )
}

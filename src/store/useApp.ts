import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { getAutoQuality, webglAvailable, type Quality } from '@/lib/quality'

type QualityPref = 'auto' | Quality

interface AppState {
  qualityPref: QualityPref
  soundOn: boolean
  setQualityPref: (q: QualityPref) => void
  toggleSound: () => void
}

export const useApp = create<AppState>()(
  persist(
    (set) => ({
      qualityPref: 'high',
      soundOn: false,
      setQualityPref: (qualityPref) => set({ qualityPref }),
      toggleSound: () => set((s) => ({ soundOn: !s.soundOn })),
    }),
    {
      name: 'time-guard:prefs',
      // v3: o padrão agora é o modo Cinema (ampulheta grande). Descarta o "Leve" que ficou salvo
      // pela detecção automática antiga.
      version: 3,
      migrate: (state) => ({ ...(state as object), qualityPref: 'high' }) as AppState,
    },
  ),
)

/**
 * Qualidade efetiva. O padrão é o Cinema em qualquer aparelho com WebGL (a detecção automática
 * mudava de decisão a cada atualização da página). O modo Leve só entra se você escolher na barra
 * superior, se o navegador não tiver WebGL ou se a cena 3D falhar (a landing cuida disso sozinha).
 */
export function useQuality(): Quality {
  const pref = useApp((s) => s.qualityPref)
  if (pref === 'auto') return getAutoQuality()
  if (pref === 'high') return webglAvailable ? 'high' : 'low'
  return 'low'
}

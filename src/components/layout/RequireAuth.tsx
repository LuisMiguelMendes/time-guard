import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { isSupabaseConfigured } from '@/lib/supabase'
import LoadingHourglass from '@/components/visual/LoadingHourglass'

export default function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (!isSupabaseConfigured) return <Navigate to="/entrar" replace />
  if (loading) return <LoadingHourglass label="Verificando seu selo…" />
  if (!user) return <Navigate to="/entrar" replace state={{ from: location.pathname }} />
  return <>{children}</>
}

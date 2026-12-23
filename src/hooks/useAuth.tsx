import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

interface AuthContextValue {
  session: Session | null
  user: User | null
  loading: boolean
  displayName: string
  avatarUrl: string | null
  signIn: (email: string, password: string) => Promise<void>
  signUp: (name: string, email: string, password: string) => Promise<{ needsConfirmation: boolean }>
  signInGoogle: () => Promise<void>
  signOut: () => Promise<void>
  /** Atualiza nome e foto no perfil (tabela `profiles`) e nos metadados da sessão. */
  updateProfile: (input: { name: string; avatarUrl: string | null }) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let mounted = true

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setSession(data.session)
      setLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
      setLoading(false)
    })

    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const value = useMemo<AuthContextValue>(() => {
    const user = session?.user ?? null
    const meta = (user?.user_metadata ?? {}) as Record<string, string | undefined>
    return {
      session,
      user,
      loading,
      displayName: meta.display_name || meta.full_name || user?.email?.split('@')[0] || 'Guardião',
      // '' = o usuário removeu a foto de propósito (não volta a usar a do Google)
      avatarUrl: (meta.avatar_url !== undefined ? meta.avatar_url : meta.picture) || null,
      async signIn(email, password) {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      },
      async signUp(name, email, password) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: name },
            emailRedirectTo: `${window.location.origin}/estante`,
          },
        })
        if (error) throw error
        return { needsConfirmation: !data.session }
      },
      async signInGoogle() {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: `${window.location.origin}/estante` },
        })
        if (error) throw error
      },
      async signOut() {
        await supabase.auth.signOut()
      },
      async updateProfile({ name, avatarUrl }) {
        if (!user) throw new Error('Faça login para editar o perfil.')
        const display_name = name.trim()
        const { error: dbError } = await supabase
          .from('profiles')
          .update({ display_name, avatar_url: avatarUrl })
          .eq('id', user.id)
        if (dbError) throw dbError
        // mantém a sessão em dia: a barra superior lê nome e foto daqui
        const { error } = await supabase.auth.updateUser({ data: { display_name, avatar_url: avatarUrl ?? '' } })
        if (error) throw error
      },
    }
  }, [session, loading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>')
  return ctx
}

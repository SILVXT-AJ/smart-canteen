import { useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { AuthContext } from './auth-context'

/**
 * Provides Supabase auth session, profile metadata, and auth actions.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)

  useEffect(() => {
    if (!supabase) {
      return undefined
    }

    let isMounted = true

    async function loadProfile(userId) {
      if (!userId) {
        if (isMounted) setProfile(null)
        return
      }
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, role')
        .eq('id', userId)
        .maybeSingle()

      if (!isMounted) return
      if (!error) {
        setProfile(data ?? null)
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      if (!isMounted) return
      const currentSession = data?.session ?? null
      setSession(currentSession)
      loadProfile(currentSession?.user?.id).finally(() => {
        if (isMounted) setLoading(false)
      })
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) return
      setSession(nextSession ?? null)
      loadProfile(nextSession?.user?.id)
    })

    return () => {
      isMounted = false
      listener?.subscription?.unsubscribe()
    }
  }, [])

  async function signIn(email, password) {
    if (!supabase) throw new Error('Supabase is not configured.')
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return data
  }

  async function signUp({ email, password, fullName }) {
    if (!supabase) throw new Error('Supabase is not configured.')
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName?.trim() ?? '' },
      },
    })
    if (error) throw error
    return data
  }

  async function signOut() {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    setSession(null)
    setProfile(null)
  }

  const user = session?.user ?? null
  const displayName =
    profile?.full_name?.trim() ||
    user?.user_metadata?.full_name?.trim() ||
    user?.email ||
    'Student'
  const userInitial = displayName.charAt(0).toUpperCase() || 'S'

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        loading,
        displayName,
        userInitial,
        isAuthenticated: Boolean(user),
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

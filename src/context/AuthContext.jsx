import { useEffect, useState } from 'react'
import { apiFetch } from '../lib/api/client'
import { AuthContext } from './auth-context'

/**
 * Provides local SQLite session state, profile metadata, and auth actions.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    apiFetch('/api/auth/me')
      .then((data) => {
        if (isMounted) setUser(data?.user ?? null)
      })
      .catch(() => {
        if (isMounted) setUser(null)
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  async function signIn(email, password) {
    const data = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    setUser(data?.user ?? null)
    return data
  }

  async function signInAsGuest() {
    const data = await apiFetch('/api/auth/guest', { method: 'POST' })
    setUser(data?.user ?? null)
    return data
  }

  async function signUp({ email, password, fullName }) {
    const data = await apiFetch('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password, fullName }),
    })
    setUser(data?.user ?? null)
    return { user: data?.user ?? null, session: Boolean(data?.user) }
  }

  async function signOut() {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' })
    } finally {
      setUser(null)
    }
  }

  const displayName = user?.full_name?.trim() || user?.email || 'Student'
  const userInitial = displayName.charAt(0).toUpperCase() || 'S'

  return (
    <AuthContext.Provider
      value={{
        session: user ? { user } : null,
        user,
        profile: user,
        loading,
        displayName,
        userInitial,
        isAuthenticated: Boolean(user),
        signIn,
        signInAsGuest,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

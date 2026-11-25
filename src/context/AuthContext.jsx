import { createContext } from 'react'

const AuthContext = createContext(null)

/** Placeholder provider for authentication state (implemented in Session 3). */
export function AuthProvider({ children }) {
  return <AuthContext.Provider value={null}>{children}</AuthContext.Provider>
}

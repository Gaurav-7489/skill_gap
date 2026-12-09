import { createContext, useContext } from 'react'
import type { Account, Session } from '../types/account'

export const SessionContext = createContext<{
  account: Account | null
  loading: boolean
  signIn: (session: Session) => void
  updateName: (name: string) => void
  signOut: () => Promise<void>
} | null>(null)

export function useSession() {
  const context = useContext(SessionContext)
  if (!context) throw new Error('Session provider is missing.')
  return context
}

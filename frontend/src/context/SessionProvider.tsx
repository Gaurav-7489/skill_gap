import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { refreshSession, sessionApi, setSession } from '../services/api'
import type { Account, Session } from '../types/account'
import { SessionContext } from './session'

export function SessionProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient()
  const [account, setAccount] = useState<Account | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    const onSignedOut = () => { setAccount(null); client.clear() }
    window.addEventListener('skillbridge:signed-out', onSignedOut)
    refreshSession().then((session) => {
      if (active) setAccount(session.user)
    }).catch(() => {
      if (active) setAccount(null)
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false; window.removeEventListener('skillbridge:signed-out', onSignedOut) }
  }, [client])

  function signIn(session: Session) {
    client.clear()
    setSession(session)
    setAccount(session.user)
  }

  function updateName(name: string) {
    setAccount((previous) => previous ? { ...previous, name } : null)
  }

  async function signOut() {
    await sessionApi.post('/auth/logout')
    setSession()
    client.clear()
    setAccount(null)
  }

  return <SessionContext.Provider value={{ account, loading, signIn, signOut, updateName }}>{children}</SessionContext.Provider>
}

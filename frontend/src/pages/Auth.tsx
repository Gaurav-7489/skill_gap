import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { useId, useState } from 'react'
import { useForm, type UseFormRegisterReturn } from 'react-hook-form'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { z } from 'zod'
import { Brand, Field, Loading, Problem } from '../components/UI'
import { useSession } from '../context/session'
import { sessionApi } from '../services/api'
import type { Session } from '../types/account'

const fields = z.object({ name: z.string(), email: z.email(), password: z.string().min(1).max(128) })
type Fields = z.infer<typeof fields>

function AuthFrame({ children }: { children: React.ReactNode }) {
  return <main className="auth-frame">
    <section className="auth-screen" aria-labelledby="auth-title">
      <header className="auth-brand"><Brand /></header>
      <div className="auth-form">{children}</div>
    </section>
    <div className="auth-artwork" aria-hidden="true" />
  </main>
}

function PasswordField({ registration, hint, creating }: {
  registration: UseFormRegisterReturn<'password'>; hint?: string; creating: boolean
}) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  return <div className="field">
    <label htmlFor={id}>Password</label>
    <div className="password-control">
      <input id={id} type={visible ? 'text' : 'password'} required autoComplete={creating ? 'new-password' : 'current-password'}
        aria-describedby={hint ? `${id}-help` : undefined} {...registration} />
      <button className="icon-button" type="button" aria-label={visible ? 'Hide password' : 'Show password'}
        aria-controls={id} onClick={() => setVisible(!visible)}>
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
    {hint && <small id={`${id}-help`}>{hint}</small>}
  </div>
}

export function AuthPage({ register = false }: { register?: boolean }) {
  const { account, loading, signIn } = useSession()
  const location = useLocation()
  const [error, setError] = useState<unknown>()
  const [startingGuest, setStartingGuest] = useState(false)
  const form = useForm<Fields>({ resolver: zodResolver(fields), defaultValues: { name: '', email: '', password: '' } })
  if (loading) return <main className="auth-loading"><Loading /></main>
  if (account) {
    if (account.is_guest) return <Navigate to="/" replace />
    const destination = register ? '/profile' : (location.state?.from || (account.role === 'admin' ? '/admin' : '/'))
    return <Navigate to={destination} replace />
  }
  const submit = form.handleSubmit(async (values) => {
    if (startingGuest) return
    setError(undefined)
    if (register && (values.name.trim().length < 2 || values.password.length < 10)) {
      if (values.name.trim().length < 2) form.setError('name', { message: 'Enter at least two characters.' })
      if (values.password.length < 10) form.setError('password', { message: 'Use at least 10 characters.' })
      return
    }
    try {
      const { data } = await sessionApi.post<Session>(register ? '/auth/register' : '/auth/login', values)
      signIn(data)
    } catch (failure) { setError(failure) }
  })
  async function skipLogin() {
    setStartingGuest(true)
    setError(undefined)
    try {
      const { data } = await sessionApi.post<Session>('/auth/guest')
      signIn(data)
    } catch (failure) {
      setError(failure)
    } finally {
      setStartingGuest(false)
    }
  }
  return <AuthFrame><h1 id="auth-title">{register ? 'Create your account' : 'Sign in'}</h1>
    <form onSubmit={submit} className="form-stack">
      {error != null && <Problem error={error} />}
      {register && <Field label="Full name" hint={form.formState.errors.name?.message}><input autoComplete="name" required maxLength={120} {...form.register('name')} /></Field>}
      <Field label="Email address" hint={form.formState.errors.email?.message}><input type="email" autoComplete="email" required {...form.register('email')} /></Field>
      <PasswordField registration={form.register('password')} creating={register}
        hint={form.formState.errors.password?.message || (register ? 'At least 10 characters.' : undefined)} />
      {!register && <Link to="/reset" className="inline-link trace-link">Forgot your password?</Link>}
      <button className="button primary full" disabled={startingGuest || form.formState.isSubmitting}>{register ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></button>
    </form>
    <div className="auth-switch"><Link className="trace-link" to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create an account'}</Link>
      {!register && <button className="button secondary" type="button" disabled={startingGuest || form.formState.isSubmitting} aria-busy={startingGuest}
        onClick={skipLogin}>{startingGuest ? 'Opening workspace…' : 'Skip login'} <ArrowRight size={15} aria-hidden="true" /></button>}
    </div>
  </AuthFrame>
}

export function ResetPage() {
  const [token, setToken] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState<unknown>()
  const [busy, setBusy] = useState(false)
  const [resetting, setResetting] = useState(false)
  return <AuthFrame><h1 id="auth-title">Reset your password</h1>
    <form className="form-stack" onSubmit={async (event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      setBusy(true); setError(undefined)
      try {
        if (resetting) {
          await sessionApi.post('/auth/reset', { token, password: data.get('password') })
          setToken(''); setResetting(false); setMessage('Password updated. You can sign in.')
        } else {
          const result = await sessionApi.post('/auth/forgot', { email: data.get('email') })
          setMessage(result.data.message)
          if (result.data.development_token) { setToken(result.data.development_token); setResetting(true) }
        }
      } catch (failure) { setError(failure) }
      finally { setBusy(false) }
    }}>
      {error != null && <Problem error={error} />}{message && <p role="status">{message}</p>}
      {resetting ? <><Field label="Reset token"><input value={token} onChange={(event) => setToken(event.target.value)} required /></Field>
        <Field label="New password"><input name="password" type="password" autoComplete="new-password" required minLength={10} maxLength={128} /></Field></>
        : <Field label="Email address"><input name="email" type="email" autoComplete="email" required /></Field>}
      <button className="button primary" disabled={busy}>{resetting ? 'Change password' : 'Request a reset'}</button>
      {!resetting && <button type="button" className="button secondary" onClick={() => { setResetting(true); setMessage('') }}>Enter a reset token</button>}
    </form><p className="auth-switch"><Link to="/login">Back to sign in</Link></p>
  </AuthFrame>
}

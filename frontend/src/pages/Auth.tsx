import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, Compass } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Brand, Field, Loading, Problem } from '../components/UI'
import { useSession } from '../context/session'
import { sessionApi } from '../services/api'
import type { Session } from '../types/account'

const fields = z.object({ name: z.string(), email: z.email(), password: z.string().min(1).max(128) })
type Fields = z.infer<typeof fields>

function AuthFrame({ children }: { children: React.ReactNode }) {
  return <main className="auth-frame"><aside className="auth-story"><Brand /><div className="auth-story-body"><Compass size={40} strokeWidth={1.4} />
    <h2>Make a plan for your next role.</h2><p>See which skills you already bring, what to learn next, and how your preparation is progressing.</p>
    <ol><li>Understand your resume</li><li>Explore roles and skill gaps</li><li>Build a weekly practice plan</li></ol>
  </div></aside><section className="auth-screen"><div className="auth-form"><span className="auth-mobile-brand"><Brand /></span>{children}</div></section></main>
}

export function AuthPage({ register = false }: { register?: boolean }) {
  const { account, loading, signIn } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState<unknown>()
  const form = useForm<Fields>({ resolver: zodResolver(fields), defaultValues: { name: '', email: '', password: '' } })
  if (loading) return <main className="auth-loading"><Loading /></main>
  if (account) return <Navigate to="/" replace />
  const submit = form.handleSubmit(async (values) => {
    setError(undefined)
    if (register && (values.name.trim().length < 2 || values.password.length < 10)) {
      if (values.name.trim().length < 2) form.setError('name', { message: 'Enter at least two characters.' })
      if (values.password.length < 10) form.setError('password', { message: 'Use at least 10 characters.' })
      return
    }
    try {
      const { data } = await sessionApi.post<Session>(register ? '/auth/register' : '/auth/login', values)
      signIn(data)
      navigate(register ? '/profile' : (location.state?.from || (data.user.role === 'admin' ? '/admin' : '/')), { replace: true })
    } catch (failure) { setError(failure) }
  })
  return <AuthFrame><h1>{register ? 'Create your account' : 'Sign in to SkillBridge'}</h1>
    <p>{register ? 'Set up your career planning workspace.' : 'Pick up where you left off.'}</p>
    <form onSubmit={submit} className="form-stack">
      {error != null && <Problem error={error} />}
      {register && <Field label="Full name" hint={form.formState.errors.name?.message}><input autoComplete="name" required maxLength={120} {...form.register('name')} /></Field>}
      <Field label="Email address" hint={form.formState.errors.email?.message}><input type="email" autoComplete="email" required {...form.register('email')} /></Field>
      <Field label="Password" hint={form.formState.errors.password?.message || (register ? 'At least 10 characters.' : undefined)}><input type="password" required
        autoComplete={register ? 'new-password' : 'current-password'} {...form.register('password')} /></Field>
      {!register && <Link to="/reset" className="inline-link">Forgot your password?</Link>}
      <button className="button primary full" disabled={form.formState.isSubmitting}>{register ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></button>
    </form>
    <p className="auth-switch">{register ? 'Already registered? ' : 'New to SkillBridge? '}<Link to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create an account'}</Link></p>
  </AuthFrame>
}

export function ResetPage() {
  const [token, setToken] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState<unknown>()
  const [busy, setBusy] = useState(false)
  const [resetting, setResetting] = useState(false)
  return <AuthFrame><h1>Reset your password</h1><p>{resetting ? 'Enter your reset token and choose a new password.' : 'Enter the email address associated with your account.'}</p>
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

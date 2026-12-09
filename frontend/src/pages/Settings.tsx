import { useState } from 'react'
import { Link } from 'react-router-dom'
import { DataState, formatDate } from '../components/Domain'
import { Empty, Field, PageHeading, Panel, Tag } from '../components/UI'
import { useSession } from '../context/session'
import { useData, useSave } from '../hooks/data'
import { api } from '../services/api'
import type { Notification } from '../types/domain'

export default function SettingsPage() {
  const { account, signOut } = useSession()
  const notifications = useData<Notification[]>('/notifications')
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const change = useSave(async () => {
    await api.post('/auth/change-password', { current_password: current, password })
    await signOut()
  }, { message: 'Password updated. Sign in with your new password.' })
  const read = useSave((id: number | null) => api.patch(id ? `/notifications/${id}/read` : '/notifications/read-all'))
  return <><PageHeading title="Settings">Manage account security and review workspace notifications.</PageHeading><div className="split equal">
    <Panel title="Account security"><form className="form-stack" onSubmit={(event) => { event.preventDefault(); change.mutate() }}>
      <p className="muted">Signed in as {account?.email}.</p>
      <Field label="Current password"><input type="password" autoComplete="current-password" required maxLength={128} value={current} onChange={(e) => setCurrent(e.target.value)} /></Field>
      <Field label="New password" hint="At least 10 characters."><input type="password" autoComplete="new-password" required minLength={10} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
      <div><button className="button primary" disabled={change.isPending}>Change password</button></div>
    </form></Panel>
    <div id="notifications"><Panel title="Notifications" action={<button className="button secondary" disabled={read.isPending || !notifications.data?.some((item) => !item.read)}
      onClick={() => read.mutate(null)}>Mark all read</button>}><DataState query={notifications}>{(items) => items.length ?
      <ul className="table-list">{items.map((item) => <li key={item.id}><div><Link to={item.path} className="inline-link">{item.message}</Link><small>{formatDate(item.created_at)}</small></div>
        {item.read ? <Tag>Read</Tag> : <button className="button secondary" disabled={read.isPending} onClick={() => read.mutate(item.id)}>Mark read</button>}</li>)}</ul>
      : <Empty title="No notifications">New analyses and reports will appear here.</Empty>}</DataState></Panel></div>
  </div></>
}

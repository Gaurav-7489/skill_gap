import { BriefcaseBusiness, ClipboardList, FileText, Flag, Mic, Plus, ScanLine, ShieldCheck, Users } from 'lucide-react'
import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { DataState, formatDate, Paging } from '../components/Domain'
import { Empty, Field, PageHeading, Panel, Tag } from '../components/UI'
import { useSession } from '../context/session'
import { useData, useSave } from '../hooks/data'
import { api } from '../services/api'
import type { Career, Skill } from '../types/domain'

type Entity = 'jobs' | 'skills' | 'resources' | 'questions'
type Row = { id: number } & Record<string, string | number | boolean | string[] | number[] | null>
type Input = Omit<Row, 'id'>
type FieldSpec = { key: string; label: string; kind?: 'long' | 'role' | 'skill' | 'skills' | 'number' | 'list' | 'bool'; options?: string[] }
const fields: Record<Entity, FieldSpec[]> = {
  jobs: [{ key: 'title', label: 'Job title' }, { key: 'company', label: 'Company' }, { key: 'location', label: 'Location' },
    { key: 'level', label: 'Experience level', options: ['Internship', 'Entry level', 'Associate', 'Mid level', 'Senior'] },
    { key: 'description', label: 'Description', kind: 'long' }, { key: 'role_id', label: 'Career role', kind: 'role' },
    { key: 'required_ids', label: 'Required skills', kind: 'skills' }, { key: 'optional_ids', label: 'Optional skills', kind: 'skills' },
    { key: 'sample', label: 'Sample listing', kind: 'bool' }],
  skills: [{ key: 'name', label: 'Skill name' }, { key: 'category', label: 'Category' },
    { key: 'difficulty', label: 'Difficulty (1–3)', kind: 'number' }, { key: 'aliases', label: 'Aliases, separated by commas', kind: 'list' }],
  resources: [{ key: 'title', label: 'Resource title' }, { key: 'url', label: 'HTTPS resource URL' }, { key: 'skill_id', label: 'Related skill', kind: 'skill' }],
  questions: [{ key: 'role_id', label: 'Career role', kind: 'role' }, { key: 'prompt', label: 'Question prompt', kind: 'long' },
    { key: 'difficulty', label: 'Difficulty', options: ['Beginner', 'Intermediate', 'Advanced'] },
    { key: 'category', label: 'Question category', options: ['Technical', 'HR', 'Behavioural', 'Situational'] },
    { key: 'concepts', label: 'Rubric concepts, separated by commas', kind: 'list' }, { key: 'exemplar', label: 'Example answer', kind: 'long' }],
}
const names: Record<Entity, string> = { jobs: 'Job listings', skills: 'Skill taxonomy', resources: 'Learning resources', questions: 'Interview questions' }

const statIcons = {
  users: Users, jobs: BriefcaseBusiness, skills: ScanLine, resumes: FileText,
  interviews: Mic, applications: ClipboardList, reports: Flag,
}
const numberFormat = new Intl.NumberFormat()

function CatalogueEditor({ entity, row, close }: { entity: Entity; row?: Row; close: () => void }) {
  const roles = useData<Career[]>('/careers')
  const skills = useData<Skill[]>('/skills')
  const [input, setInput] = useState<Input>(row ? { ...row } : entity === 'jobs' ? { sample: true } : entity === 'skills' ? { difficulty: 2 } : {})
  const [lists, setLists] = useState<Record<string, string>>(() => Object.fromEntries(fields[entity].filter((field) => field.kind === 'list')
    .map(({ key }) => [key, ((row?.[key] ?? []) as string[]).join(', ')])))
  const save = useSave((payload: Input) => row ? api.put(`/admin/catalogue/${entity}/${row.id}`, payload) : api.post(`/admin/catalogue/${entity}`, payload),
    { message: 'Catalogue entry saved.', onSaved: close })
  const remove = useSave(() => api.delete(`/admin/catalogue/${entity}/${row?.id}`), { message: 'Catalogue entry deleted.', onSaved: close })
  const set = (key: string, value: Input[string]) => setInput({ ...input, [key]: value })
  return <Panel title={row ? 'Edit catalogue entry' : 'New catalogue entry'}><form className="form-stack" onSubmit={(event) => {
    event.preventDefault()
    const values = Object.fromEntries(Object.entries(lists).map(([key, value]) => [key, value.split(',').map((item) => item.trim()).filter(Boolean)]))
    save.mutate({ ...input, ...values })
  }}>
    {fields[entity].map((field) => {
      const { key, label, kind, options } = field
      const value = input[key] == null ? '' : String(input[key])
      if (kind === 'bool') return <label className="check-label" key={key}><input type="checkbox" checked={Boolean(input[key])} onChange={(event) => set(key, event.target.checked)} /> {label}</label>
      if (kind === 'skills') return <Field key={key} label={label} hint="Use Ctrl or Command to select multiple skills."><select multiple size={5}
        value={(input[key] as number[] | undefined)?.map(String) ?? []} onChange={(event) => set(key, [...event.target.selectedOptions].map((item) => Number(item.value)))}>
        {skills.data?.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
      if (kind === 'skill' || kind === 'role' || options) {
        const items = options?.map((option) => ({ id: option, name: option })) ?? (kind === 'role' ? roles.data : skills.data) ?? []
        return <Field key={key} label={label}><select value={value} required={kind !== 'role' || entity !== 'jobs'}
          onChange={(event) => set(key, options ? event.target.value : Number(event.target.value) || null)}>
          <option value="">Choose an option</option>{items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
      }
      return <Field key={key} label={label}>{kind === 'long' ? <textarea required value={value} onChange={(event) => set(key, event.target.value)} /> :
        kind === 'list' ? <input value={lists[key]} required={key === 'concepts'} onChange={(event) => setLists({ ...lists, [key]: event.target.value })} /> :
          <input required type={kind === 'number' ? 'number' : key === 'url' ? 'url' : 'text'} min={kind === 'number' ? 1 : undefined} max={kind === 'number' ? 3 : undefined}
            value={value} onChange={(event) => set(key, kind === 'number' ? Number(event.target.value) : event.target.value)} />}</Field>
    })}
    <div className="actions"><button className="button primary" disabled={save.isPending}>Save entry</button><button type="button" className="button secondary" onClick={close}>Cancel</button>
      {row && <button type="button" className="button danger" disabled={remove.isPending} onClick={() => { if (window.confirm('Delete this catalogue entry?')) remove.mutate() }}>Delete entry</button>}</div>
  </form></Panel>
}

function Catalogue({ entity }: { entity: Entity }) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const list = useData<{ items: Row[]; total: number }>(`/admin/catalogue/${entity}?page=${page}&search=${encodeURIComponent(search)}`)
  const detail = useData<Row>(typeof editing === 'number' ? `/admin/catalogue/${entity}/${editing}` : null)
  return <div className="split equal"><Panel title={names[entity]} action={<button className="button primary" onClick={() => setEditing('new')}><Plus size={16} /> Add entry</button>}>
    <div className="stack"><Field label="Search catalogue"><input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} /></Field>
    <DataState query={list}>{(data) => <><ul className="table-list">{data.items.map((row) => <li key={row.id}><div><strong>{row.title ?? row.name ?? row.prompt}</strong>
      <small>{row.company ?? row.category ?? row.url}</small></div><button className="button secondary" onClick={() => setEditing(row.id)}>Edit</button></li>)}</ul>
      <Paging page={page} limit={20} total={data.total} set={setPage} /></>}</DataState></div>
  </Panel>{editing === 'new' ? <CatalogueEditor key="new" entity={entity} close={() => setEditing(null)} /> : typeof editing === 'number' ?
    <DataState query={detail}>{(row) => <CatalogueEditor key={row.id} row={row} entity={entity} close={() => setEditing(null)} />}</DataState> :
    <Panel><Empty title="Choose an entry to edit" icon={ClipboardList} /></Panel>}</div>
}

function Accounts() {
  type User = { id: number; name: string; email: string; role: string; active: boolean }
  const { account } = useSession()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const users = useData<User[]>(`/admin/users?page=${page}&search=${encodeURIComponent(search)}`)
  const state = useSave((user: User) => api.patch(`/admin/users/${user.id}`, { active: !user.active }), { message: 'Account status updated.' })
  return <Panel title="Users"><div className="stack">
    <Field label="Search names or email addresses"><input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} /></Field>
    <DataState query={users}>{(items) => <><ul className="table-list">{items.map((user) => <li key={user.id}><div><strong>{user.name}</strong><small>{user.email} · {user.role}</small></div>
      <Tag tone={user.active ? 'good' : 'attention'}>{user.active ? 'Active' : 'Inactive'}</Tag>
      {account?.id !== user.id && <button className="button secondary" disabled={state.isPending} onClick={() => state.mutate(user)}>{user.active ? 'Deactivate' : 'Activate'}</button>}</li>)}</ul>
      <div className="paging"><span>Page {page}</span><div className="actions"><button className="button secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <button className="button secondary" disabled={items.length < 25} onClick={() => setPage(page + 1)}>Next</button></div></div></>}</DataState>
  </div></Panel>
}

function Reports() {
  type Report = { id: number; reason: string; status: string; kind: string; target_id: number; created_at: string }
  const reports = useData<Report[]>('/admin/reports')
  const update = useSave(({ id, status }: { id: number; status: string }) => api.patch(`/admin/reports/${id}`, { status }), { message: 'Report updated.' })
  return <Panel title="Reported content"><DataState query={reports}>{(items) => items.length ? <ul className="table-list">{items.map((item) =>
    <li key={item.id}><div><strong>{item.reason}</strong><small>{item.kind} #{item.target_id} · {formatDate(item.created_at)}</small></div>
      <Field label={`Report ${item.id} status`}><select value={item.status} disabled={update.isPending} onChange={(event) => update.mutate({ id: item.id, status: event.target.value })}>
        <option>Open</option><option>Reviewed</option><option>Dismissed</option></select></Field></li>)}</ul> :
    <Empty title="No reported content" />}</DataState></Panel>
}

function Log() {
  const log = useData<{ id: number; actor_id: number | null; action: string; target: string; created_at: string }[]>('/admin/activities')
  return <Panel title="Administrative activity"><DataState query={log}>{(items) => items.length ? <ul className="table-list">{items.map((item) =>
    <li key={item.id}><div><strong>{item.action}</strong><small>{item.target} · Administrator {item.actor_id ?? 'removed'}</small></div><Tag>{formatDate(item.created_at)}</Tag></li>)}</ul> :
    <Empty title="No administrative actions recorded" />}</DataState></Panel>
}

export default function AdminPage() {
  const { account } = useSession()
  const [tab, setTab] = useState<Entity | 'overview' | 'users' | 'reports' | 'log'>('overview')
  const stats = useData<Record<string, number>>(account?.role === 'admin' ? '/admin' : null)
  if (account?.role !== 'admin') return <Navigate to="/" replace />
  const tabs = [['overview', 'Overview'], ['users', 'Users'], ...Object.entries(names), ['reports', 'Reports'], ['log', 'Activity log']] as const
  return <><PageHeading icon={ShieldCheck} title="Administration" action={<Tag tone="info"><ShieldCheck size={16} /> Administrator</Tag>} />
    <div className="segmented admin-tabs" aria-label="Administration section">{tabs.map(([key, label]) => <button key={key} aria-pressed={tab === key}
      className={tab === key ? 'selected' : ''} onClick={() => setTab(key as typeof tab)}>{label}</button>)}</div>
    {tab === 'overview' ? <DataState query={stats}>{(data) => <div className="admin-metrics">{Object.entries(data).map(([key, value]) => {
      const Icon = statIcons[key as keyof typeof statIcons] ?? ShieldCheck
      return <div className="admin-metric" key={key}>
        <span className="feature-icon"><Icon size={20} aria-hidden="true" /></span>
        <strong>{numberFormat.format(value)}</strong><span className="capitalize">{key}</span>
      </div>
    })}</div>}</DataState> :
      tab === 'users' ? <Accounts /> : tab === 'reports' ? <Reports /> : tab === 'log' ? <Log /> : <Catalogue entity={tab} key={tab} />}
  </>
}

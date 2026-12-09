import { Columns3, List, Plus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DataState, formatDate } from '../components/Domain'
import { Empty, Field, PageHeading, Panel, Tag } from '../components/UI'
import { useData, useSave } from '../hooks/data'
import { api } from '../services/api'
import { statuses, type Application, type Applications, type Job, type Status } from '../types/domain'
import { toBoard } from '../utils/applications'

type Editable = Pick<Application, 'company' | 'title' | 'status' | 'job_id' | 'description' | 'notes' | 'application_date' | 'interview_date'>
const initial: Editable = { company: '', title: '', status: 'Saved', job_id: null, description: '', notes: '', application_date: null, interview_date: null }

function Editor({ input, id, close }: { input: Editable; id?: number; close: () => void }) {
  const detail = useData<Application>(id ? `/applications/${id}` : null)
  const [values, setValues] = useState(input)
  const set = <K extends keyof Editable>(key: K, value: Editable[K]) => setValues({ ...values, [key]: value })
  const save = useSave((payload: Editable) => id ? api.put(`/applications/${id}`, payload) : api.post('/applications', payload),
    { message: 'Application saved.', onSaved: close })
  const remove = useSave(() => api.delete(`/applications/${id}`), { message: 'Application deleted.', onSaved: close })
  return <Panel title={id ? 'Edit application' : 'Add an application'}><form className="form-stack" onSubmit={(event) => {
    event.preventDefault(); save.mutate(values)
  }}>
    <div className="grid-two"><Field label="Company"><input required maxLength={110} value={values.company} onChange={(event) => set('company', event.target.value)} /></Field>
      <Field label="Job title"><input required maxLength={140} value={values.title} onChange={(event) => set('title', event.target.value)} /></Field></div>
    <Field label="Status"><select value={values.status} onChange={(event) => set('status', event.target.value as Status)}>
      {statuses.map((status) => <option key={status}>{status}</option>)}</select></Field>
    <div className="grid-two"><Field label="Application date"><input type="date" value={values.application_date ?? ''} onChange={(event) => set('application_date', event.target.value || null)} /></Field>
      <Field label="Interview date"><input type="date" value={values.interview_date ?? ''} onChange={(event) => set('interview_date', event.target.value || null)} /></Field></div>
    <Field label="Job description"><textarea maxLength={12000} value={values.description} onChange={(event) => set('description', event.target.value)} /></Field>
    <Field label="Personal notes"><textarea maxLength={12000} value={values.notes} onChange={(event) => set('notes', event.target.value)} /></Field>
    <div className="actions"><button className="button primary" disabled={save.isPending}>Save application</button><button type="button" className="button secondary" onClick={close}>Cancel</button>
      {id && <button type="button" className="button danger" disabled={remove.isPending} onClick={() => { if (window.confirm('Delete this application and its history?')) remove.mutate() }}>Delete application</button>}</div>
  </form>
  {id && <DataState query={detail}>{(data) => <div className="stack section-top"><h3>Application history</h3><ul className="table-list">
    {data.history?.map((item) => <li key={item.id}><div><strong>{item.action}</strong><small>{formatDate(item.created_at)}</small></div><Tag>{item.status}</Tag></li>)}</ul></div>}</DataState>}
  </Panel>
}

export default function ApplicationsPage() {
  const [params, setParams] = useSearchParams()
  const jobId = Number(params.get('job')) || null
  const job = useData<Job>(jobId ? `/jobs/${jobId}` : null)
  const results = useData<Applications>('/applications')
  const [view, setView] = useState<'list' | 'board'>('list')
  const [editor, setEditor] = useState<{ input: Editable; id?: number; key: string }>()
  const edit = (item: Application) => setEditor({ input: item, id: item.id, key: `id-${item.id}` })
  const add = (linked?: Pick<Job, 'id' | 'company' | 'title' | 'description'>) => {
    setParams({})
    setEditor({ input: linked ? { ...initial, company: linked.company, title: linked.title, description: linked.description, job_id: linked.id } : initial, key: linked ? `job-${linked.id}` : 'new' })
  }
  const move = useSave(({ id, status }: { id: number; status: Status }) => api.patch(`/applications/${id}/status`, { status }),
    { message: 'Application status updated.' })
  return <><PageHeading title="Application tracker" action={<button className="button primary" onClick={() => add()}><Plus size={17} /> Add application</button>}>
    Track saved jobs, applications and interview dates in one place.</PageHeading>
    <div className="stack">
      {jobId && <DataState query={job}>{(item) => <Editor key={`linked-${item.id}`} input={{ ...initial, company: item.company, title: item.title, description: item.description,
        job_id: item.id }} close={() => setParams({})} />}</DataState>}
      {editor && <Editor key={editor.key} input={editor.input} id={editor.id} close={() => setEditor(undefined)} />}
      <DataState query={results}>{(data) => <>
        <div className="metric-strip">{statuses.map((status) => <div key={status}><span>{status}</span><strong>{data.stats[status]}</strong></div>)}</div>
        <Panel title="Applications" action={<div className="segmented plain" aria-label="Application view">
          <button aria-pressed={view === 'list'} className={view === 'list' ? 'selected' : ''} onClick={() => setView('list')}><List size={16} /> List</button>
          <button aria-pressed={view === 'board'} className={view === 'board' ? 'selected' : ''} onClick={() => setView('board')}><Columns3 size={16} /> Board</button></div>}>
          {view === 'board' ? <div className="board">{toBoard(data.items).map(({ status, entries }) => <section key={status} className="board-lane">
            <h3>{status} <Tag>{data.stats[status]}</Tag></h3>
            {entries.map((item) => <article key={item.id} className="board-item">
              <button className="inline-link" onClick={() => edit(item)}>{item.title}</button><small>{item.company}</small>
              <Field label={`Move ${item.title}`}><select value={item.status} disabled={move.isPending} onChange={(event) => move.mutate({ id: item.id, status: event.target.value as Status })}>
                {statuses.map((type) => <option key={type}>{type}</option>)}</select></Field>
            </article>)}
          </section>)}</div> : data.items.length ? <ul className="table-list">{data.items.map((item) => <li key={item.id}>
            <div><strong>{item.title}</strong><small>{item.company}{item.interview_date ? ` · Interview ${formatDate(item.interview_date)}` : ''}</small></div>
            <Tag tone={item.status === 'Selected' ? 'good' : 'info'}>{item.status}</Tag><button className="button secondary" onClick={() => edit(item)}>Edit</button>
          </li>)}</ul> : <Empty title="No applications yet">Add a job you plan to apply for.</Empty>}
        </Panel>
        <Panel title="Saved listings">{data.saved.length ? <ul className="table-list">{data.saved.map((item) => <li key={item.id}>
          <div><strong>{item.title}</strong><small>{item.company}</small></div><button className="button secondary" onClick={() => add(item)}>Create application</button></li>)}</ul>
          : <Empty title="No saved listings" to="/jobs" action="Browse jobs" />}</Panel>
      </>}</DataState>
    </div>
  </>
}

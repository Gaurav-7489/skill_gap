import { Bookmark, BriefcaseBusiness, MapPin, Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Chips, DataState, MatchDetails, Paging, RoleSelect } from '../components/Domain'
import { Empty, Field, PageHeading, Panel, Tag } from '../components/UI'
import { useData, useSave } from '../hooks/data'
import { api } from '../services/api'
import type { Career, Job, JobPage, Match, ResumeSummary } from '../types/domain'

const levels = ['Internship', 'Entry level', 'Associate', 'Mid level', 'Senior']

function ResumeChoice({ value, set }: { value: number | null; set: (value: number | null) => void }) {
  const resumes = useData<ResumeSummary[]>('/resumes')
  return <DataState query={resumes}>{(items) => <Field label="Resume evidence"><select value={value ?? ''} onChange={(event) => set(Number(event.target.value) || null)}>
    <option value="">Use most recent resume and profile skills</option>{items.map((item) => <option key={item.id} value={item.id}>{item.filename}</option>)}
  </select></Field>}</DataState>
}

function ReportJob({ id }: { id: number }) {
  const [reason, setReason] = useState('')
  const report = useSave(() => api.post('/notifications/reports', { kind: 'job', target_id: id, reason }), {
    message: 'Report sent to the catalogue administrators.', onSaved: () => setReason(''),
  })
  return <details className="disclosure"><summary>Report an issue with this listing</summary>
    <form className="form-stack" onSubmit={(event) => { event.preventDefault(); report.mutate() }}>
      <Field label="What is wrong with this listing?"><textarea required minLength={5} maxLength={2000} value={reason} onChange={(event) => setReason(event.target.value)} /></Field>
      <div><button className="button secondary" disabled={report.isPending}>Send report</button></div>
    </form>
  </details>
}

function JobDetails({ job, onMatch }: { job: Job; onMatch: (data: Match) => void }) {
  const [resumeId, setResumeId] = useState<number | null>(null)
  const match = useSave(async () => (await api.post<Match>(`/jobs/${job.id}/match`, { resume_id: resumeId })).data,
    { message: 'Match analysis saved.', onSaved: onMatch })
  const save = useSave(() => job.saved ? api.delete(`/jobs/${job.id}/saved`) : api.put(`/jobs/${job.id}/saved`),
    { message: job.saved ? 'Listing removed from saved jobs.' : 'Listing saved.' })
  return <Panel title={job.title} className="featured-panel"><div className="stack">
    <div className="chips"><Tag>{job.company}</Tag><Tag>{job.level}</Tag>{job.sample && <Tag tone="info">Sample listing</Tag>}</div>
    <p className="muted action-link"><MapPin size={16} />{job.location}</p>
    <p className="preformatted">{job.description}</p>
    <div><h3>Required skills</h3><Chips values={job.required} /></div><div><h3>Optional skills</h3><Chips values={job.optional} /></div>
    <ResumeChoice value={resumeId} set={setResumeId} />
    <div className="actions"><button className="button primary" disabled={match.isPending} onClick={() => match.mutate()}>{match.isPending ? 'Analyzing…' : 'Run match analysis'}</button>
      <button className="button secondary" aria-pressed={job.saved} disabled={save.isPending} onClick={() => save.mutate()}><Bookmark size={17} /> {job.saved ? 'Unsave job' : 'Save job'}</button>
      <Link className="inline-link" to={`/applications?job=${job.id}`}>Track application</Link></div>
    <ReportJob id={job.id} />
  </div></Panel>
}

function Custom({ onMatch }: { onMatch: (data: Match) => void }) {
  const [resumeId, setResumeId] = useState<number | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const match = useSave(async () => (await api.post<Match>('/jobs/custom-match', { title, description, resume_id: resumeId })).data,
    { message: 'Custom match saved.', onSaved: onMatch })
  return <Panel title="Analyze a job description" className="featured-panel"><form className="form-stack" onSubmit={(event) => { event.preventDefault(); match.mutate() }}>
    <Field label="Job title"><input required minLength={2} maxLength={140} value={title} onChange={(event) => setTitle(event.target.value)} /></Field>
    <Field label="Job description" hint="Use a Preferred: or Nice to have: heading to identify optional skills."><textarea required minLength={20} maxLength={12000}
      rows={8} value={description} onChange={(event) => setDescription(event.target.value)} /></Field>
    <ResumeChoice value={resumeId} set={setResumeId} /><div><button className="button primary" disabled={match.isPending}>{match.isPending ? 'Analyzing…' : 'Analyze description'}</button></div>
  </form></Panel>
}

export default function JobsPage() {
  const [params, setParams] = useSearchParams()
  const mode = params.get('mode') === 'custom' ? 'custom' : 'catalogue'
  const selected = Number(params.get('job')) || null
  const [search, setSearch] = useState('')
  const [level, setLevel] = useState('')
  const [location, setLocation] = useState('')
  const [role, setRole] = useState<number | null>(null)
  const [sort, setSort] = useState('title')
  const [saved, setSaved] = useState(false)
  const [page, setPage] = useState(1)
  const [match, setMatch] = useState<Match>()
  const query = new URLSearchParams({ search, level, location, sort, saved_only: String(saved), page: String(page), limit: '8' })
  if (role) query.set('role_id', String(role))
  const jobs = useData<JobPage>(mode === 'catalogue' ? `/jobs?${query}` : null)
  const roles = useData<Career[]>('/careers')
  const detail = useData<Job>(selected && mode === 'catalogue' ? `/jobs/${selected}` : null)
  const history = useData<Match[]>('/jobs/matches')
  const selectJob = (id: number) => { setParams({ job: String(id) }); setMatch(undefined) }
  return <><PageHeading icon={BriefcaseBusiness} title="Job matching" />
    <div className="segmented" aria-label="Job matching mode"><button className={mode === 'catalogue' ? 'selected' : ''} aria-pressed={mode === 'catalogue'} onClick={() => { setParams({}); setMatch(undefined) }}>Sample catalogue</button>
      <button className={mode === 'custom' ? 'selected' : ''} aria-pressed={mode === 'custom'} onClick={() => { setParams({ mode: 'custom' }); setMatch(undefined) }}>Custom description</button></div>
    <div className="split workspace-split"><div className="stack">
      {mode === 'custom' ? <Custom onMatch={setMatch} /> : <>
        <Panel title="Filter listings" className="soft-panel"><div className="form-stack">
          <Field label="Search jobs"><div className="input-icon"><Search size={17} /><input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Job title, skill, or company" /></div></Field>
          <div className="grid-two"><Field label="Experience level"><select value={level} onChange={(e) => { setLevel(e.target.value); setPage(1) }}><option value="">All levels</option>{levels.map((item) => <option key={item}>{item}</option>)}</select></Field>
            <Field label="Location"><input value={location} onChange={(e) => { setLocation(e.target.value); setPage(1) }} placeholder="Remote or a city" /></Field></div>
          <div className="grid-two"><DataState query={roles}>{(items) => <RoleSelect roles={items} value={role} set={(id) => { setRole(id); setPage(1) }} />}</DataState>
            <Field label="Sort by"><select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1) }}><option value="title">Job title</option><option value="newest">Newest listings</option><option value="match">Best match</option></select></Field></div>
          <label className="check-label"><input type="checkbox" checked={saved} onChange={(e) => { setSaved(e.target.checked); setPage(1) }} /> Only saved jobs</label>
        </div></Panel>
        <Panel title="Listings"><DataState query={jobs}>{(result) => <>
          {result.items.length ? <ul className="table-list selectable-list">{result.items.map((item) => <li key={item.id} data-selected={selected === item.id || undefined}>
            <BriefcaseBusiness size={17} /><div><strong>{item.title}</strong><small>{item.company} · {item.location}</small></div>
            {item.match != null && <Tag tone="info">{item.match}%</Tag>}
            <button className="button secondary" disabled={selected === item.id} onClick={() => selectJob(item.id)}>View</button>
          </li>)}</ul> : <Empty title="No matching listings">Adjust the current filters to see more jobs.</Empty>}
          <Paging page={page} limit={result.limit} total={result.total} set={setPage} />
        </>}</DataState></Panel>
      </>}
    </div><div className="stack">{mode === 'catalogue' && (selected ? <DataState query={detail}>{(data) => <JobDetails key={data.id} job={data} onMatch={setMatch} />}</DataState>
      : <Panel title="Listing details"><Empty title="Select a listing" icon={BriefcaseBusiness} /></Panel>)}
      {match && <Panel title="Match breakdown" action={<Link className="inline-link" to={`/builder?match=${match.id}`}>Review resume</Link>}><MatchDetails match={match} /></Panel>}
      <Panel title="Saved analyses"><DataState query={history}>{(items) => items.length ? <ul className="table-list">{items.map((item) => <li key={item.id}><div><strong>{item.title}</strong><small>{item.method}</small></div>
        <Tag tone="info">{item.overall}%</Tag><button className="button secondary" onClick={() => setMatch(item)}>Review</button></li>)}</ul>
        : <Empty title="No analyses yet">Run a match to save a breakdown here.</Empty>}</DataState></Panel></div>
    </div>
  </>
}

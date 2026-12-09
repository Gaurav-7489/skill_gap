import { Download, Eye, FilePlus, FileText, Save, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Chips, DataState } from '../components/Domain'
import { Empty, Field, PageHeading, Panel } from '../components/UI'
import { useData, useSave } from '../hooks/data'
import { api, download, errorMessage } from '../services/api'
import type { Match, ResumeSummary, WeakBullet } from '../types/domain'

const blank = { name: '', contact: '', summary: '', skills: '', experience: '', education: '', projects: '', certifications: '' }
const sections = [
  ['summary', 'Summary', 2000], ['skills', 'Skills', 3000], ['experience', 'Experience', 6000],
  ['education', 'Education', 4000], ['projects', 'Projects', 6000], ['certifications', 'Certifications', 3000],
] as const
type Draft = { id?: number; title: string; template: 'classic' | 'modern'; content: typeof blank }
type Suggestions = { draft: typeof blank; suggestions: string[]; weak_bullets: WeakBullet[]; project_guidance: string; missing_keywords: string[]; resume: string | null }
const newDraft: Draft = { title: 'My resume', template: 'classic', content: blank }

function DraftPreview({ draft }: { draft: Draft }) {
  const { content, template } = draft
  const hasContent = Object.values(content).some((value) => value.trim())
  return <Panel title="Draft preview" className="preview-panel">
    <article className="resume-sheet" data-template={template} aria-label="Resume draft preview">
      {hasContent ? <>
        {content.name && <h3>{content.name}</h3>}
        {content.contact && <p className="resume-contact">{content.contact}</p>}
        {sections.filter(([key]) => content[key].trim()).map(([key, label]) => <section key={key}>
          <h4>{label}</h4><p>{content[key]}</p>
        </section>)}
      </> : <Empty title="Your draft is empty" icon={FileText} />}
    </article>
  </Panel>
}

export default function BuilderPage() {
  const [params, setParams] = useSearchParams()
  const [resume, setResume] = useState('')
  const match = params.get('match') ?? ''
  const drafts = useData<Draft[]>('/resumes/builder/drafts')
  const history = useData<Match[]>('/jobs/matches')
  const resumes = useData<ResumeSummary[]>('/resumes')
  const query = new URLSearchParams()
  if (match) query.set('match_id', match)
  if (resume) query.set('resume_id', resume)
  const suggestions = useData<Suggestions>(`/resumes/builder/suggestions?${query}`)
  const [draft, setDraft] = useState<Draft>(newDraft)
  const update = (key: keyof typeof blank, value: string) => setDraft({ ...draft, content: { ...draft.content, [key]: value } })
  const save = useSave(async (item: Draft) => (await (item.id ? api.put<Draft>(`/resumes/builder/drafts/${item.id}`, item)
    : api.post<Draft>('/resumes/builder/drafts', item))).data, { message: 'Resume draft saved.', onSaved: setDraft })
  const remove = useSave((id: number) => api.delete(`/resumes/builder/drafts/${id}`), { message: 'Draft deleted.', onSaved: () => setDraft(newDraft) })
  return <><PageHeading icon={FileText} title="Resume builder" action={<a href="#draft-preview" className="button secondary preview-jump"><Eye size={16} /> Preview</a>} />
    <div className="split"><Panel title="Resume draft" className="featured-panel" action={<button className="button secondary" onClick={() => setDraft(newDraft)}><FilePlus size={16} /> New draft</button>}>
      <form className="form-stack" onSubmit={(event) => { event.preventDefault(); save.mutate(draft) }}>
        <div className="grid-two"><Field label="Draft title"><input required minLength={2} maxLength={120} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></Field>
          <Field label="PDF template"><select value={draft.template} onChange={(event) => setDraft({ ...draft, template: event.target.value as Draft['template'] })}><option value="classic">Classic</option><option value="modern">Modern blue</option></select></Field></div>
        <div className="grid-two"><Field label="Name on resume"><input maxLength={120} value={draft.content.name} onChange={(event) => update('name', event.target.value)} /></Field>
          <Field label="Contact information"><input maxLength={350} value={draft.content.contact} onChange={(event) => update('contact', event.target.value)} /></Field></div>
        {sections.map(([key, label, limit]) => <Field key={key} label={label}><textarea maxLength={limit} value={draft.content[key]} onChange={(event) => update(key, event.target.value)} /></Field>)}
        <div className="actions"><button className="button primary" disabled={save.isPending}><Save size={16} /> Save draft</button>
          {draft.id && <button className="button secondary" type="button" onClick={() => download(`/resumes/builder/drafts/${draft.id}/pdf`, 'resume.pdf')
            .catch((error) => toast.error(errorMessage(error)))}><Download size={16} /> Export saved PDF</button>}
          {draft.id && <button className="button danger" type="button" disabled={remove.isPending}
            onClick={() => { if (draft.id && window.confirm('Delete this resume draft?')) remove.mutate(draft.id) }}><Trash2 size={16} /> Delete draft</button>}</div>
      </form>
    </Panel><div className="stack">
      <div id="draft-preview" tabIndex={-1}><DraftPreview draft={draft} /></div>
      <Panel title="Improvement review"><div className="stack">
        <DataState query={resumes}>{(items) => <Field label="Resume to review"><select value={resume} onChange={(event) => setResume(event.target.value)}>
          <option value="">Use relevant or most recent resume</option>{items.map((item) => <option key={item.id} value={item.id}>{item.filename}</option>)}
        </select></Field>}</DataState>
        <DataState query={history}>{(items) => <Field label="Compare with a saved match"><select value={match} onChange={(event) =>
          setParams(event.target.value ? { match: event.target.value } : {})}><option value="">No job match selected</option>
          {items.map((item) => <option key={item.id} value={item.id}>{item.title} ({item.overall}%)</option>)}</select></Field>}</DataState>
        <DataState query={suggestions}>{(data) => <div className="stack">
          {data.resume && <small>Source resume: {data.resume}</small>}
          <details className="disclosure"><summary>Project guidance</summary><p>{data.project_guidance}</p></details>
          {data.suggestions.map((item) => <p className="muted" key={item}>{item}.</p>)}
          {data.weak_bullets.map((item, index) => <div className="task-row" key={index}><strong>{item.text}</strong><p className="muted">{item.suggestion}</p></div>)}
          {match && <div><h3>Missing keywords</h3><Chips values={data.missing_keywords} tone="attention" /><small>Include a keyword only when it describes experience you can demonstrate.</small></div>}
          <button className="button secondary" onClick={() => {
            if (Object.values(draft.content).some((value) => value) && !window.confirm('Replace this draft’s editable fields with the source content?')) return
            setDraft({ ...draft, content: data.draft })
          }}>Use source content in draft</button>
        </div>}</DataState>
      </div></Panel>
      <Panel title="Saved drafts"><DataState query={drafts}>{(items) => items.length ?
        <ul className="table-list">{items.map((item) => <li key={item.id}><div><strong>{item.title}</strong><small>{item.template}</small></div>
        <button className="button secondary" onClick={() => setDraft(item)}>Edit</button></li>)}</ul> :
        <Empty title="No drafts saved">Your editable resumes will appear here.</Empty>}</DataState></Panel>
    </div></div>
  </>
}

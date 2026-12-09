import { Check, Download, FileText, Plus, Trash2, UploadCloud, X, FileSearch } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { DataState, formatDate, SkillSelect } from '../components/Domain'
import { Empty, Meter, PageHeading, Panel, ScoreBadge, Tag } from '../components/UI'
import { uploadBody, useData, useSave } from '../hooks/data'
import { api, download, errorMessage } from '../services/api'
import type { Resume, ResumeSummary, Skill } from '../types/domain'

function Corrections({ resume }: { resume: Resume }) {
  const catalogue = useData<Skill[]>('/skills')
  const [chosen, setChosen] = useState(resume.skills.map((skill) => skill.id))
  const [selected, setSelected] = useState<number | null>(null)
  const save = useSave((skill_ids: number[]) => api.put(`/resumes/${resume.id}/skills`, { skill_ids }), { message: 'Resume skills updated.' })
  const names = new Map([...resume.skills, ...(catalogue.data ?? [])].map((skill) => [skill.id, skill.name]))
  return <div className="stack"><div className="chips">{chosen.map((id) => <span key={id} className="tag info">{names.get(id)}
    <button className="chip-remove" type="button" aria-label={`Remove ${names.get(id)}`} onClick={() => setChosen(chosen.filter((item) => item !== id))}><X size={14} /></button></span>)}</div>
    <DataState query={catalogue}>{(skills) => <div className="inline-form"><SkillSelect skills={skills.filter((skill) => !chosen.includes(skill.id))}
      value={selected} set={setSelected} label="Add a skill from the catalogue" /><button className="button secondary" disabled={!selected} onClick={() => {
      if (selected) { setChosen([...chosen, selected]); setSelected(null) }
    }}><Plus size={16} /> Add</button></div>}</DataState>
    <div><button className="button primary" disabled={save.isPending} onClick={() => save.mutate(chosen)}><Check size={16} /> Save and confirm skills</button></div>
  </div>
}

export default function ResumesPage() {
  const list = useData<ResumeSummary[]>('/resumes')
  const [selected, setSelected] = useState<number | null>(null)
  const active = selected ?? list.data?.[0]?.id
  const resume = useData<Resume>(active ? `/resumes/${active}` : null)
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const upload = useSave(async (value: File) => (await api.post<Resume>('/resumes', uploadBody(value))).data, {
    message: 'Resume analyzed.', onSaved: (data) => { setSelected(data.id); setFile(null); if (input.current) input.current.value = '' },
  })
  const remove = useSave((id: number) => api.delete(`/resumes/${id}`), { message: 'Resume deleted.', onSaved: () => setSelected(null) })
  return <><PageHeading icon={FileSearch} title="Resume analyzer" />
    <div className="split workspace-split"><div className="stack"><Panel title="Upload a resume"><form className="form-stack" onSubmit={(event) => {
      event.preventDefault(); if (file) upload.mutate(file)
    }}>
      <label className="resume-drop" data-dragging={dragging || undefined} onDragOver={(event) => {
        event.preventDefault()
        if (!upload.isPending) setDragging(true)
      }} onDragLeave={() => setDragging(false)} onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        if (!upload.isPending) setFile(event.dataTransfer.files[0] ?? null)
      }}>
        <span className="upload-symbol"><UploadCloud size={27} strokeWidth={1.5} aria-hidden="true" /></span>
        <strong>{file?.name ?? 'Choose a file or drop it here'}</strong>
        <small>PDF or DOCX · Up to 5 MB</small>
        <input ref={input} type="file" accept=".pdf,.docx" disabled={upload.isPending}
          aria-label="Resume file" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
      </label>
      <div><button className="button primary full" disabled={!file || upload.isPending}><UploadCloud size={17} /> {upload.isPending ? 'Analyzing…' : 'Upload and analyze'}</button></div>
    </form></Panel>
    <Panel title="Resume history"><DataState query={list}>{(items) => items.length ? <ul className="table-list">{items.map((item) => <li key={item.id}>
      <FileText size={18} /><div><strong>{item.filename}</strong><small>{formatDate(item.created_at)}</small></div>
      <button className="button secondary" disabled={active === item.id} onClick={() => setSelected(item.id)}>View</button></li>)}</ul>
      : <Empty title="No resumes uploaded">Your past uploads will appear here.</Empty>}</DataState></Panel></div>
    <div className="stack">{!active && <Panel title="Resume analysis"><Empty title="Upload a resume to get started" icon={FileSearch} /></Panel>}
      <DataState query={resume}>{(data) => <>
        <Panel title={data.filename}><div className="stack"><div className="match-header"><h3>Resume completeness</h3><ScoreBadge value={data.completeness} /></div>
          <Meter value={data.completeness} /><div className="chips">{Object.entries(data.analysis.checks).map(([label, met]) => <Tag key={label} tone={met ? 'good' : 'attention'}>{label.replaceAll('_', ' ')}</Tag>)}</div>
          <div className="actions"><button className="button secondary" onClick={() => download(`/resumes/${data.id}/source`, data.filename).catch((error) => toast.error(errorMessage(error)))}><Download size={16} /> Download original</button>
          <button className="button danger" disabled={remove.isPending} onClick={() => { if (window.confirm('Delete this resume and its saved matches?')) remove.mutate(data.id) }}><Trash2 size={16} /> Delete resume</button></div>
        </div></Panel>
        <Panel title="Extracted skills"><Corrections key={data.id} resume={data} /></Panel>
        <Panel title="Resume preview"><div className="stack">
          <dl className="detail-list">{(['name', 'email', 'phone'] as const).map((key) => <div key={key}><dt>{key}</dt><dd>{data.analysis[key] ?? 'Undetected'}</dd></div>)}</dl>
          {data.analysis.suggestions.length > 0 && <ul className="text-list">{data.analysis.suggestions.map((item) => <li key={item}>{item}.</li>)}</ul>}
          {Object.entries(data.analysis.sections).filter(([key, lines]) => key !== 'header' && lines.length > 0).map(([key, lines]) =>
            <details key={key} className="disclosure"><summary>{key}</summary><p className="preformatted">{lines.join('\n')}</p></details>)}
          <details className="disclosure"><summary>Extracted text</summary><pre className="preformatted">{data.text}</pre></details>
        </div></Panel>
      </>}</DataState>
    </div></div>
  </>
}

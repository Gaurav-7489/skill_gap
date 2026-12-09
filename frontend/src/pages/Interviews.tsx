import { Mic, Play } from 'lucide-react'
import { useState } from 'react'
import { DataState, formatDate, RoleSelect, ScoreRows, Chips } from '../components/Domain'
import { Empty, Field, PageHeading, Panel, ScoreBadge, SegmentedProgress, Tag } from '../components/UI'
import { useData, useSave } from '../hooks/data'
import { api } from '../services/api'
import type { Profile } from '../types/account'
import type { Career, Difficulty, Interview, InterviewDetail } from '../types/domain'

function SessionView({ session }: { session: InterviewDetail }) {
  const [answer, setAnswer] = useState('')
  const current = session.questions.find((item) => item.answer == null)
  const submit = useSave(({ id, answer }: { id: number; answer: string }) => api.put(`/interviews/${session.id}/answers/${id}`, { answer }),
    { message: 'Answer evaluated.', onSaved: () => setAnswer('') })
  return <div className="stack"><Panel title={session.role} className="featured-panel session-panel" action={<Tag tone="info">{session.difficulty}</Tag>}>
    {current ? <form className="form-stack" onSubmit={(event) => { event.preventDefault(); submit.mutate({ id: current.id, answer }) }}>
      <div className="row-between"><strong>Question {current.position} of {session.questions.length}</strong><Tag>{current.category}</Tag></div>
      <SegmentedProgress steps={session.questions.length} completed={session.questions.filter((question) => question.answer != null).length} label="Interview progress" />
      <p className="interview-prompt">{current.prompt}</p><Field label="Your answer"><textarea required maxLength={6000} rows={6} value={answer} onChange={(event) => setAnswer(event.target.value)} /></Field>
      <div><button className="button primary" disabled={submit.isPending || !answer.trim()}>Submit answer</button></div>
    </form> : session.report && <div className="stack"><div className="match-header"><div><h3>Interview report</h3><p className="muted">{session.report.assessment}</p></div><ScoreBadge value={session.report.overall} /></div>
      <ScoreRows values={session.report.categories} /></div>}
  </Panel>
  {session.questions.filter((item) => item.feedback).map((item) => <Panel title={`Question ${item.position} feedback`} key={item.id} action={<Tag tone="info">{item.feedback?.overall}%</Tag>}>
    {item.feedback && <div className="stack"><p>{item.prompt}</p><details className="disclosure"><summary>Your response</summary><p className="preformatted">{item.answer}</p></details>
      <ScoreRows values={item.feedback.scores} weights={item.feedback.weights} />
      <div><h3>Concepts discussed</h3><Chips values={item.feedback.matched} tone="good" /></div>
      <div><h3>Concepts to review</h3><Chips values={item.feedback.missing} tone="attention" /></div>
      {item.feedback.tips.map((tip) => <p className="muted" key={tip}>{tip}</p>)}
      <details className="disclosure"><summary>Rubric example</summary><p>{item.example}</p></details>
      <small>{item.feedback.assessment}</small>
    </div>}
  </Panel>)}</div>
}

export default function InterviewsPage() {
  const profile = useData<Profile>('/profile')
  const roles = useData<Career[]>('/careers')
  const history = useData<Interview[]>('/interviews')
  const [roleOverride, setRole] = useState<number | null | undefined>()
  const role = roleOverride === undefined ? profile.data?.target_role_id ?? null : roleOverride
  const [difficulty, setDifficulty] = useState<Difficulty>('Beginner')
  const [selected, setSelected] = useState<number>()
  const detail = useData<InterviewDetail>(selected ? `/interviews/${selected}` : null)
  const start = useSave(async (role_id: number) => (await api.post<InterviewDetail>('/interviews', { role_id, difficulty })).data, {
    message: 'Interview started.', onSaved: (session) => setSelected(session.id),
  })
  return <><PageHeading icon={Mic} title="Mock interviews" />
    <div className="split workspace-split"><div className="stack"><Panel title="Start a practice interview" className="soft-panel">
      <form className="form-stack" onSubmit={(event) => { event.preventDefault(); if (role) start.mutate(role) }}>
        <DataState query={roles}>{(items) => <RoleSelect roles={items} value={role} set={setRole} />}</DataState>
        <Field label="Difficulty"><select value={difficulty} onChange={(event) => setDifficulty(event.target.value as Difficulty)}>
          <option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></Field>
        <div><button className="button primary" disabled={!role || start.isPending}><Play size={16} /> Start interview</button></div>
      </form></Panel><Panel title="Interview history"><DataState query={history}>{(items) => items.length ? <ul className="table-list">
        {items.map((item) => <li key={item.id}><Mic size={17} /><div><strong>{item.role}</strong><small>{item.difficulty} · {formatDate(item.created_at)}</small></div>
          {item.overall != null && <Tag tone="info">{item.overall}%</Tag>}
          <button className="button secondary" onClick={() => setSelected(item.id)} disabled={selected === item.id}>{item.finished_at ? 'Review' : 'Continue'}</button></li>)}
      </ul> : <Empty title="No interviews yet">Practice a session to start building your history.</Empty>}</DataState></Panel></div>
      {selected ? <DataState query={detail}>{(data) => <SessionView session={data} key={data.id} />}</DataState> :
        <Panel title="Interview workspace"><Empty title="Choose a role and difficulty" icon={Mic} /></Panel>}
    </div>
  </>
}

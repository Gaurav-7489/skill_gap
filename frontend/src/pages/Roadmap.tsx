import { useQueryClient } from '@tanstack/react-query'
import { ArrowUpRight, CalendarDays, CheckCircle2, Route } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DataState, RoleSelect } from '../components/Domain'
import { Empty, Field, Meter, PageHeading, Panel, Tag } from '../components/UI'
import { useData, useSave } from '../hooks/data'
import { api } from '../services/api'
import type { Profile } from '../types/account'
import type { Career, Roadmap, Task } from '../types/domain'

function Plan({ plan }: { plan: Roadmap }) {
  const [show, setShow] = useState(3)
  const client = useQueryClient()
  const mark = useSave(async ({ id, completed }: { id: number; completed: boolean }) =>
    (await api.patch<Roadmap>(`/roadmaps/${plan.id}/tasks/${id}`, { completed })).data,
  {
    message: 'Learning progress saved.',
    onSaved: (updated) => client.setQueryData<Roadmap[]>(['/roadmaps'], (plans) =>
      plans?.map((item) => item.id === updated.id ? updated : item)),
  })
  const groups = new Map<number, Task[]>()
  for (const task of plan.tasks) groups.set(task.week, [...(groups.get(task.week) ?? []), task])
  const weeks = [...groups]
  return <div className="stack"><Panel title={`${plan.role} roadmap`} className="featured-panel roadmap-summary" action={<Tag tone="info">{plan.weekly_hours} hours/week</Tag>}>
    <div className="stack"><div className="row-between"><span>{plan.tasks.filter((task) => task.completed).length} of {plan.tasks.length} tasks complete</span><strong className="roadmap-percent">{plan.progress ?? 0}%</strong></div>
      <Meter value={plan.progress ?? 0} />{!plan.tasks.length && <Empty title="No current learning gaps">Assess your target skills to keep your plan up to date.</Empty>}</div>
  </Panel>{weeks.slice(0, show).map(([week, tasks]) => <Panel key={week} className="roadmap-week" title={`Week ${week}`} action={<span className="muted action-link"><CalendarDays size={17} /> {tasks.reduce((sum, task) => sum + task.hours, 0)} hours</span>}>
    <div className="stack">{tasks.map((task) => <article className="task-row roadmap-task" data-done={task.completed || undefined} key={task.id}>
      <label className="task-label"><input type="checkbox" checked={mark.isPending && mark.variables?.id === task.id ? mark.variables.completed : task.completed} disabled={mark.isPending}
        onChange={(event) => mark.mutate({ id: task.id, completed: event.target.checked })} />
        <span><strong>{task.objective}</strong><small>{task.skill} · {task.hours} {task.hours === 1 ? 'hour' : 'hours'}</small></span>
        {task.milestone && <Tag tone="info">Mini-project</Tag>}{task.completed && <CheckCircle2 size={17} className="good-text" />}
      </label>
      <p className="muted">{task.exercise}</p>
      {task.resources.length > 0 && <ul className="resource-list">{task.resources.map((resource) => <li key={resource.url}>
        <a href={resource.url} target="_blank" rel="noreferrer" className="inline-link action-link">{resource.title} <ArrowUpRight size={15} /></a>
      </li>)}</ul>}
    </article>)}</div>
  </Panel>)}
  {weeks.length > show && <div><button className="button secondary" onClick={() => setShow(show + 3)}>Show more weeks</button></div>}</div>
}

export default function RoadmapPage() {
  const [params, setParams] = useSearchParams()
  const plans = useData<Roadmap[]>('/roadmaps')
  const roles = useData<Career[]>('/careers')
  const profile = useData<Profile>('/profile')
  const [hoursInput, setHours] = useState<number | null>(null)
  const role = params.has('role') ? Number(params.get('role')) || null : profile.data?.target_role_id ?? plans.data?.[0]?.role_id ?? null
  const selected = plans.data?.find((plan) => plan.role_id === role)
  const hours = hoursInput ?? selected?.weekly_hours ?? profile.data?.weekly_hours ?? 5
  const generate = useSave((id: number) => api.post('/roadmaps', { role_id: id, weekly_hours: hours }),
    { message: 'Your roadmap is ready.', onSaved: () => setHours(null) })
  return <><PageHeading icon={Route} title="Learning roadmap" />
    <Panel className="filter-panel"><form className="inline-form" onSubmit={(event) => { event.preventDefault(); if (role) generate.mutate(role) }}>
      <DataState query={roles}>{(items) => <RoleSelect roles={items} value={role} set={(id) => { setParams({ role: id ? String(id) : '' }); setHours(null) }} />}</DataState>
      <Field label="Weekly study hours"><input type="number" min={1} max={40} required value={hours} onChange={(event) => setHours(Number(event.target.value))} /></Field>
      <button className="button primary" disabled={!role || generate.isPending}>{generate.isPending ? 'Planning…' : selected ? 'Regenerate incomplete tasks' : 'Generate roadmap'}</button>
    </form></Panel>
    <DataState query={plans}>{() => selected ? <Plan key={selected.id} plan={selected} /> : <Panel><Empty title="Build a roadmap for your target role" icon={Route} /></Panel>}</DataState>
  </>
}

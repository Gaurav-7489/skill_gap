import { Download, Route, ScanLine } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from 'recharts'
import { Chips, DataState, RoleSelect } from '../components/Domain'
import { SkillQuiz } from '../components/SkillQuiz'
import { Empty, Field, Meter, PageHeading, Panel, ScoreBadge, Tag } from '../components/UI'
import { useData, useSave } from '../hooks/data'
import { api, download } from '../services/api'
import type { Profile } from '../types/account'
import type { Career, Gap } from '../types/domain'

export default function GapsPage() {
  const [params, setParams] = useSearchParams()
  const profile = useData<Profile>('/profile')
  const roles = useData<Career[]>('/careers')
  const role = params.has('role') ? Number(params.get('role')) || null : profile.data?.target_role_id ?? null
  const gap = useData<Gap>(role ? `/careers/${role}/gaps` : null)
  const assess = useSave(({ id, proficiency }: { id: number; proficiency: number }) => api.put(`/skills/mine/${id}`, { proficiency }), { message: 'Assessment saved.' })
  const pdf = useSave(async (id: number) => {
    const { data } = await api.post<{ id: number }>(`/careers/${id}/gaps/reports`)
    await download(`/careers/gaps/reports/${data.id}/pdf`, 'skill-gap-report.pdf')
  })
  return <><PageHeading icon={ScanLine} title="Skill gap analysis" />
    <Panel className="filter-panel"><DataState query={roles}>{(items) => <div className="inline-form">
      <RoleSelect roles={items} value={role} set={(id) => setParams({ role: id ? String(id) : '' })} />
      {role && <><button className="button secondary" disabled={pdf.isPending} onClick={() => pdf.mutate(role)}><Download size={16} /> Download report</button>
        <Link className="button primary" to={`/roadmap?role=${role}`}><Route size={16} /> Build learning roadmap</Link></>}
    </div>}</DataState></Panel>
    {!role && <Panel><Empty title="Choose a career to compare skills" to="/careers" action="Explore careers" /></Panel>}
    <DataState query={gap}>{(data) => <div className="split"><div className="stack">
      <Panel title={`${data.role} requirements`} className="featured-panel"><div className="stack">
        <div className="match-header"><h3>Required skill coverage</h3><ScoreBadge value={data.coverage} /></div>
        {data.skills.length ? <><div className="chart chart-surface" aria-label="Radar chart of required skill proficiency and target levels"><ResponsiveContainer width="100%" height={290}>
          <RadarChart outerRadius="61%" data={data.skills.filter((item) => item.required).map((item) => ({ name: item.name, current: item.proficiency ?? 0, target: item.target }))}>
            <PolarGrid /><PolarAngleAxis dataKey="name" tick={{ fill: '#525a48', fontSize: 10 }} /><PolarRadiusAxis domain={[0, 5]} tick={false} axisLine={false} />
            <Radar name="Target" dataKey="target" stroke="#8c8d7b" fill="#c0c1ab" fillOpacity={.18} isAnimationActive={false} />
            <Radar name="Self-assessment" dataKey="current" stroke="#557737" fill="#557737" fillOpacity={.3} isAnimationActive={false} /><Tooltip />
          </RadarChart></ResponsiveContainer></div>
          <div className="actions"><Tag tone="info">Self-assessment</Tag><Tag>Target level</Tag></div></> :
          <Empty title="This role has no skill requirements" />}
      </div></Panel>
      <SkillQuiz />
    </div><Panel title="Assess your skills"><div className="stack">{data.skills.map((item) => <article className="task-row assessment-row" key={item.id}>
      <div className="row-between"><div><h3>{item.name}</h3><p className="muted">{item.required ? 'Required' : 'Optional'} · Target {item.target}/5</p></div>
      <Tag tone={item.status === 'Matched' ? 'good' : item.status === 'Optional' ? '' : 'attention'}>{item.status}</Tag></div>
      <Meter value={(item.proficiency ?? 0) * 20} />
      {item.prerequisites.length > 0 && <div><small>Prerequisites</small><Chips values={item.prerequisites} /></div>}
      <Field label={`${item.name} proficiency`}><select value={item.proficiency ?? 0} disabled={assess.isPending} onChange={(event) => assess.mutate({
        id: item.id, proficiency: Number(event.target.value),
      })}>
        <option value={0}>Unassessed{item.detected ? ' · Skill identified' : ''}</option>
        {['Familiar', 'Guided practice', 'Independent', 'Advanced', 'Can teach'].map((level, index) =>
          <option key={level} value={index + 1}>{index + 1} · {level}</option>)}</select></Field>
    </article>)}</div></Panel></div>}</DataState>
  </>
}

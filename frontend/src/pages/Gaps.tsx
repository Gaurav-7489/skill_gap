import { Download, Route } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from 'recharts'
import { Chips, DataState, RoleSelect } from '../components/Domain'
import { SkillQuiz } from '../components/SkillQuiz'
import { Empty, Field, Meter, PageHeading, Panel, Tag } from '../components/UI'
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
  return <><PageHeading title="Skill gap analysis">Compare your self-assessed proficiency with the requirements for a role.</PageHeading>
    <Panel className="filter-panel"><DataState query={roles}>{(items) => <div className="inline-form">
      <RoleSelect roles={items} value={role} set={(id) => setParams({ role: id ? String(id) : '' })} />
      {role && <><button className="button secondary" disabled={pdf.isPending} onClick={() => pdf.mutate(role)}><Download size={16} /> Download report</button>
        <Link className="button primary" to={`/roadmap?role=${role}`}><Route size={16} /> Build learning roadmap</Link></>}
    </div>}</DataState></Panel>
    {!role && <Panel><Empty title="Choose a career to compare skills" to="/careers" action="Explore careers">Once you choose a role, self-rate your skills from 1 to 5.</Empty></Panel>}
    <DataState query={gap}>{(data) => <div className="split"><div className="stack">
      <Panel title={`${data.role} requirements`}><div className="stack">
        <div className="match-header"><div><h3>Required skill coverage</h3><p className="muted">Skills assessed at or above the target level.</p></div><strong>{data.coverage == null ? '—' : `${data.coverage}%`}</strong></div>
        {data.skills.length ? <><div className="chart" aria-label="Radar chart of required skill proficiency and target levels"><ResponsiveContainer width="100%" height={290}>
          <RadarChart outerRadius="61%" data={data.skills.filter((item) => item.required).map((item) => ({ name: item.name, current: item.proficiency ?? 0, target: item.target }))}>
            <PolarGrid /><PolarAngleAxis dataKey="name" tick={{ fill: '#425875', fontSize: 10 }} /><PolarRadiusAxis domain={[0, 5]} tick={false} axisLine={false} />
            <Radar name="Target" dataKey="target" stroke="#7893ba" fill="#a8bcdb" fillOpacity={.18} isAnimationActive={false} />
            <Radar name="Self-assessment" dataKey="current" stroke="#2563eb" fill="#2563eb" fillOpacity={.3} isAnimationActive={false} /><Tooltip />
          </RadarChart></ResponsiveContainer></div>
          <div className="actions"><Tag tone="info">Self-assessment</Tag><Tag>Target level</Tag></div></> :
          <Empty title="This role has no skill requirements" />}
      </div></Panel>
      <Panel title="Proficiency guide"><div className="stack"><p className="muted">1 means familiar, 2 means guided practice, 3 means independent practice, 4 means advanced practice, and 5 means confident enough to teach.</p>
        <p className="muted">Resume detections indicate mentions. Set your own proficiency to count a required skill as matched.</p></div></Panel>
      <SkillQuiz />
    </div><Panel title="Assess your skills"><div className="stack">{data.skills.map((item) => <article className="task-row" key={item.id}>
      <div className="row-between"><div><h3>{item.name}</h3><p className="muted">{item.required ? 'Required' : 'Optional'} · Target {item.target}/5</p></div>
      <Tag tone={item.status === 'Matched' ? 'good' : item.status === 'Optional' ? '' : 'attention'}>{item.status}</Tag></div>
      <Meter value={(item.proficiency ?? 0) * 20} />
      {item.prerequisites.length > 0 && <div><small>Prerequisites</small><Chips values={item.prerequisites} /></div>}
      <Field label={`${item.name} proficiency`}><select value={item.proficiency ?? 0} disabled={assess.isPending} onChange={(event) => assess.mutate({
        id: item.id, proficiency: Number(event.target.value),
      })}>
        <option value={0}>Unassessed{item.detected ? ' · Skill identified' : ''}</option>
        {[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value} / 5</option>)}</select></Field>
    </article>)}</div></Panel></div>}</DataState>
  </>
}

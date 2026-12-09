import { ArrowRight, Compass, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Chips, DataState } from '../components/Domain'
import { Empty, Field, Meter, PageHeading, Panel, Tag } from '../components/UI'
import { useData, useSave } from '../hooks/data'
import { api } from '../services/api'
import type { Profile } from '../types/account'
import type { Career } from '../types/domain'

export default function CareersPage() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const profile = useData<Profile>('/profile')
  const careers = useData<Career[]>('/careers')
  const choose = useSave((career: number) => api.put('/profile', { ...profile.data, target_role_id: career }), { message: 'Target career saved.' })
  return <><PageHeading icon={Compass} title="Career explorer" />
    <Panel className="filter-panel"><div className="inline-form">
      <Field label="Search roles"><div className="input-icon"><Search size={17} /><input type="search" placeholder="Search career titles" value={search} onChange={(event) => setSearch(event.target.value)} /></div></Field>
      <Field label="Career category"><select value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All categories</option>
        {[...new Set(careers.data?.map((item) => item.category))].sort().map((item) => <option key={item}>{item}</option>)}</select></Field>
    </div></Panel>
    <DataState query={careers}>{(items) => {
      const filtered = items.filter((item) => (!category || item.category === category) && item.name.toLowerCase().includes(search.trim().toLowerCase()))
      return filtered.length ? <div className="career-catalogue">{filtered.map((item) => <Panel key={item.id} className="career-entry"><div className="stack">
        <div className="role-title"><span className="feature-icon"><Compass size={20} /></span><div><h2>{item.name}</h2><p className="muted">{item.category}</p></div>
          {profile.data?.target_role_id === item.id && <Tag tone="info">Target</Tag>}</div>
        <p className="career-description">{item.description}</p>
        {item.coverage != null && <div className="career-coverage">
          <div className="row-between"><small>Skill coverage</small><strong>{item.coverage}%</strong></div>
          <Meter value={item.coverage} />
        </div>}
        <div><h3>Required skills</h3><Chips values={item.required} /></div>
        <details className="disclosure"><summary>Optional skills</summary><Chips values={item.optional} /></details>
        <div className="actions career-actions"><button className="button secondary" disabled={!profile.data || choose.isPending || profile.data.target_role_id === item.id} onClick={() => choose.mutate(item.id)}>Set as target</button>
          <Link className="inline-link action-link" to={`/gaps?role=${item.id}`}>See skill gaps <ArrowRight size={15} /></Link></div>
      </div></Panel>)}</div> : <Empty title="No careers found">Try a different title or category.</Empty>
    }}</DataState>
  </>
}

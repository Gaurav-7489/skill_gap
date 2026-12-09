import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Link } from 'react-router-dom'
import { Chips, DataState, formatDate, ScoreRows } from '../components/Domain'
import { Empty, PageHeading, Panel, Tag } from '../components/UI'
import { useData } from '../hooks/data'
import type { Readiness } from '../types/domain'

export default function AnalyticsPage() {
  const query = useData<Readiness>('/analytics')
  return <><PageHeading title="Career analytics">Track the preparation you have recorded for your target career.</PageHeading>
    <DataState query={query}>{(data) => <div className="split"><div className="stack">
      <Panel title="Career readiness"><div className="stack"><div className="match-header"><div><h3>{data.role ?? 'No target career chosen'}</h3>
        <p className="muted">Components with recorded evidence contribute to the total.</p></div><strong>{data.overall == null ? '—' : `${data.overall}%`}</strong></div>
        <ScoreRows values={data.components} weights={data.weights} />
        <details className="disclosure"><summary>How readiness is calculated</summary>
          <p className="muted">The full weighting is 35% target skills, 25% learning, 20% interviews, 10% resume, and 10% projects. Available components are rescaled proportionally to total 100%. Set a target role to get a readiness score.</p>
        </details></div></Panel>
      <Panel title="Readiness history">{data.history.length ? <>
        <div className="chart" aria-label="Readiness history over the last 90 days"><ResponsiveContainer width="100%" height={240}>
          <LineChart data={data.history}><CartesianGrid stroke="#e2e8f0" vertical={false} /><XAxis dataKey="day" tickFormatter={(day) => formatDate(day)} minTickGap={25} />
            <YAxis domain={[0, 100]} width={42} tickFormatter={(value) => `${value}%`} /><Tooltip labelFormatter={(day) => formatDate(String(day))} />
            <Line type="monotone" dataKey="overall" name="Readiness (%)" stroke="#2563eb" strokeWidth={2} dot isAnimationActive={false} /></LineChart>
        </ResponsiveContainer></div><details className="disclosure"><summary>Readiness by date</summary><ul className="text-list">
          {data.history.map((item) => <li key={item.day}>{formatDate(item.day)} · {item.overall}%</li>)}</ul></details></> :
        <Empty title="No readiness history yet">Record career preparation to start tracking daily scores.</Empty>}</Panel>
    </div><div className="stack">
      <Panel title="Recommended next action">{data.next_action ? <Link to={data.next_action.path} className="button primary">{data.next_action.label}</Link> :
        <Empty title="All career plan steps complete">Revisit your plan when your goals change.</Empty>}</Panel>
      <Panel title="Strengths">{data.strengths.length ? <Chips values={data.strengths} tone="good" /> : <Empty title="No strengths assessed yet">Self-rate your target skills to see them here.</Empty>}</Panel>
      <Panel title="Priority improvements">{data.priorities.length ? <ul className="table-list">{data.priorities.map((item) =>
        <li key={item.id}><div><strong>{item.name}</strong><small>{item.category}</small></div><Tag tone="attention">{item.status}</Tag></li>)}</ul> :
        <Empty title="No priority gaps to show" />}</Panel>
    </div></div>}</DataState>
  </>
}

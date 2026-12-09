import { Activity, ArrowRight, ArrowUpRight, BriefcaseBusiness, Check, Circle, FileText, GraduationCap, Route, Target } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'
import { Chips, DataState, formatDate, ScoreRows } from '../components/Domain'
import { Empty, PageHeading, Panel, Tag } from '../components/UI'
import { useSession } from '../context/session'
import { useData } from '../hooks/data'
import type { Dashboard, Step } from '../types/domain'

function Steps({ steps, next }: { steps: Step[]; next: Step | null }) {
  return <ol className="journey-steps">{steps.map((step) => <li key={step.path}>
    <span className={`step-marker ${step.done ? 'complete' : next?.path === step.path ? 'current' : ''}`}>
      {step.done ? <Check size={16} /> : <Circle size={12} />}</span>
    <Link to={step.path}><span>{step.label}</span>{next?.path === step.path && <Tag tone="info">Next step</Tag>}<ArrowRight size={16} /></Link>
  </li>)}</ol>
}

export default function OverviewPage() {
  const dashboard = useData<Dashboard>('/dashboard')
  const { account } = useSession()
  const reduce = useReducedMotion()
  return <><PageHeading title={`Welcome, ${account?.name.split(' ')[0] ?? 'student'}`}>
    Review your target, preparation, and the next step in your career plan.
  </PageHeading><DataState query={dashboard}>{(data) => {
    const { readiness } = data
    const count = Object.values(data.applications).reduce((sum, value) => sum + value, 0)
    const stats = [
      { label: 'Career readiness', value: readiness.overall == null ? '—' : `${readiness.overall}%`, detail: readiness.role ?? 'Choose a target role', icon: Target, link: '/analytics' },
      { label: 'Resume completeness', value: data.resume ? `${data.resume.completeness}%` : '—', detail: data.resume?.filename ?? 'Upload a resume', icon: FileText, link: '/resumes' },
      { label: 'Learning progress', value: readiness.components.learning == null ? '—' : `${readiness.components.learning}%`, detail: 'Target role roadmap', icon: Route, link: '/roadmap' },
      { label: 'Applications', value: count, detail: `${data.applications.Interview} in interview`, icon: BriefcaseBusiness, link: '/applications' },
    ]
    return <div className="stack dashboard">
      <motion.section className="focus-panel" initial={false}
        animate={{ opacity: 1 }} transition={{ duration: reduce ? 0 : .16 }}>
        <div><div className="focus-label"><Target size={17} /> Target career</div><h2>{readiness.role ?? 'Choose a target career'}</h2>
          <p>{readiness.next_action?.label ?? 'Keep your skills, progress and applications up to date.'}</p></div>
        <Link className="button focus-action" to={readiness.next_action?.path ?? '/analytics'}>{readiness.role ? 'Continue your plan' : 'Set up profile'} <ArrowUpRight size={17} /></Link>
      </motion.section>
      <div className="overview-metrics">{stats.map(({ label, value, detail, icon: Icon, link }) => <Link to={link} className="overview-metric" key={label}>
        <div className="row-between"><span className="metric-symbol"><Icon size={17} /></span><ArrowUpRight size={15} /></div>
        <span>{label}</span><strong>{value}</strong><small title={detail}>{detail}</small>
      </Link>)}</div>
      <div className="split overview-columns"><div className="stack">
        <Panel title="Your career plan" action={<Tag tone="info">{readiness.steps.filter((step) => step.done).length} of {readiness.steps.length} complete</Tag>}>
          <Steps steps={readiness.steps} next={readiness.next_action} />
        </Panel>
        <Panel title="Recent activity"><div className="activity-list">{data.activity.length ? data.activity.map((item) =>
          <Link className="activity-item" key={item.id} to={item.path}><Activity size={17} /><span>{item.message}<small>{formatDate(item.created_at)}</small></span><ArrowRight size={15} /></Link>)
          : <Empty title="Activity starts with your first action">Resume reviews, learning plans, and interview reports will appear here.</Empty>}</div></Panel>
        <Panel title="Recommended careers" action={<Link className="inline-link" to="/careers">Explore careers</Link>}>
          {data.careers.length ? <ul className="table-list">{data.careers.map((role) => <li key={role.id}><GraduationCap size={18} /><div><strong>{role.name}</strong><small>{role.category}</small></div>
            <Tag tone="info">{role.coverage}% coverage</Tag><Link aria-label={`View ${role.name} skill gaps`} to={`/gaps?role=${role.id}`} className="icon-button"><ArrowRight size={17} /></Link></li>)}</ul>
            : <Empty title="Add skill evidence">Upload a resume or add skills to your profile to see recommendations.</Empty>}
        </Panel>
      </div><div className="stack">
        <Panel title="Readiness breakdown" action={<Link to="/analytics" className="inline-link">View analytics</Link>}>
          <ScoreRows values={readiness.components} />
        </Panel>
        <Panel title="Priority skill gaps" action={<Link to="/gaps" className="inline-link">Assess skills</Link>}>
          {readiness.priorities.length ? <ul className="table-list">{readiness.priorities.slice(0, 4).map((item) => <li key={item.id}><div><strong>{item.name}</strong><small>Target proficiency {item.target}/5</small></div><Tag tone="attention">{item.status}</Tag></li>)}</ul> :
            <Empty title={readiness.role ? 'No priority gaps' : 'Choose a target role'} />}
        </Panel>
        <Panel title="Best job matches" action={<Link to="/jobs" className="inline-link">Browse jobs</Link>}>
          {data.jobs.length ? <ul className="table-list">{data.jobs.map((job) => <li key={job.id}><div><Link to={`/jobs?job=${job.id}`} className="inline-link">{job.title}</Link><small>{job.company}{job.sample ? ' · Sample listing' : ''}</small></div>
            {job.match != null && <Tag tone="info">{job.match}%</Tag>}</li>)}</ul> : <Empty title="No matches yet">Add a resume or profile skills to compare with listings.</Empty>}
        </Panel>
        <Panel title="Skills identified">{data.skills.length ? <Chips values={data.skills} /> : <Empty title="No skills identified yet" />}</Panel>
      </div></div>
    </div>
  }}</DataState></>
}

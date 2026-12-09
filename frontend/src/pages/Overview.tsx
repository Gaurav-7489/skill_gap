import { Activity, ArrowRight, ArrowUpRight, BriefcaseBusiness, Check, ChevronDown, FileText, GraduationCap, Mic, Route, ScanLine, Target, UserRound, LayoutDashboard } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Chips, DataState, formatDate, ScoreRows } from '../components/Domain'
import { PageHeading, Panel, Tag } from '../components/UI'
import { useSession } from '../context/session'
import { useData } from '../hooks/data'
import { planners } from '../layouts/planners'
import type { Dashboard, Step } from '../types/domain'

const milestones: Record<string, { icon: typeof Target; label: string; action: string }> = {
  '/profile': { icon: UserRound, label: 'Target role', action: 'Choose a target role' },
  '/resumes': { icon: FileText, label: 'Resume', action: 'Upload your resume' },
  '/gaps': { icon: ScanLine, label: 'Skills assessment', action: 'Assess your skills' },
  '/roadmap': { icon: Route, label: 'Learning roadmap', action: 'Build your roadmap' },
  '/interviews': { icon: Mic, label: 'Mock interview', action: 'Practice an interview' },
  '/applications': { icon: BriefcaseBusiness, label: 'Applications', action: 'Track an application' },
}

function Steps({ steps, next }: { steps: Step[]; next: Step | null }) {
  const completed = steps.filter((step) => step.done).length
  return <Panel title="Your career plan" action={<span className="plan-count">{completed} of {steps.length} complete</span>} className="career-plan">
    <div className="plan-segments" aria-hidden="true">{steps.map((step) => <span className={step.done ? 'complete' : ''} key={step.path} />)}</div>
    <div className="planner-sections">{planners.map(({ id, title, icon: Icon, routes }) =>
      <details name="career-plan" className={`planner-section planner-${id}`} key={id}>
        <summary>
          <span className="planner-icon"><Icon size={17} aria-hidden="true" /></span>
          <span>{title}</span>
          <ChevronDown className="planner-chevron" size={17} aria-hidden="true" />
        </summary>
        <ul className="journey-steps">{routes.map(([path, title, ToolIcon]) => {
          const step = steps.find((task) => task.path === path)
          const current = next?.path === path
          const label = milestones[path]?.label ?? title
          return <li key={path}>
            <Link to={path} className={current ? 'current' : undefined} aria-current={current ? 'step' : undefined}>
              {step
                ? <span className={`step-marker ${step.done ? 'complete' : ''}`} aria-hidden="true">{step.done && <Check size={12} />}</span>
                : <ToolIcon className="planner-tool-icon" size={14} aria-hidden="true" />}
              <span>{label}{step?.done && <span className="sr-only"> Completed</span>}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </li>
        })}</ul>
      </details>
    )}</div>
  </Panel>
}

function NextAction({ next }: { next: Step | null }) {
  const milestone = next ? milestones[next.path] : undefined
  const Icon = milestone?.icon ?? Target
  return <Link className="focus-panel focus-action" to={next?.path ?? '/analytics'}>
    <div className="focus-copy">
      <span className="focus-symbol"><Icon size={20} aria-hidden="true" /></span>
      <h2>{milestone?.action ?? next?.label ?? 'View career analytics'}</h2>
    </div>
    <span className="focus-arrow"><ArrowUpRight size={20} aria-hidden="true" /></span>
  </Link>
}

export default function OverviewPage() {
  const dashboard = useData<Dashboard>('/dashboard')
  const { account } = useSession()
  return <><PageHeading icon={LayoutDashboard} title={`Welcome, ${account?.name.split(' ')[0] ?? 'student'}`} /><DataState query={dashboard}>{(data) => {
    const { readiness } = data
    const count = Object.values(data.applications).reduce((sum, value) => sum + value, 0)
    const hasActivity = data.activity.length > 0 || data.careers.length > 0
    const assessed = Object.values(readiness.components).some((value) => value != null)
    const hasReadiness = assessed || readiness.priorities.length > 0
      || data.jobs.length > 0 || data.skills.length > 0
    const stats = [
      { label: 'Career readiness', value: readiness.overall == null ? null : `${readiness.overall}%`, detail: readiness.role, icon: Target, link: '/analytics' },
      { label: 'Resume completeness', value: data.resume ? `${data.resume.completeness}%` : null, detail: data.resume?.filename, icon: FileText, link: '/resumes' },
      { label: 'Learning progress', value: readiness.components.learning == null ? null : `${readiness.components.learning}%`, icon: Route, link: '/roadmap' },
      { label: 'Applications', value: count, detail: `${data.applications.Interview} in interview`, icon: BriefcaseBusiness, link: '/applications' },
    ]
    return <div className="stack dashboard">
      <div className="overview-lead">
        <NextAction next={readiness.next_action} />
        <Steps steps={readiness.steps} next={readiness.next_action} />
      </div>
      <section className="overview-metrics" aria-label="Progress at a glance">
        {stats.map(({ label, value, detail, icon: Icon, link }) => <Link to={link} className="overview-metric" key={label}>
          <span className="metric-symbol"><Icon size={17} aria-hidden="true" /></span>
          <span className="metric-label">{label}</span><ArrowUpRight className="metric-arrow" size={15} aria-hidden="true" />
          <strong className={value == null ? 'metric-unassessed' : undefined}>{value ?? 'Not assessed'}</strong>
          {detail && <small title={detail}>{detail}</small>}
        </Link>)}
      </section>
      {(hasActivity || hasReadiness) && <div className={hasActivity && hasReadiness ? 'split overview-columns' : 'stack'}>
        {hasActivity && <div className="stack">
          {data.activity.length > 0 && <Panel title="Recent activity"><div className="activity-list">{data.activity.map((item) =>
            <Link className="activity-item" key={item.id} to={item.path}><Activity size={17} /><span>{item.message}<small>{formatDate(item.created_at)}</small></span><ArrowRight size={15} /></Link>
          )}</div></Panel>}
          {data.careers.length > 0 && <Panel title="Recommended careers" action={<Link className="inline-link trace-link" to="/careers">Explore careers</Link>}>
            <ul className="table-list">{data.careers.map((role) => <li key={role.id}><GraduationCap size={18} /><div><strong>{role.name}</strong><small>{role.category}</small></div>
              {role.coverage != null && <Tag tone="info">{role.coverage}% coverage</Tag>}<Link aria-label={`View ${role.name} skill gaps`} to={`/gaps?role=${role.id}`} className="icon-button"><ArrowRight size={17} /></Link></li>)}</ul>
          </Panel>}
        </div>}
        {hasReadiness && <div className="stack">
          {assessed &&
            <Panel title="Readiness breakdown" action={<Link to="/analytics" className="inline-link trace-link">View analytics</Link>}>
              <ScoreRows values={readiness.components} />
            </Panel>}
          {readiness.priorities.length > 0 && <Panel title="Priority skill gaps" action={<Link to="/gaps" className="inline-link trace-link">Assess skills</Link>}>
            <ul className="table-list">{readiness.priorities.slice(0, 4).map((item) => <li key={item.id}><div><strong>{item.name}</strong><small>Target proficiency {item.target}/5</small></div><Tag tone="attention">{item.status}</Tag></li>)}</ul>
          </Panel>}
          {data.jobs.length > 0 && <Panel title="Best job matches" action={<Link to="/jobs" className="inline-link trace-link">Browse jobs</Link>}>
            <ul className="table-list">{data.jobs.map((job) => <li key={job.id}><div><Link to={`/jobs?job=${job.id}`} className="inline-link trace-link">{job.title}</Link><small>{job.company}{job.sample ? ' · Sample listing' : ''}</small></div>
              {job.match != null && <Tag tone="info">{job.match}%</Tag>}</li>)}</ul>
          </Panel>}
          {data.skills.length > 0 && <Panel title="Skills identified"><Chips values={data.skills} /></Panel>}
        </div>}
      </div>}
    </div>
  }}</DataState></>
}

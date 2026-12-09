import { AlertCircle, ArrowRight, Compass, Inbox, type LucideIcon } from 'lucide-react'
import { cloneElement, isValidElement, useId, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '../services/api'

export function Brand() {
  return <span className="brand"><span className="brand-icon"><Compass size={21} /></span><span>SkillBridge <b>AI</b></span></span>
}

export function PageHeading({ title, icon: Icon, action }: { title: string; icon: LucideIcon; action?: ReactNode }) {
  return <header className="page-heading">
    <div className="page-title"><span className="page-symbol"><Icon size={24} strokeWidth={1.65} aria-hidden="true" /></span><h1>{title}</h1></div>
    {action}
  </header>
}

export function Panel({ title, action, children, className = '' }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={`panel ${className}`}>{(title || action) && <div className="panel-heading"><h2>{title}</h2>{action}</div>}{children}</section>
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  const id = useId()
  const help = hint ? `${id}-help` : undefined
  const direct = isValidElement<{ id?: string; 'aria-describedby'?: string }>(children)
    && typeof children.type === 'string' && ['input', 'textarea', 'select'].includes(children.type)
  return <div className="field">
    {direct ? <><label htmlFor={id}>{label}</label>{cloneElement(children, { id, 'aria-describedby': help })}</>
      : <label><span>{label}</span>{children}</label>}
    {hint && <small id={help}>{hint}</small>}
  </div>
}

export function Problem({ error, retry }: { error: unknown; retry?: () => void }) {
  return <div className="problem" role="alert"><AlertCircle size={18} /><span>{errorMessage(error)}</span>{retry && <button className="button secondary" onClick={retry}>Try again</button>}</div>
}

export function Loading() {
  return <div className="loading" role="status" aria-label="Loading"><span /><span /><span /></div>
}

export function Empty({ title, children, to, action, icon: Icon = Inbox }: {
  title: string; children?: ReactNode; to?: string; action?: string; icon?: LucideIcon
}) {
  return <div className="empty">
    <span className="empty-symbol"><Icon size={23} strokeWidth={1.5} aria-hidden="true" /></span>
    <strong>{title}</strong>{children && <p>{children}</p>}
    {to && <Link className="button secondary" to={to}>{action} <ArrowRight size={16} /></Link>}
  </div>
}

export function ScoreBadge({ value }: { value: number | null }) {
  return <strong className={`score-badge${value == null ? ' is-unassessed' : ''}`}>{value == null ? 'Unassessed' : `${value}%`}</strong>
}

export function SegmentedProgress({ steps, completed, label }: { steps: number; completed: number; label?: string }) {
  return <div className="plan-segments" aria-hidden={label ? undefined : true}
    role={label ? 'progressbar' : undefined} aria-label={label}
    aria-valuemin={label ? 0 : undefined} aria-valuemax={label ? steps : undefined} aria-valuenow={label ? completed : undefined}>
    {Array.from({ length: steps }, (_, index) => <span className={index < completed ? 'complete' : undefined} key={index} />)}
  </div>
}

export function Meter({ value }: { value: number }) {
  return <progress max="100" value={value} aria-label={`${value}%`} />
}

export function Tag({ children, tone = '' }: { children: ReactNode; tone?: string }) {
  return <span className={`tag ${tone}`}>{children}</span>
}

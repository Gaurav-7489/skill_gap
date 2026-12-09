import type { ReactNode } from 'react'
import { Empty, Field, Loading, Meter, Problem, ScoreBadge, Tag } from './UI'
import type { Career, Match, Skill } from '../types/domain'

export const componentLabels: Record<string, string> = {
  required_coverage: 'Required skills', semantic_similarity: 'Semantic similarity', tfidf_similarity: 'TF-IDF similarity',
  optional_coverage: 'Optional skills', skills: 'Role skill coverage', learning: 'Learning progress', interviews: 'Interview performance',
  resume: 'Resume completeness', projects: 'Project completion', concept_coverage: 'Concept coverage', completeness: 'Answer completeness',
  structure: 'Response structure', semantic: 'Semantic similarity',
}

export function DataState<T>({ query, children }: { query: { isLoading: boolean; isError: boolean; error: unknown;
  data: T | undefined; refetch: () => unknown }; children: (data: T) => ReactNode }) {
  if (query.isLoading) return <Loading />
  if (query.isError) return <Problem error={query.error} retry={query.refetch} />
  return query.data === undefined ? null : children(query.data)
}

export function RoleSelect({ roles, value, set, label = 'Career role' }: {
  roles: Career[]; value: number | null; set: (value: number | null) => void; label?: string
}) {
  return <Field label={label}><select value={value ?? ''} onChange={(event) => set(Number(event.target.value) || null)}>
    <option value="">Choose a role</option>
    {[...roles].sort((a, b) => a.name.localeCompare(b.name)).map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
  </select></Field>
}

export function SkillSelect({ skills, value, set, label = 'Skill' }: {
  skills: Skill[]; value: number | null; set: (value: number | null) => void; label?: string
}) {
  return <Field label={label}><select value={value ?? ''} onChange={(event) => set(Number(event.target.value) || null)}>
    <option value="">Choose a skill</option>{skills.map((skill) => <option key={skill.id} value={skill.id}>{skill.name} · {skill.category}</option>)}
  </select></Field>
}

export function ScoreRows({ values, weights }: { values: Record<string, number | null>; weights?: Record<string, number> }) {
  return <div className="score-rows">{Object.entries(values).map(([key, value]) => <div className="score-row" key={key}>
    <span>{componentLabels[key] ?? key}</span><span>{value == null ? 'Unassessed' : `${value}%`}{weights?.[key] != null && <small> · {weights[key]}% weight</small>}</span>
    <Meter value={value ?? 0} />
  </div>)}</div>
}

export function Chips({ values, tone }: { values: string[]; tone?: string }) {
  return values.length ? <div className="chips">{values.map((value) => <Tag tone={tone} key={value}>{value}</Tag>)}</div> : <span className="muted">None</span>
}

export function MatchDetails({ match }: { match: Match }) {
  return <div className="stack"><div className="match-header"><h3>{match.title}</h3>
    <ScoreBadge value={match.overall} /></div>
    <div className="chips"><Tag tone="info">{match.method}</Tag></div>
    <ScoreRows values={match.components} weights={match.weights} />
    <div className="grid-two"><div><h3>Matching skills</h3><Chips values={match.matched} tone="good" /></div>
      <div><h3>Missing required skills</h3><Chips values={match.missing_required} tone="attention" /></div>
      <div><h3>Missing optional skills</h3><Chips values={match.missing_optional} /></div></div>
    <details className="disclosure"><summary>Score details</summary>
      <p className="muted">{match.explanation}</p>
      {match.improvements.length > 0 && <ul className="text-list">{match.improvements.map((tip) => <li key={tip}>{tip}</li>)}</ul>}
    </details>
  </div>
}

export function Paging({ page, limit, total, set }: { page: number; limit: number; total: number; set: (n: number) => void }) {
  return <div className="paging"><span>{total ? `${(page - 1) * limit + 1}–${Math.min(page * limit, total)} of ${total}` : '0 results'}</span>
    <div className="actions"><button className="button secondary" onClick={() => set(page - 1)} disabled={page <= 1}>Previous</button>
      <button className="button secondary" onClick={() => set(page + 1)} disabled={page * limit >= total}>Next</button></div></div>
}

export function ListEmpty({ children }: { children: ReactNode }) {
  return <Empty title="Nothing to show yet">{children}</Empty>
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(value))
}

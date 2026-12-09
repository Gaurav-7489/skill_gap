import type { Role } from './account'

export type Skill = { id: number; name: string; category: string; difficulty: number }
export type UserSkill = Omit<Skill, 'difficulty'> & { proficiency: number }
export type Career = Role & { required: string[]; optional: string[]; coverage: number | null; recommendation: number | null }
export type Job = { id: number; role_id: number | null; title: string; company: string; location: string; level: string; description: string;
  sample: boolean; required: string[]; optional: string[]; saved: boolean; match?: number | null }
export type JobPage = { items: Job[]; total: number; page: number; limit: number }
export type Match = { id: number; title: string; job_id: number | null; overall: number; method: string; explanation: string;
  components: Record<string, number | null>; weights: Record<string, number>; matched: string[]; missing_required: string[];
  missing_optional: string[]; improvements: string[] }
export type GapSkill = Skill & { required: boolean; target: number; proficiency: number | null; detected: boolean;
  status: 'Matched' | 'Missing' | 'Needs improvement' | 'Optional'; priority: number; prerequisites: string[] }
export type Gap = { role_id: number; role: string; skills: GapSkill[]; coverage: number | null; has_evidence: boolean }
export type ResumeSummary = { id: number; filename: string; media_type: string; completeness: number; created_at: string }
export type WeakBullet = { text: string; suggestion: string }
export type Resume = ResumeSummary & { text: string; analysis: { name: string | null; email: string | null; phone: string | null;
  sections: Record<string, string[]>; checks: Record<string, boolean>; suggestions: string[]; weak_bullets: WeakBullet[] };
  skills: (Omit<Skill, 'difficulty'> & { confirmed: boolean })[] }
export type Task = { id: number; week: number; hours: number; objective: string; exercise: string;
  skill: string; completed: boolean; stage: number; milestone: boolean; resources: { title: string; url: string }[] }
export type Roadmap = { id: number; role_id: number; role: string; weekly_hours: number; progress: number | null; tasks: Task[] }
export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced'
export type Rubric = { overall: number; scores: Record<string, number | null>; weights: Record<string, number>; assessment: string;
  matched: string[]; missing: string[]; tips: string[] }
export type Interview = { id: number; role_id: number; role: string; difficulty: Difficulty; overall: number | null;
  created_at: string; finished_at: string | null }
export type InterviewDetail = Interview & { questions: { id: number; position: number; answer: string | null; feedback: Rubric | null;
  prompt: string; category: string; example: string | null }[]; report: { overall: number; categories: Record<string, number>;
  questions_answered: number; assessment: string } | null }
export const statuses = ['Saved', 'Applied', 'Assessment', 'Interview', 'Selected', 'Rejected'] as const
export type Status = typeof statuses[number]
export type Application = { id: number; job_id: number | null; company: string; title: string; status: Status; description: string;
  notes: string; application_date: string | null; interview_date: string | null; created_at: string; updated_at: string;
  history?: { id: number; status: Status; action: string; created_at: string }[] }
export type Applications = { items: Application[]; stats: Record<Status, number>; saved: Pick<Job, 'id' | 'company' | 'title' | 'description'>[] }
export type Project = { id: number; name: string; description: string; completed: boolean; updated_at: string }
export type Notification = { id: number; message: string; path: string; created_at: string; read: boolean }
export type Step = { label: string; path: string; done: boolean }
export type Readiness = { overall: number | null; components: Record<string, number | null>; weights: Record<string, number>;
  configured_weights: Record<string, number>; role: string | null; role_id: number | null; strengths: string[]; priorities: GapSkill[];
  steps: Step[]; next_action: Step | null; history: { day: string; overall: number | null }[] }
export type Dashboard = { readiness: Readiness; resume: ResumeSummary | null; skills: string[]; careers: Career[]; jobs: Job[];
  applications: Record<Status, number>; activity: Notification[] }

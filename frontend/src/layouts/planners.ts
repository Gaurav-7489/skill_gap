import { BriefcaseBusiness, ClipboardList, FileSearch, FileText, GraduationCap, Mic, Route, ScanLine, Target, UserRound } from 'lucide-react'

export const planners = [
  { id: 'career', title: 'Career planner', icon: Target, routes: [
    ['/profile', 'My profile', UserRound],
    ['/resumes', 'Resume analyzer', FileSearch],
    ['/builder', 'Resume builder', FileText],
    ['/careers', 'Career explorer', GraduationCap],
    ['/jobs', 'Job matching', BriefcaseBusiness],
  ] },
  { id: 'skills', title: 'Skills planner', icon: Route, routes: [
    ['/gaps', 'Skill gap analysis', ScanLine],
    ['/roadmap', 'Learning roadmap', Route],
  ] },
  { id: 'interview', title: 'Interview planner', icon: Mic, routes: [
    ['/interviews', 'Mock interviews', Mic],
  ] },
  { id: 'application', title: 'Application planner', icon: ClipboardList, routes: [
    ['/applications', 'Application tracker', ClipboardList],
  ] },
] as const

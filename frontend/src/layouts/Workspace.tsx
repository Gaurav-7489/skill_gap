import { Activity, Bell, BriefcaseBusiness, ClipboardList, FileSearch, FileText, GraduationCap, LayoutDashboard, LogOut,
  Menu, Mic, PanelLeftClose, PanelLeftOpen, Route, ScanLine, Settings, ShieldCheck, UserRound, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import { toast } from 'sonner'
import { Brand, Loading } from '../components/UI'
import { useSession } from '../context/session'
import { errorMessage } from '../services/api'

const groups = [
  { title: 'Workspace', routes: [
    ['/', 'Overview', LayoutDashboard], ['/profile', 'My profile', UserRound], ['/resumes', 'Resume analyzer', FileSearch],
  ] },
  { title: 'Career planning', routes: [
    ['/careers', 'Career explorer', GraduationCap], ['/jobs', 'Job matching', BriefcaseBusiness], ['/gaps', 'Skill gap analysis', ScanLine],
    ['/roadmap', 'Learning roadmap', Route],
  ] },
  { title: 'Career development', routes: [
    ['/interviews', 'Mock interviews', Mic], ['/builder', 'Resume builder', FileText], ['/applications', 'Application tracker', ClipboardList],
    ['/analytics', 'Career analytics', Activity],
  ] },
] as const

export function Workspace() {
  const { account, loading, signOut } = useSession()
  const [collapsed, setCollapsed] = useState(false)
  const [mobile, setMobile] = useState(false)
  const location = useLocation()
  const openButton = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!mobile) return
    const trigger = openButton.current
    closeButton.current?.focus()
    const media = window.matchMedia('(min-width: 721px)')
    const closeOnResize = () => { if (media.matches) setMobile(false) }
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMobile(false) }
    media.addEventListener('change', closeOnResize)
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      media.removeEventListener('change', closeOnResize)
      window.removeEventListener('keydown', closeOnEscape)
      trigger?.focus()
    }
  }, [mobile])
  if (loading) return <main className="auth-loading"><Loading /></main>
  if (!account) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  const title = groups.flatMap((group) => [...group.routes]).find(([path]) => location.pathname === path)?.[1]
    ?? (location.pathname.startsWith('/admin') ? 'Administration' : 'Settings')
  return <div className={`workspace ${collapsed ? 'is-collapsed' : ''}`}>
    <a className="skip-link" href="#workspace-content">Skip to content</a>
    {mobile && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMobile(false)} />}
    <aside id="workspace-navigation" className={`sidebar ${mobile ? 'is-open' : ''}`}>
      <div className="side-top"><NavLink to="/" aria-label="SkillBridge AI home" onClick={() => setMobile(false)}><Brand /></NavLink>
        <button className="icon-button mobile-only" ref={closeButton} aria-label="Close navigation" onClick={() => setMobile(false)}><X size={20} /></button></div>
      <nav aria-label="Workspace">
        {groups.map((group) => <div className="nav-group" key={group.title}><p>{group.title}</p>{group.routes.map(([path, label, Icon]) =>
          <NavLink key={path} end={path === '/'} to={path} title={label} onClick={() => setMobile(false)}><Icon size={18} /><span>{label}</span></NavLink>)}</div>)}
        <div className="nav-group nav-settings">
          <NavLink to="/settings" title="Settings" onClick={() => setMobile(false)}><Settings size={18} /><span>Settings</span></NavLink>
          {account.role === 'admin' && <NavLink to="/admin" title="Administration" onClick={() => setMobile(false)}><ShieldCheck size={18} /><span>Administration</span></NavLink>}
        </div>
      </nav>
      <div className="side-account"><span className="avatar">{account.name.slice(0, 2).toUpperCase()}</span>
        <span className="side-account-text"><strong>{account.name}</strong><small>{account.role === 'admin' ? 'Administrator' : 'Student account'}</small></span>
        <button className="icon-button" aria-label="Sign out" title="Sign out" onClick={() => signOut().catch((error) => toast.error(errorMessage(error)))}><LogOut size={17} /></button>
      </div>
    </aside>
    <div className="workspace-body" inert={mobile}>
      <header className="topbar"><div className="topbar-start">
        <button className="icon-button desktop-only" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(!collapsed)}>
          {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
        </button>
        <button className="icon-button mobile-only" ref={openButton} aria-label="Open navigation" aria-expanded={mobile} aria-controls="workspace-navigation" onClick={() => setMobile(true)}><Menu size={20} /></button>
        <span>{title}</span></div>
        <NavLink to="/settings#notifications" className="icon-button" aria-label="Notifications" title="Notifications"><Bell size={19} /></NavLink>
      </header>
      <main id="workspace-content" className="main-content" tabIndex={-1}><Outlet /></main>
    </div>
  </div>
}

import { Activity, Bell, LayoutDashboard, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Settings, ShieldCheck, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import { toast } from 'sonner'
import { Brand, Loading } from '../components/UI'
import { useSession } from '../context/session'
import { errorMessage } from '../services/api'
import { planners } from './planners'

const overview = ['/', 'Overview', LayoutDashboard] as const
const utilities = [
  ['/analytics', 'Career analytics', Activity],
  ['/settings', 'Settings', Settings],
] as const
const navigation = [overview, ...planners.flatMap((planner) => [...planner.routes]), ...utilities]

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
  const pathname = location.pathname.replace(/\/+$/, '') || '/'
  const title = navigation.find(([path]) => pathname === path)?.[1]
    ?? (pathname === '/admin' ? 'Administration' : 'Page unavailable')
  const renderLink = ([path, label, Icon]: typeof navigation[number]) => <NavLink
    key={path} end={path === '/'} to={path} title={label} onClick={() => setMobile(false)}>
    <Icon size={18} aria-hidden="true" /><span>{label}</span>
  </NavLink>
  return <div className={`workspace ${collapsed ? 'is-collapsed' : ''}`}>
    <a className="skip-link" href="#workspace-content">Skip to content</a>
    {mobile && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMobile(false)} />}
    <aside id="workspace-navigation" className={`sidebar ${mobile ? 'is-open' : ''}`}>
      <div className="side-top"><NavLink to="/" aria-label="SkillBridge AI home" onClick={() => setMobile(false)}><Brand /></NavLink>
        <button className="icon-button mobile-only" ref={closeButton} aria-label="Close navigation" onClick={() => setMobile(false)}><X size={20} /></button></div>
      <nav aria-label="Workspace">
        <div className="nav-group">{renderLink(overview)}</div>
        {planners.map(({ id, title, icon: Icon, routes }) => <div className={`nav-group nav-planner planner-${id}`} role="group" aria-label={title} key={id}>
          <p className="nav-planner-title"><span className="planner-icon"><Icon size={15} aria-hidden="true" /></span>{title}</p>
          {routes.map(renderLink)}
        </div>)}
        <div className="nav-group nav-settings">
          {utilities.map(renderLink)}
          {account.role === 'admin' && <NavLink to="/admin" title="Administration" onClick={() => setMobile(false)}><ShieldCheck size={18} /><span>Administration</span></NavLink>}
        </div>
      </nav>
      <div className="side-account"><span className="avatar">{account.name.slice(0, 2).toUpperCase()}</span>
        <span className="side-account-text"><strong>{account.name}</strong><small>{account.role === 'admin' ? 'Administrator' : account.is_guest ? 'Guest session' : 'Student account'}</small></span>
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

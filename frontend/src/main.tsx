import '@fontsource-variable/inter'
import { Compass } from 'lucide-react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { Loading, PageHeading } from './components/UI'
import { SessionProvider } from './context/SessionProvider'
import { Workspace } from './layouts/Workspace'
import './styles.css'
import './career.css'

const AuthPage = lazy(() => import('./pages/Auth').then((module) => ({ default: module.AuthPage })))
const ResetPage = lazy(() => import('./pages/Auth').then((module) => ({ default: module.ResetPage })))
const Overview = lazy(() => import('./pages/Overview'))
const Profile = lazy(() => import('./pages/Profile'))
const Resumes = lazy(() => import('./pages/Resumes'))
const Careers = lazy(() => import('./pages/Careers'))
const Jobs = lazy(() => import('./pages/Jobs'))
const Gaps = lazy(() => import('./pages/Gaps'))
const Roadmap = lazy(() => import('./pages/Roadmap'))
const Interviews = lazy(() => import('./pages/Interviews'))
const Builder = lazy(() => import('./pages/Builder'))
const Applications = lazy(() => import('./pages/Applications'))
const Analytics = lazy(() => import('./pages/Analytics'))
const Settings = lazy(() => import('./pages/Settings'))
const Admin = lazy(() => import('./pages/Admin'))

const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 15000 } } })

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={client}><BrowserRouter><SessionProvider>
    <Suspense fallback={<main className="auth-loading"><Loading /></main>}><Routes>
      <Route path="/login" element={<AuthPage key="login" />} />
      <Route path="/register" element={<AuthPage key="register" register />} />
      <Route path="/reset" element={<ResetPage />} />
      <Route element={<Workspace />}>
        <Route index element={<Overview />} />
        <Route path="profile" element={<Profile />} />
        <Route path="resumes" element={<Resumes />} />
        <Route path="careers" element={<Careers />} />
        <Route path="jobs" element={<Jobs />} />
        <Route path="gaps" element={<Gaps />} />
        <Route path="roadmap" element={<Roadmap />} />
        <Route path="interviews" element={<Interviews />} />
        <Route path="builder" element={<Builder />} />
        <Route path="applications" element={<Applications />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="settings" element={<Settings />} />
        <Route path="admin" element={<Admin />} />
        <Route path="*" element={<><PageHeading icon={Compass} title="Page unavailable" /><Link to="/" className="button secondary">Return to overview</Link></>} />
      </Route>
    </Routes></Suspense>
    <Toaster position="bottom-right" richColors closeButton />
  </SessionProvider></BrowserRouter></QueryClientProvider>,
)

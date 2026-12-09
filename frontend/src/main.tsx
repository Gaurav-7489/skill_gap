import '@fontsource-variable/inter'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { Empty } from './components/UI'
import { SessionProvider } from './context/SessionProvider'
import { Workspace } from './layouts/Workspace'
import { AuthPage, ResetPage } from './pages/Auth'
import './styles.css'

const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 15000 } } })

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={client}><BrowserRouter><SessionProvider>
    <Routes>
      <Route path="/login" element={<AuthPage key="login" />} />
      <Route path="/register" element={<AuthPage key="register" register />} />
      <Route path="/reset" element={<ResetPage />} />
      <Route element={<Workspace />}>
        <Route index element={<Empty title="Your career workspace" />} />
        <Route path="*" element={<main><h1>Page unavailable</h1><Link to="/">Return to overview</Link></main>} />
      </Route>
    </Routes>
    <Toaster position="bottom-right" richColors closeButton />
  </SessionProvider></BrowserRouter></QueryClientProvider>,
)

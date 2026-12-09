import axios, { AxiosError } from 'axios'
import type { Session } from '../types/account'

const baseURL = import.meta.env.VITE_API_URL || '/api'
const options = { baseURL, withCredentials: true, timeout: 30000 }
export const sessionApi = axios.create(options)
export const api = axios.create(options)
let accessToken: string | undefined
let refreshPromise: Promise<Session> | undefined
let generation = 0

export function setSession(session?: Session) {
  generation += 1
  accessToken = session?.access_token
}

export function refreshSession() {
  const started = generation
  refreshPromise ??= (async () => {
    const refresh = async () => (await sessionApi.post<Session>('/auth/refresh')).data
    const session = navigator.locks
      ? await navigator.locks.request('skillbridge-refresh', refresh)
      : await refresh()
    if (started === generation) accessToken = session.access_token
    return session
  })().finally(() => { refreshPromise = undefined })
  return refreshPromise
}

api.interceptors.request.use((request) => {
  if (accessToken) request.headers.Authorization = `Bearer ${accessToken}`
  return request
})

api.interceptors.response.use(undefined, async (error: AxiosError) => {
  const previous = error.config as (typeof error.config & { __skillbridgeRetry?: boolean }) | undefined
  if (error.response?.status !== 401 || !previous || previous.__skillbridgeRetry) throw error
  const attempted = generation
  try {
    if (previous.headers.Authorization === `Bearer ${accessToken}` || !accessToken) await refreshSession()
  } catch (refreshError) {
    if (attempted === generation && axios.isAxiosError(refreshError) && refreshError.response?.status === 401) {
      setSession()
      window.dispatchEvent(new Event('skillbridge:signed-out'))
    }
    throw refreshError
  }
  if (attempted !== generation) throw error
  // The retry marker stays client-side so CORS needs only the normal headers.
  const retry = { ...previous, headers: previous.headers, __skillbridgeRetry: true }
  return api.request(retry)
})

export function errorMessage(error: unknown) {
  if (!axios.isAxiosError(error)) return error instanceof Error ? error.message : 'Something went wrong. Try again.'
  const data = error.response?.data
  return typeof data?.detail === 'string' ? data.detail : 'The service did not respond. Try again.'
}

export async function download(path: string, filename: string) {
  const { data } = await api.get<Blob>(path, { responseType: 'blob' })
  const url = URL.createObjectURL(data)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

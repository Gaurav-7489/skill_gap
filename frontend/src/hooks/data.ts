import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api, errorMessage } from '../services/api'

export function useData<T>(path: string | null) {
  return useQuery({
    queryKey: [path],
    queryFn: async () => (await api.get<T>(path!)).data,
    enabled: !!path,
  })
}

export function useSave<T, V>(run: (data: V) => Promise<T>, options?: { message?: string; onSaved?: (data: T) => void }) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: run,
    onSuccess: (data) => {
      options?.onSaved?.(data)
      if (options?.message) toast.success(options.message)
      void client.invalidateQueries()
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
}

export function uploadBody(file: File) {
  const body = new FormData()
  body.append('file', file)
  return body
}

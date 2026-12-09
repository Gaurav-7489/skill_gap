import { statuses, type Application } from '../types/domain'

export function toBoard(items: Application[]) {
  const lanes = new Map(statuses.map((status) => [status, [] as Application[]]))
  for (const item of items) lanes.get(item.status)?.push(item)
  return [...lanes].map(([status, entries]) => ({ status, entries }))
}

import { describe, expect, it } from 'vitest'
import { statuses, type Application, type Status } from '../src/types/domain'
import { toBoard } from '../src/utils/applications'

function sample(id: number, status: Status): Application {
  return { id, status, company: 'Example Studio', title: 'Developer', job_id: null, description: '', notes: '',
    application_date: null, interview_date: null, created_at: '2026-12-09', updated_at: '2026-12-09' }
}

describe('application board', () => {
  it('renders all workflow lanes when empty', () => {
    expect(toBoard([])).toEqual(statuses.map((status) => ({ status, entries: [] })))
  })

  it('uses the persisted status and keeps the source order within each lane', () => {
    const data = [sample(21, 'Interview'), sample(20, 'Applied'), sample(19, 'Interview')]
    const lanes = toBoard(data)
    expect(lanes.find((lane) => lane.status === 'Interview')?.entries.map((item) => item.id)).toEqual([21, 19])
    expect(lanes.find((lane) => lane.status === 'Applied')?.entries.map((item) => item.id)).toEqual([20])
    expect(lanes.find((lane) => lane.status === 'Rejected')?.entries).toEqual([])
  })
})

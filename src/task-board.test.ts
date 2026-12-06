import { describe, expect, it } from 'vitest'
import type { RecordBase } from './db'
import { groupTasksByStatus, localDateKey, normalizeTaskStatus, TASK_STATUSES } from './task-board'

const task = (id: string, status?: string): RecordBase => ({
  id, kind: 'task', title: id, status,
  createdAt: '2026-12-06T00:00:00.000Z',
  updatedAt: '2026-12-06T00:00:00.000Z',
})

describe('task board grouping', () => {
  it('creates all workflow lanes, including empty ones', () => {
    const groups = groupTasksByStatus([task('one', 'Inbox')])
    expect(Object.keys(groups)).toEqual(TASK_STATUSES)
    expect(groups.Inbox.map(item => item.id)).toEqual(['one'])
    expect(groups.Completed).toEqual([])
  })
  it('keeps every task visible and safely normalizes missing or unknown statuses', () => {
    const groups = groupTasksByStatus([task('inbox', 'Inbox'), task('legacy'), task('unknown', 'Waiting')])
    expect(groups.Inbox).toHaveLength(1)
    expect(groups['Not started'].map(item => item.id)).toEqual(['legacy', 'unknown'])
    expect(TASK_STATUSES.reduce((count, status) => count + groups[status].length, 0)).toBe(3)
  })
  it('does not change the source task records while grouping', () => {
    const rows = [task('in-progress', 'In progress')]
    const snapshot = structuredClone(rows)
    groupTasksByStatus(rows)
    expect(rows).toEqual(snapshot)
  })
  it('formats local calendar dates without relying on locale parsing', () => {
    expect(localDateKey(new Date(2026, 11, 6, 8, 0))).toBe('2026-12-06')
  })
  it('routes only supported task statuses', () => {
    expect(normalizeTaskStatus('Completed')).toBe('Completed')
    expect(normalizeTaskStatus('Deleted')).toBe('Not started')
  })
})

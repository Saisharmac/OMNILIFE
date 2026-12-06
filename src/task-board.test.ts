import { describe, expect, it } from 'vitest'
import type { RecordBase } from './db'
import { compareTasksByDueDate, filterTasksByDateScope, groupTasksByStatus, localDateKey, normalizeTaskStatus, taskDueDate, taskSortDate, TASK_STATUSES } from './task-board'

const task = (id: string, status?: string, fields: Record<string, unknown> = {}): RecordBase => ({
  id, kind: 'task', title: id, status,
  createdAt: '2026-12-06T00:00:00.000Z',
  updatedAt: '2026-12-06T00:00:00.000Z',
  ...fields,
})

describe('task board grouping and date views', () => {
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

  it('sorts each status lane by due date and scheduled time, with undated tasks last', () => {
    const groups = groupTasksByStatus([
      task('no date'),
      task('later', 'Not started', { date: '2026-12-10', start: '2026-12-10T09:00' }),
      task('early', 'Not started', { date: '2026-12-07', start: '2026-12-07T12:00' }),
      task('same-day-earlier', 'Not started', { date: '2026-12-07', start: '2026-12-07T08:00' }),
    ])
    expect(groups['Not started'].map(item => item.id)).toEqual(['same-day-earlier', 'early', 'later', 'no date'])
  })

  it('Today shows only tasks scheduled to start today, not future recurring instances', () => {
    const rows = [
      task('today', 'Not started', { date: '2026-12-06', start: '2026-12-06T11:00', recurrenceSource: 'weekly-master' }),
      task('next sunday', 'Not started', { date: '2026-12-13', start: '2026-12-13T11:00', recurrenceSource: 'weekly-master' }),
      task('future due but starts today', 'Not started', { date: '2026-12-10', start: '2026-12-06T08:00' }),
      task('today due but starts tomorrow', 'Not started', { date: '2026-12-06', start: '2026-12-07T08:00' }),
      task('undated task', 'Inbox'),
    ]
    expect(filterTasksByDateScope(rows, 'Today', '2026-12-06').map(item => item.id)).toEqual(['today', 'future due but starts today'])
  })

  it('Upcoming and All dates expose future recurring instances without mixing them into Today', () => {
    const rows = [
      task('today', 'Not started', { date: '2026-12-06', start: '2026-12-06T11:00' }),
      task('next sunday', 'Not started', { date: '2026-12-13', start: '2026-12-13T11:00', recurrenceSource: 'weekly-master' }),
      task('undated', 'Inbox'),
    ]
    expect(filterTasksByDateScope(rows, 'Upcoming', '2026-12-06').map(item => item.id)).toEqual(['next sunday'])
    expect(filterTasksByDateScope(rows, 'All dates', '2026-12-06')).toHaveLength(3)
  })

  it('keeps a task with an overdue deadline out of Upcoming even if its work block is later', () => {
    const rows = [
      task('overdue but scheduled later', 'In progress', { date: '2026-12-05', start: '2026-12-10T11:00' }),
      task('future and not overdue', 'Not started', { date: '2026-12-10', start: '2026-12-10T12:00' }),
    ]
    expect(filterTasksByDateScope(rows, 'Upcoming', '2026-12-06').map(item => item.id)).toEqual(['future and not overdue'])
  })

  it('Overdue excludes completed, cancelled and deferred tasks', () => {
    const rows = [
      task('overdue', 'Not started', { date: '2026-12-01' }),
      task('done', 'Completed', { date: '2026-12-01' }),
      task('cancelled', 'Cancelled', { date: '2026-12-01' }),
      task('deferred', 'Deferred', { date: '2026-12-01' }),
    ]
    expect(filterTasksByDateScope(rows, 'Overdue', '2026-12-06').map(item => item.id)).toEqual(['overdue'])
  })

  it('uses due date order as the primary list sort', () => {
    expect([task('later', 'Not started', { date: '2026-12-20' }), task('earlier', 'Not started', { date: '2026-12-07' })].sort(compareTasksByDueDate).map(item => item.id)).toEqual(['earlier', 'later'])
  })


  it('sorts same-deadline tasks by scheduled calendar day before time of day', () => {
    const rows = [
      task('scheduled later', 'Not started', { date: '2026-12-20', start: '2026-12-15T08:00' }),
      task('scheduled earlier', 'Not started', { date: '2026-12-20', start: '2026-12-10T14:00' }),
    ]
    expect(rows.sort(compareTasksByDueDate).map(item => item.id)).toEqual(['scheduled earlier', 'scheduled later'])
  })

  it('uses explicit due dates for overdue checks and scheduled dates only as a sort fallback', () => {
    const scheduledOnly = task('scheduled only', 'Not started', { start: '2026-12-01T11:00' })
    expect(taskDueDate(scheduledOnly)).toBe('')
    expect(taskSortDate(scheduledOnly)).toBe('2026-12-01')
    expect(filterTasksByDateScope([scheduledOnly], 'Overdue', '2026-12-06')).toEqual([])
    expect([task('later scheduled', 'Not started', { start: '2026-12-10T09:00' }), scheduledOnly]
      .sort(compareTasksByDueDate).map(item => item.id)).toEqual(['scheduled only', 'later scheduled'])
  })

  it('falls back to the explicit due date for legacy time-only starts', () => {
    const legacy = task('legacy-time', 'Not started', { date: '2026-12-06', start: '09:00' })
    expect(filterTasksByDateScope([legacy], 'Today', '2026-12-06').map(item => item.id)).toEqual(['legacy-time'])
  })

  it('routes only supported task statuses', () => {
    expect(normalizeTaskStatus('Completed')).toBe('Completed')
    expect(normalizeTaskStatus('Deleted')).toBe('Not started')
  })
})

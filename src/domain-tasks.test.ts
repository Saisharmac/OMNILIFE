import { describe, expect, it } from 'vitest'
import {
  isConcreteTask, isRecurringTaskMaster, isRecurringSchedulePaused, isTaskActive, normalizeTaskStatus, resetRecurringTaskProgress,
  summarizeTasks, taskDueDate, taskScheduledDate, taskRecurrenceAnchorDate, type TaskLike,
} from './domain-tasks'

const task = (id: string, fields: Record<string, unknown> = {}): TaskLike => ({
  id, kind: 'task', title: id, status: 'Not started', ...fields,
})

describe('canonical task classification', () => {
  it('separates recurring schedule definitions from concrete work items', () => {
    const master = task('weekly master', { recurrence: 'Weekly', recurrenceDay: 'Sunday' })
    const occurrence = task('Sunday instance', { recurrenceSource: 'weekly-master', date: '2026-12-13' })
    const oneOff = task('one-off', { date: '2026-12-08' })
    expect(isRecurringTaskMaster(master)).toBe(true)
    expect(isConcreteTask(master)).toBe(false)
    const timeOnlyRule = task('time-only rule', { recurrence: 'Weekly', start: '11:00' })
    expect(taskRecurrenceAnchorDate(timeOnlyRule)).toBe('')
    expect(isConcreteTask(timeOnlyRule)).toBe(false)
    expect(isRecurringTaskMaster(occurrence)).toBe(false)
    expect(isConcreteTask(occurrence)).toBe(true)
    expect(isConcreteTask(oneOff)).toBe(true)
  })

  it('keeps first-occurrence status independent from the recurring schedule state', () => {
    const completedSeed = task('weekly seed', { recurrence: 'Weekly', date: '2026-12-06', status: 'Completed', recurrenceState: 'Active' })
    const pausedRule = task('paused rule', { recurrence: 'Weekly', date: '2026-12-06', status: 'Not started', recurrenceState: 'Paused' })
    const cancelledSeedActiveRule = task('cancelled first task, active schedule', { recurrence: 'Weekly', date: '2026-12-06', status: 'Cancelled', recurrenceState: 'Active' })
    const legacyCancelledRule = task('legacy paused rule', { recurrence: 'Weekly', date: '2026-12-06', status: 'Cancelled' })
    expect(isRecurringSchedulePaused(completedSeed)).toBe(false)
    expect(isRecurringSchedulePaused(pausedRule)).toBe(true)
    expect(isRecurringSchedulePaused(cancelledSeedActiveRule)).toBe(false)
    expect(isRecurringSchedulePaused(legacyCancelledRule)).toBe(true)
    expect(normalizeTaskStatus(completedSeed.status)).toBe('Completed')
  })

  it('resets completion, checklist progress and time spent for each new occurrence', () => {
    const seed = task('weekly seed', {
      recurrence: 'Weekly', recurrenceState: 'Active', recurrenceDay: 'Sunday',
      status: 'Completed', actual: 75,
      checklist: [{ text: 'Prepare report', done: true }, 'Send report'],
    })
    const occurrence = resetRecurringTaskProgress(seed)
    expect(occurrence.status).toBe('Not started')
    expect(occurrence.actual).toBeUndefined()
    expect(occurrence.recurrenceState).toBeUndefined()
    expect(occurrence.recurrenceDay).toBeUndefined()
    expect(occurrence.checklist).toEqual([
      { text: 'Prepare report', done: false },
      { text: 'Send report', done: false },
    ])
    expect(seed.checklist).toEqual([{ text: 'Prepare report', done: true }, 'Send report'])
  })

  it('does not treat a scheduled start as a deadline', () => {
    const scheduledOnly = task('scheduled only', { start: '2026-12-01T11:00' })
    expect(taskScheduledDate(scheduledOnly)).toBe('2026-12-01')
    expect(taskDueDate(scheduledOnly)).toBe('')
    expect(isTaskActive(scheduledOnly)).toBe(true)
  })

  it('uses the explicit due date as the deadline and start date as the work day', () => {
    const item = task('separate dates', { date: '2026-12-10', start: '2026-12-08T11:00' })
    expect(taskScheduledDate(item)).toBe('2026-12-08')
    expect(taskDueDate(item)).toBe('2026-12-10')
    expect(taskRecurrenceAnchorDate(item)).toBe('2026-12-08')
  })

  it('normalizes legacy or unknown statuses safely', () => {
    expect(normalizeTaskStatus(undefined)).toBe('Not started')
    expect(normalizeTaskStatus('Waiting')).toBe('Not started')
    expect(normalizeTaskStatus('Completed')).toBe('Completed')
  })
})

describe('task summary accounting', () => {
  it('counts concrete task instances once and keeps recurring rules out of completion metrics', () => {
    const rows = [
      task('weekly rule', { recurrence: 'Weekly', recurrenceDay: 'Sunday' }),
      task('completed one-off', { status: 'Completed', date: '2026-12-01' }),
      task('completed occurrence', { status: 'Completed', recurrenceSource: 'weekly-rule', date: '2026-12-02' }),
      task('overdue open', { status: 'In progress', date: '2026-12-05' }),
      task('deferred', { status: 'Deferred', date: '2026-12-04' }),
      task('cancelled', { status: 'Cancelled', date: '2026-12-03' }),
      task('today instance', { status: 'Not started', date: '2026-12-12', start: '2026-12-06T11:00', recurrenceSource: 'weekly-rule' }),
      task('future instance', { status: 'Not started', date: '2026-12-19', start: '2026-12-19T11:00', recurrenceSource: 'weekly-rule' }),
    ]
    expect(summarizeTasks(rows, '2026-12-06')).toEqual({
      completed: 2,
      open: 4,
      active: 3,
      deferred: 1,
      cancelled: 1,
      total: 6,
      percent: 40,
      overdue: 1,
      scheduledToday: 1,
      recurringSchedules: 1,
      upcoming: 1,
      progressDenominator: 5,
      progressCompleted: 2,
      uniqueTasks: 6,
      plannedAllocations: 0,
      dueToday: 0,
      inProgress: 1,
      notStarted: 2,
      plannedToday: 1,
    })
  })

  it('includes an already-due task even when its scheduled work block is later', () => {
    const result = summarizeTasks([
      task('late deadline / future appointment', { status: 'In progress', date: '2026-12-05', start: '2026-12-10T11:00' }),
      task('future due and future schedule', { status: 'Not started', date: '2026-12-19', start: '2026-12-19T11:00' }),
    ], '2026-12-06')
    expect(result.progressDenominator).toBe(1)
    expect(result.overdue).toBe(1)
    expect(result.upcoming).toBe(1)
  })

  it('counts a dated recurring master as its first occurrence, but not as an extra rule row', () => {
    const result = summarizeTasks([
      task('weekly first occurrence', { status: 'Completed', date: '2026-12-06', recurrence: 'Weekly', recurrenceDay: 'Sunday' }),
    ], '2026-12-06')
    expect(result).toMatchObject({
      completed: 1, total: 1, percent: 100, recurringSchedules: 1,
      progressCompleted: 1, progressDenominator: 1,
    })
  })

  it('excludes cancelled work from the completion denominator but counts deferred as unfinished', () => {
    expect(summarizeTasks([
      task('done', { status: 'Completed' }),
      task('deferred', { status: 'Deferred' }),
      task('cancelled', { status: 'Cancelled' }),
    ], '2026-12-06')).toMatchObject({ completed: 1, open: 1, total: 2, percent: 50 })
  })

  it('counts daily plan allocations as workload but not as extra master tasks or completions', () => {
    const result = summarizeTasks([
      task('economics-master', { status: 'In progress', date: '2026-12-14', start: '2026-12-07T08:00' }),
      ...Array.from({ length: 7 }, (_, index) => task(`economics-day-${index + 1}`, {
        status: index === 0 ? 'Completed' : 'Not started',
        date: '2026-12-14',
        start: `2026-12-${String(7 + index).padStart(2, '0')}T08:00`,
        planAllocation: true,
        planGroupId: 'economics-master',
      })),
    ], '2026-12-07')
    expect(result).toMatchObject({
      total: 1, uniqueTasks: 1, completed: 0, open: 1,
      plannedAllocations: 7, plannedToday: 1, dueToday: 0,
      progressDenominator: 1, progressCompleted: 0,
    })
  })

  it('does not hide a master task scheduled today when its daily allocations are only in a future week', () => {
    const result = summarizeTasks([
      task('master', { status: 'In progress', start: '2026-12-07T08:00' }),
      task('future-allocation', { status: 'Not started', start: '2026-12-14T08:00', allocationDate: '2026-12-14', planAllocation: true, planGroupId: 'master' }),
    ], '2026-12-07')
    expect(result.plannedToday).toBe(1)
    expect(result.plannedAllocations).toBe(1)
  })

  it('returns zero-safe values for an empty task list', () => {
    expect(summarizeTasks([], '2026-12-06')).toEqual({
      completed: 0, open: 0, active: 0, deferred: 0, cancelled: 0,
      total: 0, percent: 0, overdue: 0, scheduledToday: 0, recurringSchedules: 0, upcoming: 0, progressDenominator: 0, progressCompleted: 0,
      uniqueTasks: 0, plannedAllocations: 0, dueToday: 0, inProgress: 0, notStarted: 0, plannedToday: 0,
    })
  })
})

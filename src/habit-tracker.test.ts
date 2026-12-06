import { describe, expect, it } from 'vitest'
import type { RecordBase } from './db'
import { habitConsistency, habitLogTitle, habitStreak, habitWindow, isHabitComplete, listActiveHabits } from './habit-tracker'

const row = (id: string, title: string, value: unknown, date = '2026-12-01'): RecordBase => ({
  id, kind: 'setting', title, value, date,
  createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z',
})

const history = [
  row('h1', 'habit-definition', { name: 'Read', createdOn: '2026-12-01', active: true }),
  row('old', 'habit-definition', { name: 'Archived', createdOn: '2026-11-01', active: false }),
  row('d6', habitLogTitle('h1', '2026-12-06'), { habitId: 'h1', completed: true }),
  row('d5', habitLogTitle('h1', '2026-12-05'), { habitId: 'h1', completed: true }),
  row('d4', habitLogTitle('h1', '2026-12-04'), { habitId: 'h1', completed: true }),
  row('d2', habitLogTitle('h1', '2026-12-02'), { habitId: 'h1', completed: true }),
]

describe('local habit tracking', () => {
  it('lists only active habit definitions', () => {
    expect(listActiveHabits(history).map(habit => habit.value.name)).toEqual(['Read'])
  })
  it('detects daily check-ins without creating records', () => {
    expect(isHabitComplete(history, 'h1', '2026-12-06')).toBe(true)
    expect(isHabitComplete(history, 'h1', '2026-12-03')).toBe(false)
  })
  it('calculates a consecutive streak from the selected day', () => {
    expect(habitStreak(history, 'h1', '2026-12-06', '2026-12-01')).toBe(3)
    expect(habitStreak(history, 'h1', '2026-12-03', '2026-12-01')).toBe(0)
  })
  it('uses only days since the habit start date for the consistency denominator', () => {
    expect(habitWindow('2026-12-06', '2026-12-01')).toHaveLength(6)
    expect(habitConsistency(history, 'h1', '2026-12-06', '2026-12-01')).toBe(50)
  })
})

import { describe, expect, it } from 'vitest'
import { dueWeeklyBackupAt, mostRecentSunday1159, nextSunday1159 } from './domain-backup'

describe('weekly local backup schedule', () => {
  it('targets Sunday at 23:59 in the device local timezone', () => {
    const now = new Date(2026, 11, 6, 23, 59, 20)
    const due = mostRecentSunday1159(now)
    expect([due.getDay(), due.getHours(), due.getMinutes()]).toEqual([0, 23, 59])
  })

  it('returns the prior Sunday while the current Sunday slot is still in the future', () => {
    const now = new Date(2026, 11, 6, 23, 58, 30)
    const due = mostRecentSunday1159(now)
    expect(due.getDate()).toBe(29)
    expect(due.getHours()).toBe(23)
    expect(due.getMinutes()).toBe(59)
  })

  it('returns the next Sunday slot and skips today after 23:59', () => {
    const now = new Date(2026, 11, 6, 23, 59, 30)
    const next = nextSunday1159(now)
    expect(next.getDate()).toBe(13)
    expect(next.getDay()).toBe(0)
    expect(next.getHours()).toBe(23)
    expect(next.getMinutes()).toBe(59)
  })

  it('runs only for slots after the feature was enabled and avoids duplicate weekly runs', () => {
    const enabledAt = new Date(2026, 11, 1, 10, 0).toISOString()
    const now = new Date(2026, 11, 6, 23, 59, 40)
    expect(dueWeeklyBackupAt({ enabled: true, enabledAt }, now)?.getDay()).toBe(0)
    const slot = mostRecentSunday1159(now).toISOString()
    expect(dueWeeklyBackupAt({ enabled: true, enabledAt, lastScheduledFor: slot }, now)).toBeNull()
    expect(dueWeeklyBackupAt({ enabled: false, enabledAt }, now)).toBeNull()
  })
})

export interface WeeklyBackupSettings {
  enabled?: boolean
  enabledAt?: string | null
  lastScheduledFor?: string | null
  lastRunAt?: string | null
}

/** Most recent Sunday at 23:59 in the device's local timezone. */
export function mostRecentSunday1159(now: Date): Date {
  const scheduled = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 0, 0)
  scheduled.setDate(scheduled.getDate() - scheduled.getDay())
  if (scheduled.getTime() > now.getTime()) scheduled.setDate(scheduled.getDate() - 7)
  return scheduled
}

/** Next Sunday at 23:59 in the device's local timezone. */
export function nextSunday1159(now: Date): Date {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 0, 0)
  next.setDate(next.getDate() + ((7 - next.getDay()) % 7))
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 7)
  return next
}

/** Return the scheduled slot to run, if a weekly backup is due and not yet recorded. */
export function dueWeeklyBackupAt(settings: WeeklyBackupSettings | undefined, now: Date): Date | null {
  if (!settings?.enabled || !settings.enabledAt) return null
  const due = mostRecentSunday1159(now)
  const enabledAt = new Date(settings.enabledAt).getTime()
  if (!Number.isFinite(enabledAt) || due.getTime() <= enabledAt) return null
  const lastScheduled = settings.lastScheduledFor ? new Date(settings.lastScheduledFor).getTime() : 0
  if (Number.isFinite(lastScheduled) && due.getTime() <= lastScheduled) return null
  return due
}

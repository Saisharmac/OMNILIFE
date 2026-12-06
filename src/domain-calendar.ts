/** Calendar, scheduling and recurring-date calculations. */
import { monthOf, type PlainRecord } from './domain-finance'

export function taskOccursOnDate(task: PlainRecord, date: string): boolean {
  if (task.archived === true) return false
  const startDate = String(task.start || '').slice(0, 10)
  const endDate = String(task.end || '').slice(0, 10) || startDate
  if (startDate && date >= startDate && date <= endDate) return true
  return task.date === date
}

export function taskOccursInMonth(task: PlainRecord, month: string): boolean {
  if (task.archived === true) return false
  const startDate = String(task.start || '').slice(0, 10)
  const endDate = String(task.end || '').slice(0, 10) || startDate
  const parts = month.split('-').map(Number)
  const first = parts[0] + '-' + String(parts[1]).padStart(2, '0') + '-01'
  const last = parts[0] + '-' + String(parts[1]).padStart(2, '0') + '-' + String(new Date(parts[0], parts[1], 0).getDate()).padStart(2, '0')
  const dueInMonth = String(task.date || '').slice(0, 7) === month
  const scheduledInMonth = !!startDate && endDate >= first && startDate <= last
  return dueInMonth || scheduledInMonth
}

export function eventOccursInMonth(event: PlainRecord, month: string): boolean {
  const start = String(event.date || '')
  const end = String(event.endDate || event.date || '')
  const parts = month.split('-').map(Number)
  if (!start || !parts[0] || !parts[1]) return false
  const first = parts[0] + '-' + String(parts[1]).padStart(2, '0') + '-01'
  const last = parts[0] + '-' + String(parts[1]).padStart(2, '0') + '-' + String(new Date(parts[0], parts[1], 0).getDate()).padStart(2, '0')
  return end >= first && start <= last
}

export function shiftDateByDays(date: string, days: number): string {
  const parts = date.split('-').map(Number)
  const value = new Date(parts[0], parts[1] - 1, parts[2], 12)
  value.setDate(value.getDate() + days)
  return value.getFullYear() + '-' + String(value.getMonth() + 1).padStart(2, '0') + '-' + String(value.getDate()).padStart(2, '0')
}

export function rebaseDateTime(value: string | undefined, sourceDate: string, occurrenceDate: string): string | undefined {
  if (!value || !value.includes('T')) return value
  const originalDate = value.slice(0, 10) || sourceDate
  const time = value.slice(11)
  const offset = Math.round((new Date(originalDate + 'T12:00:00').getTime() - new Date(sourceDate + 'T12:00:00').getTime()) / 86400000)
  return shiftDateByDays(occurrenceDate, offset) + 'T' + time
}

export function eventOccursOnDate(event: PlainRecord, date: string): boolean {
  const start = String(event.date || '')
  const end = String(event.endDate || event.date || '')
  return Boolean(start && date >= start && date <= end)
}

export function shiftCalendarDate(date: string, view: string, amount: number): string {
  const parts = date.split('-').map(Number)
  const current = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1, 12)
  if (view === 'Year') return String(current.getFullYear() + amount) + '-01-01'
  if (view === 'Month') {
    current.setDate(1)
    current.setMonth(current.getMonth() + amount)
  } else current.setDate(current.getDate() + amount * (view === 'Week' ? 7 : 1))
  return current.getFullYear() + '-' + String(current.getMonth() + 1).padStart(2, '0') + '-' + String(current.getDate()).padStart(2, '0')
}

function toMinutes(value: string): number {
  const match = value.match(/(?:T|^)(\d{1,2}):(\d{2})/)
  if (!match) return NaN
  const hours = Number(match[1]), minutes = Number(match[2])
  return hours <= 24 && minutes <= 59 && (hours < 24 || minutes === 0) ? hours * 60 + minutes : NaN
}

export function minutesBetween(start?: string, end?: string): number {
  if (!start || !end) return 0
  const from = toMinutes(start), rawEnd = toMinutes(end)
  if (!Number.isFinite(from) || !Number.isFinite(rawEnd)) return 0
  return rawEnd >= from ? rawEnd - from : 1440 - from + rawEnd
}

export function timeRangeCoversHour(start?: string, end?: string, hour = 0): boolean {
  if (!start || !Number.isInteger(hour) || hour < 0 || hour > 23) return false
  const from = toMinutes(start)
  if (!Number.isFinite(from) || from >= 1440) return false
  if (!end) return Math.floor(from / 60) === hour
  let to = toMinutes(end)
  if (!Number.isFinite(to)) return false
  if (to < from) to += 1440
  if (to === from) return Math.floor(from / 60) === hour
  const cellStart = hour * 60
  const cellEnd = cellStart + 60
  const overlapsSameDay = from < cellEnd && to > cellStart
  const overlapsFollowingDay = to > 1440 && from < cellEnd + 1440 && to > cellStart + 1440
  return overlapsSameDay || overlapsFollowingDay
}

export function recurrenceDates(startDate: string, recurrence: string, throughDate: string, limit = 5000): string[] {
  if (!startDate || !recurrence || recurrence === 'None' || throughDate <= startDate) return []
  const cursor = new Date(startDate + 'T12:00:00')
  if (Number.isNaN(cursor.getTime())) return []
  const anchorDay = cursor.getDate(), dates: string[] = []
  const toISO = (date: Date) => date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0')
  for (let i = 0; i < limit; i++) {
    if (recurrence === 'Daily') cursor.setDate(cursor.getDate() + 1)
    else if (recurrence === 'Weekly') cursor.setDate(cursor.getDate() + 7)
    else if (recurrence === 'Monthly') {
      cursor.setDate(1)
      cursor.setMonth(cursor.getMonth() + 1)
      cursor.setDate(Math.min(anchorDay, new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate()))
    } else if (recurrence === 'Yearly') {
      const originalMonth = cursor.getMonth()
      const originalDay = cursor.getDate()
      cursor.setFullYear(cursor.getFullYear() + 1)
      if (cursor.getMonth() !== originalMonth) cursor.setDate(0)
      else cursor.setDate(originalDay)
    } else return dates
    const next = toISO(cursor)
    if (next > throughDate) return dates
    dates.push(next)
  }
  return dates
}

/** Return recurrence dates in an inclusive window, preserving the original weekday/time anchor. */
export function recurrenceDatesBetween(startDate: string, recurrence: string, fromDate: string, throughDate: string, limit = 5000, weeklyDay?: number): string[] {
  if (!startDate || !fromDate || !throughDate || throughDate < fromDate || recurrence === 'None') return []
  if (!['Daily', 'Weekly', 'Monthly', 'Yearly'].includes(recurrence)) return []
  const cursor = new Date(startDate + 'T12:00:00')
  const from = new Date(fromDate + 'T12:00:00')
  const to = new Date(throughDate + 'T12:00:00')
  if (![cursor, from, to].every(value => Number.isFinite(value.getTime()))) return []
  const anchorDay = cursor.getDate()
  const toISO = (date: Date) => date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0')
  const advance = () => {
    if (recurrence === 'Daily') cursor.setDate(cursor.getDate() + 1)
    else if (recurrence === 'Weekly') cursor.setDate(cursor.getDate() + 7)
    else if (recurrence === 'Monthly') {
      cursor.setDate(1)
      cursor.setMonth(cursor.getMonth() + 1)
      cursor.setDate(Math.min(anchorDay, new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate()))
    } else {
      const month = cursor.getMonth()
      cursor.setFullYear(cursor.getFullYear() + 1)
      if (cursor.getMonth() !== month) cursor.setDate(0)
    }
  }
  if (recurrence === 'Weekly' && Number.isInteger(weeklyDay) && weeklyDay! >= 0 && weeklyDay! <= 6) {
    cursor.setDate(cursor.getDate() + 1)
    while (cursor.getDay() !== weeklyDay) cursor.setDate(cursor.getDate() + 1)
  } else advance()
  let skipped = 0
  while (toISO(cursor) < fromDate && skipped < 100000) {
    advance()
    skipped++
  }
  const dates: string[] = []
  while (toISO(cursor) <= throughDate && dates.length < limit) {
    dates.push(toISO(cursor))
    advance()
  }
  return dates
}

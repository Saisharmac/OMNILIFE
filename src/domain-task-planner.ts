import type { RecordBase } from './db'

export interface DailyPlanInput {
  planStartDate?: string
  planEndDate?: string
  dailyMinutes?: number | string
  planStartTime?: string
  [key: string]: unknown
}

export interface DailyPlanReconciliation {
  upserts: RecordBase[]
  archivedIds: string[]
  activeCount: number
  createdCount: number
}

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T12:00:00')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function inclusivePlanDates(start: string, end: string, limit = 366): string[] {
  if (!validDate(start) || !validDate(end) || end < start) throw new Error('Choose a valid plan start and end date.')
  const first = new Date(start + 'T12:00:00')
  const last = new Date(end + 'T12:00:00')
  const count = Math.round((last.getTime() - first.getTime()) / 86400000) + 1
  if (count > limit) throw new Error(`A daily plan can cover up to ${limit} days.`)
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(first)
    date.setDate(date.getDate() + index)
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0')
  })
}

function addMinutes(date: string, time: string, minutes: number): { start: string; end: string } {
  const [hour, minute] = time.split(':').map(Number)
  const startDate = new Date(date + 'T' + String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0') + ':00')
  const endDate = new Date(startDate.getTime() + minutes * 60000)
  const toLocal = (value: Date) => value.getFullYear() + '-' + String(value.getMonth() + 1).padStart(2, '0') + '-' + String(value.getDate()).padStart(2, '0') + 'T' + String(value.getHours()).padStart(2, '0') + ':' + String(value.getMinutes()).padStart(2, '0')
  return { start: toLocal(startDate), end: toLocal(endDate) }
}

/** Reconcile a date-range plan without discarding daily progress or deleting removed days. */
export function reconcileDailyPlan(
  master: RecordBase & DailyPlanInput,
  existing: RecordBase[],
  newId: () => string,
  now = new Date().toISOString(),
): DailyPlanReconciliation {
  const related = existing.filter(row => row.kind === 'task' && (row.planGroupId === master.id || row.masterTaskId === master.id) && (row.planAllocation === true || row.allocationType === 'daily'))
  const activeByDate = new Map<string, RecordBase>()
  for (const row of related.filter(item => item.archived !== true)) {
    const date = String(row.allocationDate || row.start || row.date || '').slice(0, 10)
    if (date && !activeByDate.has(date)) activeByDate.set(date, row)
  }
  const hasRange = Boolean(master.planStartDate || master.planEndDate)
  const dates = hasRange && master.planArchived !== true ? inclusivePlanDates(String(master.planStartDate || ''), String(master.planEndDate || '')) : []
  const dailyMinutes = Number(master.dailyMinutes || 0)
  if (hasRange && (!Number.isInteger(dailyMinutes) || dailyMinutes < 1 || dailyMinutes > 1440)) {
    throw new Error('Daily minutes must be a whole number between 1 and 1,440.')
  }
  const time = String(master.planStartTime || '09:00')
  if (hasRange && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('Choose a valid daily start time.')
  const dateSet = new Set(dates)
  const upserts: RecordBase[] = []
  let createdCount = 0
  for (const date of dates) {
    const previous = activeByDate.get(date) || related.find(row => row.archived === true && String(row.allocationDate || '').slice(0, 10) === date)
    const timeRange = addMinutes(date, time, dailyMinutes)
    const row: RecordBase = {
      ...(previous || {}),
      id: previous?.id || newId(),
      kind: 'task',
      title: master.title + ' · ' + date,
      date: master.date || '',
      start: timeRange.start,
      end: timeRange.end,
      status: previous?.status || 'Not started',
      priority: master.priority || 'Medium',
      category: master.category || '',
      description: master.description || '',
      estimate: dailyMinutes,
      actual: Number(previous?.actual || 0),
      planAllocation: true,
      allocationType: 'daily',
      planGroupId: master.id,
      masterTaskId: master.id,
      allocationDate: date,
      archived: false,
      archivedAt: '',
      updatedAt: now,
      createdAt: previous?.createdAt || now,
    }
    upserts.push(row)
    if (!previous) createdCount++
  }
  const archivedIds = related.filter(row => {
    if (row.archived === true) return false
    const date = String(row.allocationDate || row.start || row.date || '').slice(0, 10)
    return !dateSet.has(date) || activeByDate.get(date)?.id !== row.id
  }).map(row => row.id)
  for (const row of related) {
    if (archivedIds.includes(row.id)) upserts.push({ ...row, archived: true, archivedAt: now, updatedAt: now })
  }
  return { upserts, archivedIds, activeCount: dates.length, createdCount }
}

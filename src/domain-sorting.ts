export type RecordSortMode = 'recommended' | 'default' | 'oldest' | 'newest' | 'title' | 'date-oldest' | 'date-newest' | 'priority' | 'status'
type SortRecord = { id?: string; kind?: string; title?: string; createdAt?: string; updatedAt?: string; date?: string; start?: string; priority?: string; status?: string; [key: string]: unknown }
const priorityRank: Record<string, number> = { Urgent: 0, High: 1, Medium: 2, Normal: 2, Low: 3 }
function compareText(a: unknown, b: unknown): number {
  return String(a ?? '').localeCompare(String(b ?? ''), undefined, { sensitivity: 'base', numeric: true })
}
function compareStable(a: SortRecord, b: SortRecord): number {
  return compareText(a.title, b.title) || compareText(a.id, b.id)
}
function compareOptionalDate(a: unknown, b: unknown, direction: 1 | -1): number {
  const left = String(a || ''), right = String(b || '')
  if (!left && !right) return 0
  if (!left) return 1
  if (!right) return -1
  return left.localeCompare(right) * direction
}
function dueDate(record: SortRecord): string {
  return String(record.date || '').slice(0, 10)
}
function scheduledDate(record: SortRecord): string {
  const start = String(record.start || '')
  return (start.includes('T') ? start.slice(0, 10) : '') || dueDate(record) || String(record.end || '').slice(0, 10)
}
function compareTaskPlan(a: SortRecord, b: SortRecord): number {
  return compareOptionalDate(dueDate(a), dueDate(b), 1) ||
    compareOptionalDate(scheduledDate(a), scheduledDate(b), 1) ||
    compareText(String(a.start || '').slice(11, 16), String(b.start || '').slice(11, 16)) ||
    (priorityRank[String(a.priority || 'Medium')] ?? 4) - (priorityRank[String(b.priority || 'Medium')] ?? 4) ||
    compareStable(a, b)
}
/** Stable, display-only sorting. Missing dates remain last in both date directions. */
export function compareRecordsByMode(a: SortRecord, b: SortRecord, mode: RecordSortMode, page: string): number {
  let result = 0
  if (mode === 'oldest') result = compareOptionalDate(a.createdAt, b.createdAt, 1)
  else if (mode === 'newest') result = compareOptionalDate(a.createdAt, b.createdAt, -1)
  else if (mode === 'title') result = compareText(a.title, b.title)
  else if (mode === 'date-oldest') result = compareOptionalDate(a.date, b.date, 1)
  else if (mode === 'date-newest') result = compareOptionalDate(a.date, b.date, -1)
  else if (mode === 'priority') result = (priorityRank[String(a.priority || 'Medium')] ?? 4) - (priorityRank[String(b.priority || 'Medium')] ?? 4)
  else if (mode === 'status') result = compareText(a.status, b.status)
  else if (page === 'tasks') return compareTaskPlan(a, b)
  else result = compareOptionalDate(a.updatedAt, b.updatedAt, -1)
  return result || compareStable(a, b)
}

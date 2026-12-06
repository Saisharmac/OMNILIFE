/** Canonical task semantics shared by task views and summaries. */
export type TaskStatus = 'Inbox' | 'Not started' | 'In progress' | 'Completed' | 'Deferred' | 'Cancelled'

export type TaskLike = {
  kind?: string
  status?: unknown
  date?: string
  start?: string
  end?: string
  recurrence?: string
  recurrenceSource?: string
  recurrenceState?: unknown
  recurrenceDay?: unknown
  checklist?: unknown
  actual?: unknown
  completedAt?: unknown
  completionDate?: unknown
  [key: string]: unknown
}

const STATUSES: TaskStatus[] = ['Inbox', 'Not started', 'In progress', 'Completed', 'Deferred', 'Cancelled']
const NON_ACTIVE = new Set<TaskStatus>(['Completed', 'Deferred', 'Cancelled'])

export function normalizeTaskStatus(status: unknown): TaskStatus {
  return STATUSES.includes(status as TaskStatus) ? status as TaskStatus : 'Not started'
}

/** A recurring master stores the repeat rule on its original (first) task occurrence. */
export function isRecurringTaskMaster(task: TaskLike): boolean {
  return task.kind === 'task' && !task.recurrenceSource && Boolean(task.recurrence && task.recurrence !== 'None')
}


/** Pause the recurrence rule without changing the status of its first task occurrence. */
export function isRecurringSchedulePaused(task: TaskLike): boolean {
  if (!isRecurringTaskMaster(task)) return false
  if (task.recurrenceState === 'Paused') return true
  if (task.recurrenceState === 'Active') return false
  // Backward compatibility: old recurring records used Cancelled to stop the rule.
  return normalizeTaskStatus(task.status) === 'Cancelled'
}

export function isConcreteTask(task: TaskLike): boolean {
  if (task.kind !== 'task') return false
  // The original recurring record is also its first dated occurrence. Count it once.
  // A recurrence rule without an anchor date/start is only a rule, not executable work.
  return !isRecurringTaskMaster(task) || Boolean(taskRecurrenceAnchorDate(task))
}


/** Create an independent task occurrence without carrying completion or time-tracking state forward. */
export function resetRecurringTaskProgress(task: TaskLike): TaskLike {
  const copy: TaskLike = { ...task, status: 'Not started' }
  if (Array.isArray(task.checklist)) {
    copy.checklist = task.checklist.map((item: unknown) => {
      if (typeof item === 'string') return { text: item, done: false }
      if (item && typeof item === 'object') return { ...(item as Record<string, unknown>), done: false }
      return { text: String(item ?? ''), done: false }
    })
  }
  delete copy.actual
  delete copy.recurrenceState
  delete copy.recurrenceDay
  delete copy.completedAt
  delete copy.completionDate
  return copy
}

/** The day the user intends to work on the task; fall back to its deadline if unscheduled. */
export function taskScheduledDate(task: TaskLike): string {
  const start = String(task.start || '')
  return (start.includes('T') ? start.slice(0, 10) : '') || String(task.date || task.end || '').slice(0, 10)
}


/** Anchor recurring generation to the scheduled start day when one is supplied. */
export function taskRecurrenceAnchorDate(task: TaskLike): string {
  const start = String(task.start || '')
  return (start.includes('T') ? start.slice(0, 10) : '') || String(task.date || '').slice(0, 10)
}

/** Only the explicit Due date field is a deadline. A scheduled start is not overdue by itself. */
export function taskDueDate(task: TaskLike): string {
  return String(task.date || '').slice(0, 10)
}

export function isTaskActive(task: TaskLike): boolean {
  return !NON_ACTIVE.has(normalizeTaskStatus(task.status))
}

export interface TaskSummary {
  completed: number
  open: number
  active: number
  deferred: number
  cancelled: number
  total: number
  percent: number
  overdue: number
  scheduledToday: number
  recurringSchedules: number
  upcoming: number
  progressDenominator: number
  progressCompleted: number
  /** Unique obligations; daily allocations sharing a planGroupId count once. */
  uniqueTasks: number
  /** Individual scheduled work blocks, not master obligations. */
  plannedAllocations: number
  dueToday: number
  inProgress: number
  notStarted: number
  plannedToday: number
}

export function summarizeTasks(tasks: TaskLike[], today: string): TaskSummary {
  const schedules = tasks.filter(isRecurringTaskMaster)
  const concrete = tasks.filter(isConcreteTask)
  // A duration-task planner may materialize daily work blocks as child records.
  // They are allocations, not new obligations. Legacy and recurring records
  // remain independent unless explicitly marked as a plan allocation.
  const isAllocation = (task: TaskLike) => task.planAllocation === true || task.allocationType === 'daily'
  const allocations = concrete.filter(task => isAllocation(task) && task.archived !== true)
  const obligations = concrete.filter(task => !isAllocation(task))
  const uniqueKeys = new Set(obligations.filter(task => normalizeTaskStatus(task.status) !== 'Cancelled').map(task => String(task.planGroupId || task.masterTaskId || task.parentTaskId || task.id || '')))
  const completed = obligations.filter(task => normalizeTaskStatus(task.status) === 'Completed').length
  const cancelled = obligations.filter(task => normalizeTaskStatus(task.status) === 'Cancelled').length
  const deferred = obligations.filter(task => normalizeTaskStatus(task.status) === 'Deferred').length
  const activeTasks = obligations.filter(isTaskActive)
  const inProgress = obligations.filter(task => normalizeTaskStatus(task.status) === 'In progress').length
  const notStarted = obligations.filter(task => ['Inbox', 'Not started'].includes(normalizeTaskStatus(task.status))).length
  const dueToday = activeTasks.filter(task => taskDueDate(task) === today).length
  const allocationGroups = new Set(allocations.filter(task => taskScheduledDate(task) === today).map(task => String(task.planGroupId || task.masterTaskId || task.parentTaskId || '')))
  const plannedToday = concrete.filter(task => task.archived !== true).filter(task => {
    if (taskScheduledDate(task) !== today) return false
    if (task.planAllocation === true || task.allocationType === 'daily') return true
    if (!isTaskActive(task)) return false
    const key = String(task.id || '')
    return !allocationGroups.has(key)
  }).length
  const active = activeTasks.length
  const total = obligations.length - cancelled
  const overdue = activeTasks.filter(task => {
    const due = taskDueDate(task)
    return Boolean(due && due < today)
  }).length
  const scheduledToday = activeTasks.filter(task => taskScheduledDate(task) === today).length
  const dueToDate = obligations.filter(task => {
    if (normalizeTaskStatus(task.status) === 'Cancelled') return false
    const scheduled = taskScheduledDate(task)
    const due = taskDueDate(task)
    return (!scheduled && !due) || Boolean((scheduled && scheduled <= today) || (due && due <= today))
  })
  const progressCompleted = dueToDate.filter(task => normalizeTaskStatus(task.status) === 'Completed').length
  const progressDenominator = dueToDate.length
  const upcoming = activeTasks.filter(task => {
    const scheduled = taskScheduledDate(task)
    const due = taskDueDate(task)
    return Boolean(scheduled && scheduled > today) && !(due && due < today)
  }).length
  return {
    completed,
    open: active + deferred,
    active,
    deferred,
    cancelled,
    total,
    percent: progressDenominator ? Math.round(progressCompleted / progressDenominator * 100) : 0,
    overdue,
    scheduledToday,
    recurringSchedules: schedules.length,
    upcoming,
    progressDenominator,
    progressCompleted,
    uniqueTasks: uniqueKeys.size,
    plannedAllocations: allocations.length,
    dueToday,
    inProgress,
    notStarted,
    plannedToday,
  }
}

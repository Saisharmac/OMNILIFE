import { useState } from 'react'
import type { RecordBase } from './db'

export const TASK_STATUSES = ['Inbox', 'Not started', 'In progress', 'Completed', 'Deferred', 'Cancelled'] as const
export type TaskStatus = typeof TASK_STATUSES[number]
export type TaskDateScope = 'Today' | 'Overdue' | 'Upcoming' | 'All dates'

export function localDateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function taskScheduledDate(task: RecordBase): string {
  const start = String(task.start || '')
  const startDate = start.includes('T') ? start.slice(0, 10) : ''
  return startDate || String(task.date || task.end || '').slice(0, 10)
}

export function taskDueDate(task: RecordBase): string {
  return String(task.date || '').slice(0, 10)
}

export function taskSortDate(task: RecordBase): string {
  return taskDueDate(task) || taskScheduledDate(task)
}

export function compareTasksByDueDate(a: RecordBase, b: RecordBase): number {
  const dueA = taskDueDate(a) || '9999-12-31'
  const dueB = taskDueDate(b) || '9999-12-31'
  if (dueA !== dueB) return dueA.localeCompare(dueB)
  const scheduledA = taskScheduledDate(a) || '9999-12-31'
  const scheduledB = taskScheduledDate(b) || '9999-12-31'
  if (scheduledA !== scheduledB) return scheduledA.localeCompare(scheduledB)
  const timeA = String(a.start || '').slice(11, 16) || '99:99'
  const timeB = String(b.start || '').slice(11, 16) || '99:99'
  if (timeA !== timeB) return timeA.localeCompare(timeB)
  const priorityRank: Record<string, number> = { Urgent: 0, High: 1, Medium: 2, Normal: 2, Low: 3 }
  const rankA = priorityRank[String(a.priority || 'Medium')] ?? 2
  const rankB = priorityRank[String(b.priority || 'Medium')] ?? 2
  return rankA - rankB || a.title.localeCompare(b.title)
}

export function filterTasksByDateScope(tasks: RecordBase[], scope: TaskDateScope, today = localDateKey()): RecordBase[] {
  return tasks.filter(task => {
    const scheduledDate = taskScheduledDate(task)
    const dueDate = taskDueDate(task)
    if (scope === 'Today') return scheduledDate === today
    if (scope === 'Upcoming') return scheduledDate > today && !(dueDate && dueDate < today)
    if (scope === 'Overdue') return Boolean(dueDate && dueDate < today) && !['Completed', 'Cancelled', 'Deferred'].includes(normalizeTaskStatus(task.status))
    return true
  }).sort(compareTasksByDueDate)
}

export function normalizeTaskStatus(status: unknown): TaskStatus {
  return TASK_STATUSES.includes(status as TaskStatus) ? status as TaskStatus : 'Not started'
}

export function groupTasksByStatus(tasks: RecordBase[]): Record<TaskStatus, RecordBase[]> {
  const groups = {} as Record<TaskStatus, RecordBase[]>
  for (const status of TASK_STATUSES) groups[status] = []
  for (const task of tasks) groups[normalizeTaskStatus(task.status)].push(task)
  for (const status of TASK_STATUSES) groups[status].sort(compareTasksByDueDate)
  return groups
}

interface Props {
  tasks: RecordBase[]
  today?: string
  onEdit: (task: RecordBase) => void
  onStatusChange: (task: RecordBase, status: TaskStatus) => void
}

const DATE_SCOPES: TaskDateScope[] = ['Today', 'Overdue', 'Upcoming', 'All dates']

export default function TaskBoard({ tasks, today = localDateKey(), onEdit, onStatusChange }: Props) {
  const [dateScope, setDateScope] = useState<TaskDateScope>('Today')
  const scopedTasks = filterTasksByDateScope(tasks, dateScope, today)
  const grouped = groupTasksByStatus(scopedTasks)
  const overdue = (task: RecordBase) => !!taskDueDate(task) && taskDueDate(task) < today && !['Completed', 'Cancelled', 'Deferred'].includes(normalizeTaskStatus(task.status))
  const priorityClass = (priority: unknown) => String(priority || 'Medium').toLowerCase().replace(/[^a-z]/g, '')
  return (
    <div className="task-board-workspace">
      <div className="task-board-date-toolbar">
        <div className="task-board-date-filters" role="group" aria-label="Filter task board by date">
          {DATE_SCOPES.map(scope => (
            <button type="button" className={`filter ${dateScope === scope ? 'selected' : ''}`} aria-pressed={dateScope === scope} key={scope} onClick={() => setDateScope(scope)}>{scope}</button>
          ))}
        </div>
        <small className="task-board-date-hint">
          {dateScope === 'Today' ? `Tasks scheduled to start today, or due today when no start time is set (${today})` : dateScope === 'Upcoming' ? 'Future scheduled tasks; due-date-only tasks use their due date' : dateScope === 'Overdue' ? 'Tasks with an explicit past due date that are still active' : 'All task instances, sorted by due date then scheduled date'}
          {' · '}{scopedTasks.length} {scopedTasks.length === 1 ? 'task' : 'tasks'}
        </small>
      </div>
      <section className="task-board" aria-label="Task board by status">
      {TASK_STATUSES.map(status => (
        <div className={'task-lane task-lane-' + status.toLowerCase().replace(' ', '-')} key={status}>
          <header className="task-lane-head">
            <div><b>{status}</b><small>{grouped[status].length} {grouped[status].length === 1 ? 'task' : 'tasks'}</small></div>
            <span className="task-lane-count">{grouped[status].length}</span>
          </header>
          <div className="task-lane-cards">
            {grouped[status].map(task => {
              const checklist = Array.isArray(task.checklist) ? task.checklist : []
              const completedChecks = checklist.filter((item: any) => typeof item === 'object' && !!item.done).length
              const dueDate = taskDueDate(task)
              const scheduledDate = taskScheduledDate(task)
              return (
                <article className="task-board-card" key={task.id}>
                  <button type="button" className="task-board-open" onClick={() => onEdit(task)}>
                    <span className={'task-priority priority-' + priorityClass(task.priority)}>{task.priority || 'Medium'} priority</span>
                    <b>{task.title}</b>
                    {task.description && <small>{task.description}</small>}
                    <span className="task-board-meta">
                      {dueDate && <span className={overdue(task) ? 'is-overdue' : ''}>{overdue(task) ? 'Overdue · ' : 'Due · '}{dueDate}</span>}
                      {task.start && <span>Scheduled · {scheduledDate}{task.start.includes('T') ? ' · ' + task.start.slice(11, 16) + (task.end && task.end.includes('T') ? '–' + task.end.slice(11, 16) : '') : ''}</span>}
                      {task.recurrenceSource && <span>Recurring occurrence</span>}
                      {task.recurrence && task.recurrence !== 'None' && <span>Repeats {task.recurrence}{task.recurrence === 'Weekly' && task.recurrenceDay ? ' · ' + task.recurrenceDay : ''}</span>}
                      {Number(task.estimate) > 0 && <span>{task.estimate} min</span>}
                      {checklist.length > 0 && <span>{completedChecks}/{checklist.length} checks</span>}
                    </span>
                  </button>
                  <label className="task-board-move">Move to
                    <select aria-label={'Move ' + task.title + ' to status'} value={status} onChange={event => onStatusChange(task, event.target.value as TaskStatus)}>
                      {TASK_STATUSES.map(next => <option key={next} value={next}>{next}</option>)}
                    </select>
                  </label>
                </article>
              )
            })}
            {!grouped[status].length && <div className="task-lane-empty">No tasks in this stage</div>}
          </div>
        </div>
      ))}
      </section>
    </div>
  )
}

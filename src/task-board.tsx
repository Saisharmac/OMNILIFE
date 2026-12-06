import type { RecordBase } from './db'

export const TASK_STATUSES = ['Inbox', 'Not started', 'In progress', 'Completed', 'Deferred', 'Cancelled'] as const
export type TaskStatus = typeof TASK_STATUSES[number]

export function localDateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function normalizeTaskStatus(status: unknown): TaskStatus {
  return TASK_STATUSES.includes(status as TaskStatus) ? status as TaskStatus : 'Not started'
}

export function groupTasksByStatus(tasks: RecordBase[]): Record<TaskStatus, RecordBase[]> {
  const groups = {} as Record<TaskStatus, RecordBase[]>
  for (const status of TASK_STATUSES) groups[status] = []
  for (const task of tasks) groups[normalizeTaskStatus(task.status)].push(task)
  return groups
}

interface Props {
  tasks: RecordBase[]
  onEdit: (task: RecordBase) => void
  onStatusChange: (task: RecordBase, status: TaskStatus) => void
}

export default function TaskBoard({ tasks, onEdit, onStatusChange }: Props) {
  const grouped = groupTasksByStatus(tasks)
  const overdue = (task: RecordBase) => !!task.date && task.date < localDateKey() && !['Completed', 'Cancelled', 'Deferred'].includes(normalizeTaskStatus(task.status))
  const priorityClass = (priority: unknown) => String(priority || 'Medium').toLowerCase().replace(/[^a-z]/g, '')
  return (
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
              const completedChecks = checklist.filter((item: any) => !!item.done).length
              return (
                <article className="task-board-card" key={task.id}>
                  <button type="button" className="task-board-open" onClick={() => onEdit(task)}>
                    <span className={'task-priority priority-' + priorityClass(task.priority)}>{task.priority || 'Medium'} priority</span>
                    <b>{task.title}</b>
                    {task.description && <small>{task.description}</small>}
                    <span className="task-board-meta">
                      {task.date && <span className={overdue(task) ? 'is-overdue' : ''}>{overdue(task) ? 'Overdue · ' : 'Due · '}{task.date}</span>}
                      {(task.start||task.end)&&<span>{task.start?.slice(11,16)||'—'}{task.end?'–'+task.end.slice(11,16):''}</span>}
                      {task.recurrenceSource&&<span>Recurring occurrence</span>}
                      {task.recurrence&&task.recurrence!=='None'&&<span>Repeats {task.recurrence}{task.recurrence==='Weekly'&&task.recurrenceDay?' · '+task.recurrenceDay:''}</span>}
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
  )
}

import type { RecordBase } from './db'
import { compareTasksByDueDate } from './task-board'
import { isRecurringSchedulePaused, normalizeTaskStatus, taskDueDate, taskScheduledDate } from './domain-tasks'

interface Props {
  schedules: RecordBase[]
  occurrences: RecordBase[]
  today: string
  onEdit: (schedule: RecordBase) => void
}

function displayDate(value: string): string {
  if (!value) return 'Not set'
  const date = new Date(value + 'T12:00:00')
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function RecurringSchedulesPanel({ schedules, occurrences, today, onEdit }: Props) {
  return (
    <section className="panel task-schedules-panel">
      <div className="task-schedules-heading">
        <div>
          <div className="panel-title">
            <div><h3>Recurring schedules</h3><p>Each rule is attached to its first dated task. That first occurrence is counted once; later generated dates are separate task occurrences.</p></div>
          </div>
        </div>
        <span className="task-schedule-count">{schedules.length} {schedules.length === 1 ? 'schedule' : 'schedules'}</span>
      </div>
      {schedules.length ? (
        <div className="task-schedule-list">
          {schedules.map(schedule => {
            const generated = occurrences.filter(item => item.recurrenceSource === schedule.id)
            const futureGenerated = generated.filter(item => taskScheduledDate(item) > today)
            const paused = isRecurringSchedulePaused(schedule)
            const upcoming = paused ? [] : generated
              .filter(item => taskScheduledDate(item) >= today && !(taskDueDate(item) && taskDueDate(item) < today) && !['Completed', 'Cancelled', 'Deferred'].includes(normalizeTaskStatus(item.status)))
              .sort(compareTasksByDueDate)
            const next = upcoming[0]
            const cadence = schedule.recurrence === 'Weekly'
              ? 'Weekly · ' + (schedule.recurrenceDay || 'weekday not set')
              : schedule.recurrence === 'Daily' ? 'Every day' : schedule.recurrence === 'Monthly' ? 'Every month' : schedule.recurrence === 'Yearly' ? 'Every year' : 'Repeats ' + String(schedule.recurrence || '—').toLowerCase()
            const startDate = taskScheduledDate(schedule)
            const startValue = String(schedule.start || '')
            const endValue = String(schedule.end || '')
            const timeBlock = startValue.includes('T') ? startValue.slice(11, 16) + (endValue.includes('T') ? '–' + endValue.slice(11, 16) : '') : 'No time block'
            return (
              <article className="task-schedule-row" key={schedule.id}>
                <div className="task-schedule-main">
                  <b>{schedule.title}</b>
                  <span>{cadence} · {schedule.priority || 'Medium'} priority</span>
                  <small>First occurrence / anchor: {displayDate(startDate)} · {timeBlock}</small>
                  <small>
                    {futureGenerated.length} future {futureGenerated.length === 1 ? 'instance' : 'instances'} generated
                    {next ? ' · Next: ' + displayDate(taskScheduledDate(next)) : ' · No upcoming unfinished instance'}
                  </small>
                  {paused ? <small className="task-schedule-cancelled">Paused schedule · no new instances will be generated; existing instances remain</small> : <small className="task-schedule-active">Active schedule · future instances continue to generate</small>}
                </div>
                <button className="secondary-btn" type="button" onClick={() => onEdit(schedule)}>Edit schedule</button>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="task-schedule-empty">No recurring schedules yet. Set a repeat frequency when creating a task to add one here.</div>
      )}
    </section>
  )
}

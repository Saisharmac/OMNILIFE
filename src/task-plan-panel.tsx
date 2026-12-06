import { useState } from 'react'
import type { RecordBase } from './db'
import { normalizeTaskStatus } from './domain-tasks'

interface Props {
  plans: RecordBase[]
  allocations: RecordBase[]
  onEdit: (task: RecordBase) => void
  onStatus: (allocation: RecordBase, status: string) => void
  onActual: (allocation: RecordBase, minutes: number) => void
}

const statuses = ['Not started', 'In progress', 'Completed', 'Deferred', 'Cancelled']
const dateLabel = (value: string) => new Date(value + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })

export default function TaskPlanPanel({ plans, allocations, onEdit, onStatus, onActual }: Props) {
  const [expanded, setExpanded] = useState<string[]>([])
  const [showArchived, setShowArchived] = useState(false)
  const visiblePlans = plans.filter(plan => showArchived || plan.planArchived !== true)
  const toggle = (id: string) => setExpanded(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id])
  return <section className="panel task-plan-panel">
    <div className="panel-title"><div><h3>Multi-day plans</h3><p>Break a larger task into daily work blocks. Each day keeps its own progress.</p></div><button className="text-btn" onClick={() => setShowArchived(value => !value)}>{showArchived ? 'Hide archived' : 'Show archived'}</button></div>
    {!visiblePlans.length && <p className="muted-note">No date-range plans yet. Create a task and set its plan start and end dates to generate daily allocations.</p>}
    {visiblePlans.map(plan => {
      const rows = allocations.filter(row => row.planGroupId === plan.id).sort((a, b) => String(a.allocationDate).localeCompare(String(b.allocationDate)))
      const activeRows = rows.filter(row => row.archived !== true)
      const completed = activeRows.filter(row => normalizeTaskStatus(row.status) === 'Completed').length
      const doneMinutes = activeRows.reduce((sum, row) => sum + Math.max(0, Number(row.actual) || 0), 0)
      const isOpen = expanded.includes(plan.id)
      return <article className="task-plan-card" key={plan.id}>
        <button className="task-plan-heading" onClick={() => toggle(plan.id)} aria-expanded={isOpen}>
          <span><b>{plan.title}</b><small>{plan.planStartDate} → {plan.planEndDate} · {activeRows.length} days · {completed}/{activeRows.length} completed · {doneMinutes} min logged</small></span>
          <span className="task-plan-heading-actions"><span className="tag">{plan.planArchived ? 'Archived' : 'Active'}</span><span>{isOpen ? '−' : '+'}</span></span>
        </button>
        <div className="task-plan-progress"><span style={{ width: (activeRows.length ? completed / activeRows.length * 100 : 0) + '%' }}/></div>
        {isOpen && <div className="task-plan-days">
          <div className="task-plan-actions"><button className="secondary-btn" onClick={() => onEdit(plan)}>Edit plan</button><small>{Number(plan.dailyMinutes) || 0} min/day · starts {String(plan.planStartTime || '09:00')}</small></div>
          {rows.filter(row => showArchived || row.archived !== true).map(row => <div className={'task-plan-day ' + (row.archived ? 'is-archived' : '')} key={row.id}>
            <div className="task-plan-day-title"><b>{dateLabel(String(row.allocationDate || row.date || '').slice(0, 10))}</b><small>{row.start ? String(row.start).slice(11, 16) : 'No time'} · {Number(row.estimate) || 0} min planned</small></div>
            <select aria-label={'Status for ' + row.title} value={normalizeTaskStatus(row.status)} disabled={row.archived === true} onChange={event => onStatus(row, event.target.value)}>{statuses.map(status => <option key={status}>{status}</option>)}</select>
            <label className="task-plan-actual"><span>Actual min</span><input aria-label={'Actual minutes for ' + row.title} type="number" min="0" max="1440" value={Number(row.actual) || 0} disabled={row.archived === true} onChange={event => onActual(row, Math.max(0, Math.min(1440, Number(event.target.value) || 0)))}/></label>
            {row.archived && <small>Archived · progress retained</small>}
          </div>)}
        </div>}
      </article>
    })}
  </section>
}

import { useMemo, useState } from 'react'
import { AlertCircle, Check, Inbox, Lightbulb, Plus, RefreshCw, Search } from 'lucide-react'
import type { RecordBase } from './db'

const TERMINAL_TASK_STATES = ['Completed', 'Cancelled', 'Deferred']
export function isOpenTask(task: RecordBase): boolean {
  return !TERMINAL_TASK_STATES.includes(String(task.status || 'Not started'))
}
export function getSmartInbox(records: RecordBase[], date: string) {
  const tasks = records.filter(record => record.kind === 'task' && record.archived !== true && record.planAllocation !== true && record.allocationType !== 'daily' && isOpenTask(record))
  const overdueTasks = tasks.filter(task => !!task.date && task.date < date).sort((a, b) => String(a.date).localeCompare(String(b.date)))
  const overdueIds = new Set(overdueTasks.map(task => task.id))
  const inboxTasks = tasks.filter(task => String(task.status || '') === 'Inbox' && !overdueIds.has(task.id)).sort((a, b) => {
    const rank: Record<string, number> = { Urgent: 0, High: 1, Medium: 2, Low: 3 }
    return (rank[String(a.priority || 'Medium')] ?? 2) - (rank[String(b.priority || 'Medium')] ?? 2)
      || String(a.date || '9999-12-31').localeCompare(String(b.date || '9999-12-31'))
  })
  const ideas = records.filter(record => record.kind === 'idea'
    && ['Inbox', 'Exploring'].includes(String(record.status || ''))
    && !record.convertedTaskId).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
  return { inboxTasks, overdueTasks, ideas }
}
interface Props {
  records: RecordBase[]
  date: string
  onEdit: (record: RecordBase) => void
  onComplete: (task: RecordBase) => void | Promise<void>
  onConvert: (idea: RecordBase) => void | Promise<void>
  onAddTask: () => void
}
type QueueTab = 'All' | 'Tasks' | 'Ideas'
export default function SmartInbox({ records, date, onEdit, onComplete, onConvert, onAddTask }: Props) {
  const [tab, setTab] = useState<QueueTab>('All')
  const [query, setQuery] = useState('')
  const queue = useMemo(() => getSmartInbox(records, date), [records, date])
  const matches = (record: RecordBase) => [record.title, record.description, record.notes, record.category].some(value => String(value ?? '').toLowerCase().includes(query.trim().toLowerCase()))
  const overdue = tab !== 'Ideas' ? queue.overdueTasks.filter(matches) : []
  const inbox = tab !== 'Ideas' ? queue.inboxTasks.filter(matches) : []
  const ideas = tab !== 'Tasks' ? queue.ideas.filter(matches) : []
  const totalVisible = overdue.length + inbox.length + ideas.length
  return <div className="smart-inbox">
    <section className="panel inbox-hero"><div><span className="eyebrow cyan">TRIAGE CENTER</span><h2>Know what needs attention.</h2><p>One place for overdue work, tasks waiting in Inbox and ideas that have not become actions. Nothing is deleted or rescheduled automatically.</p></div><button className="primary-btn" onClick={onAddTask}><Plus size={16}/> Capture task</button></section>
    <div className="inbox-summary">
      <div className="inbox-summary-card"><AlertCircle size={18}/><div><b>{queue.overdueTasks.length}</b><small>Overdue tasks</small></div></div>
      <div className="inbox-summary-card"><Inbox size={18}/><div><b>{queue.inboxTasks.length}</b><small>Inbox tasks</small></div></div>
      <div className="inbox-summary-card"><Lightbulb size={18}/><div><b>{queue.ideas.length}</b><small>Unprocessed ideas</small></div></div>
    </div>
    <section className="panel">
      <div className="toolbar"><div className="searchbox"><Search size={15}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search your triage queue..." aria-label="Search Smart Inbox"/></div><div className="inbox-filter" role="group" aria-label="Smart Inbox filter">{(['All','Tasks','Ideas'] as QueueTab[]).map(value=><button type="button" key={value} className={tab===value?'selected':''} aria-pressed={tab===value} onClick={()=>setTab(value)}>{value}</button>)}</div></div>
      {tab!=='Ideas'&&<section className="inbox-section"><header className="inbox-section-head"><h3>Overdue tasks</h3><span>{overdue.length}</span></header><div className="inbox-list">
        {overdue.map(task=><article className="inbox-item" key={task.id}><span className="inbox-item-icon"><AlertCircle size={16}/></span><div className="inbox-item-main"><b>{task.title}</b>{task.description&&<p>{task.description}</p>}<div className="inbox-item-meta"><span className="inbox-chip urgent">Overdue · {task.date}</span><span className="inbox-chip">{task.priority||'Medium'} priority</span><span className="inbox-chip">{task.status||'Not started'}</span></div></div><div className="inbox-actions"><button type="button" onClick={()=>onEdit(task)}>Open</button><button type="button" className="primary" onClick={()=>void onComplete(task)}><Check size={12}/> Done</button></div></article>)}
        {!overdue.length&&<div className="inbox-empty">No overdue tasks in this queue.</div>}
      </div></section>}
      {tab!=='Ideas'&&<section className="inbox-section"><header className="inbox-section-head"><h3>Tasks waiting in Inbox</h3><span>{inbox.length}</span></header><div className="inbox-list">
        {inbox.map(task=><article className="inbox-item" key={task.id}><span className="inbox-item-icon"><Inbox size={16}/></span><div className="inbox-item-main"><b>{task.title}</b>{task.description&&<p>{task.description}</p>}<div className="inbox-item-meta"><span className="inbox-chip">{task.priority||'Medium'} priority</span><span className="inbox-chip">{task.date?'Due · '+task.date:'No due date'}</span><span className="inbox-chip">{task.category||'Uncategorized'}</span></div></div><div className="inbox-actions"><button type="button" onClick={()=>onEdit(task)}>Open</button><button type="button" className="primary" onClick={()=>void onComplete(task)}><Check size={12}/> Done</button></div></article>)}
        {!inbox.length&&<div className="inbox-empty">No tasks waiting in Inbox.</div>}
      </div></section>}
      {tab!=='Tasks'&&<section className="inbox-section"><header className="inbox-section-head"><h3>Ideas to process</h3><span>{ideas.length}</span></header><div className="inbox-list">
        {ideas.map(idea=><article className="inbox-item" key={idea.id}><span className="inbox-item-icon idea"><Lightbulb size={16}/></span><div className="inbox-item-main"><b>{idea.title}</b>{idea.description&&<p>{idea.description}</p>}<div className="inbox-item-meta"><span className="inbox-chip">{idea.status||'Inbox'}</span><span className="inbox-chip">{idea.category||'Uncategorized'}</span></div></div><div className="inbox-actions"><button type="button" onClick={()=>onEdit(idea)}>Open</button><button type="button" className="primary" onClick={()=>void onConvert(idea)}><RefreshCw size={12}/> Task</button></div></article>)}
        {!ideas.length&&<div className="inbox-empty">No unprocessed ideas right now.</div>}
      </div></section>}
      {!totalVisible&&<div className="inbox-empty">Nothing matches this filter. Your queue is clear.</div>}
    </section>
    <p className="muted-note">Queue snapshot for {date}. Completing a task updates the original record; converting an idea links it to a new task and keeps the idea history.</p>
  </div>
}

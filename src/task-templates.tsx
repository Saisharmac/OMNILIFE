import { useMemo, useState, type FormEvent } from 'react'
import { Archive, CalendarDays, Check, Copy, Plus, Rocket } from 'lucide-react'
import type { RecordBase } from './db'

export type TaskTemplateData = {
  name: string
  taskTitle: string
  description: string
  priority: string
  category: string
  estimate: number
  checklist: string[]
}

export function parseTemplateChecklist(text: string): string[] {
  return text.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
}

export function listActiveTaskTemplates(records: RecordBase[]): RecordBase[] {
  return records.filter(record => record.kind === 'setting' && record.title === 'task-template' && record.value?.active !== false)
    .sort((a, b) => String(a.value?.name || '').localeCompare(String(b.value?.name || '')))
}

export function buildTaskFromTemplate(value: unknown, date: string) {
  const data = value && typeof value === 'object' ? value as Partial<TaskTemplateData> : {}
  const checklist = Array.isArray(data.checklist) ? data.checklist.map(item => String(item).trim()).filter(Boolean).map(text => ({ text, done: false })) : []
  return {
    title: String(data.taskTitle || data.name || 'New task').trim(),
    description: String(data.description || ''),
    priority: ['Low', 'Medium', 'High', 'Urgent'].includes(String(data.priority)) ? String(data.priority) : 'Medium',
    category: ['Work', 'Learning', 'Personal', 'Health', 'Finance', 'Other'].includes(String(data.category)) ? String(data.category) : 'Other',
    estimate: Math.max(0, Number(data.estimate) || 0),
    checklist,
    date,
    status: 'Not started',
  }
}

interface Props {
  records: RecordBase[]
  date: string
  onDateChange: (date: string) => void
  onCreate: (value: TaskTemplateData) => Promise<void>
  onUse: (template: RecordBase, date: string) => Promise<void>
  onArchive: (id: string) => Promise<void>
}

export default function TaskTemplates({ records, date, onDateChange, onCreate, onUse, onArchive }: Props) {
  const templates = useMemo(() => listActiveTaskTemplates(records), [records])
  const [name, setName] = useState('')
  const [taskTitle, setTaskTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState('Medium')
  const [category, setCategory] = useState('Work')
  const [estimate, setEstimate] = useState('30')
  const [checklistText, setChecklistText] = useState('')
  const [saving, setSaving] = useState(false)
  const [launching, setLaunching] = useState('')
  const [error, setError] = useState('')

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!name.trim() || !taskTitle.trim() || saving) return
    setSaving(true)
    setError('')
    try {
      await onCreate({
        name: name.trim(),
        taskTitle: taskTitle.trim(),
        description: description.trim(),
        priority,
        category,
        estimate: Math.max(0, Number(estimate) || 0),
        checklist: parseTemplateChecklist(checklistText),
      })
      setName('')
      setTaskTitle('')
      setDescription('')
      setPriority('Medium')
      setCategory('Work')
      setEstimate('30')
      setChecklistText('')
    } catch {
      setError('Could not save the template. Your form entries are still here.')
    } finally {
      setSaving(false)
    }
  }

  async function useTemplate(template: RecordBase) {
    setLaunching(template.id)
    setError('')
    try {
      await onUse(template, date)
    } catch {
      setError('Could not create a task from that template.')
    } finally {
      setLaunching('')
    }
  }

  async function archive(template: RecordBase) {
    const label = String(template.value?.name || 'this template')
    if (!window.confirm('Archive "' + label + '"? Tasks already created from it will remain unchanged.')) return
    await onArchive(template.id)
  }

  return (
    <div className="template-workspace">
      <section className="panel template-heading">
        <div><span className="eyebrow cyan">REPEATABLE WORKFLOWS</span><h2>Build once. Launch whenever needed.</h2><p>Save the structure of work you repeat. Each launch creates a normal task with a fresh unchecked checklist.</p></div>
        <label className="template-date"><CalendarDays size={15}/>Due date<input type="date" value={date} onChange={event => onDateChange(event.target.value)} aria-label="New task due date"/></label>
      </section>
      <section className="panel">
        <div className="section-title-row"><div><h3>Create a task template</h3><p>Keep a reusable brief and checklist.</p></div><Copy size={18}/></div>
        <form onSubmit={create}>
          <div className="template-form-grid">
            <label className="template-field">Template name<input required maxLength={70} value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Weekly status report"/></label>
            <label className="template-field">Task title<input required maxLength={100} value={taskTitle} onChange={event => setTaskTitle(event.target.value)} placeholder="e.g. Prepare weekly status report"/></label>
            <label className="template-field">Priority<select value={priority} onChange={event => setPriority(event.target.value)}>{['Low','Medium','High','Urgent'].map(value => <option key={value}>{value}</option>)}</select></label>
            <label className="template-field">Category<select value={category} onChange={event => setCategory(event.target.value)}>{['Work','Learning','Personal','Health','Finance','Other'].map(value => <option key={value}>{value}</option>)}</select></label>
            <label className="template-field">Estimated minutes<input type="number" min="0" max="100000" value={estimate} onChange={event => setEstimate(event.target.value)}/></label>
            <label className="template-field full">Description<textarea rows={2} value={description} onChange={event => setDescription(event.target.value)} placeholder="Context or completion criteria"/></label>
            <label className="template-field full">Checklist, one step per line<textarea rows={4} value={checklistText} onChange={event => setChecklistText(event.target.value)} placeholder={'Gather inputs\nDraft the work\nReview and finalize'}/></label>
          </div>
          <div className="template-form-actions"><button type="submit" className="primary-btn" disabled={saving || !name.trim() || !taskTitle.trim()}><Plus size={15}/>{saving ? 'Saving…' : 'Save template'}</button></div>
        </form>
        {error && <p className="muted-note" role="alert">{error}</p>}
      </section>
      <section className="template-list" aria-label="Saved task templates">
        {templates.map(template => {
          const value = template.value || {}
          const checklist = Array.isArray(value.checklist) ? value.checklist : []
          return <article className="template-card" key={template.id}>
            <div className="habit-card-head"><h3>{String(value.name || 'Untitled template')}</h3><Copy size={16}/></div>
            <p className="template-card-title">{String(value.taskTitle || '')}</p>
            {value.description && <p className="template-card-title">{String(value.description)}</p>}
            <div className="template-meta"><span className="template-chip">{String(value.priority || 'Medium')}</span><span className="template-chip">{String(value.category || 'Other')}</span><span className="template-chip">{Number(value.estimate) || 0} min</span><span className="template-chip">{checklist.length} checklist steps</span></div>
            {checklist.length > 0 && <div className="template-checklist">{checklist.slice(0, 4).map((item: string, index: number) => <span key={index}><Check size={11}/>{item}</span>)}{checklist.length > 4 && <small>+{checklist.length - 4} more steps</small>}</div>}
            <div className="template-card-actions"><button type="button" className="template-launch" disabled={launching===template.id} onClick={() => void useTemplate(template)}><Rocket size={14}/>{launching===template.id ? 'Launching…' : 'Create task'}</button><button type="button" className="template-archive" title="Archive template" aria-label={'Archive ' + String(value.name || 'template')} onClick={() => void archive(template)}><Archive size={14}/></button></div>
          </article>
        })}
        {!templates.length && <div className="template-empty">No task templates saved yet. Create one above to capture a workflow you repeat.</div>}
      </section>
    </div>
  )
}

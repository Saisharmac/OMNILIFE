import { useEffect, useState } from 'react'
import { CalendarDays, Check, Clock3, Moon, Save, Sun, Target } from 'lucide-react'
import type { RecordBase } from './db'
import { eventOccursOnDate, taskOccursOnDate } from './domain-calendar'

export const REVIEW_FIELDS = [
  { key: 'topOne', label: 'Most important outcome', section: 'morning', hint: 'What would make today feel meaningful?' },
  { key: 'topTwo', label: 'Second priority', section: 'morning', hint: 'The next most valuable task' },
  { key: 'topThree', label: 'Third priority', section: 'morning', hint: 'A useful stretch goal' },
  { key: 'focus', label: 'Protected focus block', section: 'morning', hint: 'When will you do uninterrupted work?' },
  { key: 'avoid', label: 'One thing to avoid', section: 'morning', hint: 'A distraction or low-value habit to limit' },
  { key: 'wins', label: 'What went well?', section: 'evening', hint: 'Record concrete wins, even small ones' },
  { key: 'lesson', label: 'What did you learn?', section: 'evening', hint: 'A lesson, insight or useful feedback' },
  { key: 'tomorrow', label: 'Tomorrow’s first move', section: 'evening', hint: 'Make the next start obvious' },
] as const

export type DailyReviewData = {
  topOne: string
  topTwo: string
  topThree: string
  focus: string
  avoid: string
  wins: string
  lesson: string
  tomorrow: string
}

export function emptyDailyReview(): DailyReviewData {
  return { topOne: '', topTwo: '', topThree: '', focus: '', avoid: '', wins: '', lesson: '', tomorrow: '' }
}

export function normalizeDailyReview(value: unknown): DailyReviewData {
  const source = value && typeof value === 'object' ? value as Partial<DailyReviewData> : {}
  return {
    topOne: String(source.topOne ?? ''),
    topTwo: String(source.topTwo ?? ''),
    topThree: String(source.topThree ?? ''),
    focus: String(source.focus ?? ''),
    avoid: String(source.avoid ?? ''),
    wins: String(source.wins ?? ''),
    lesson: String(source.lesson ?? ''),
    tomorrow: String(source.tomorrow ?? ''),
  }
}

export function dailyReviewProgress(value: Partial<DailyReviewData>): number {
  const complete = REVIEW_FIELDS.filter(field => String(value[field.key] ?? '').trim().length > 0).length
  return Math.round(complete / REVIEW_FIELDS.length * 100)
}

interface Props {
  date: string
  onDateChange: (date: string) => void
  tasks: RecordBase[]
  events: RecordBase[]
  value?: unknown
  onSave: (date: string, value: DailyReviewData) => Promise<void>
  onAddTask: () => void
  onOpenPlan: () => void
}

export default function DailyReviewPanel({ date, onDateChange, tasks, events, value, onSave, onAddTask, onOpenPlan }: Props) {
  const [draft, setDraft] = useState<DailyReviewData>(() => normalizeDailyReview(value))
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setDraft(normalizeDailyReview(value))
    setSaved(false)
    setError('')
  }, [date, value])

  const allocationRows = tasks.filter(task => (task.planAllocation === true || task.allocationType === 'daily') && task.archived !== true && String(task.allocationDate || task.start || task.date || '').slice(0, 10) === date)
  const allocatedMasterIds = new Set(allocationRows.map(task => String(task.planGroupId || task.masterTaskId || '')).filter(Boolean))
  const dayTasks = tasks.filter(task => {
    if (task.archived === true) return false
    if (task.planAllocation === true || task.allocationType === 'daily') return String(task.allocationDate || task.start || task.date || '').slice(0, 10) === date
    if (allocatedMasterIds.has(task.id)) return false
    return taskOccursOnDate(task, date)
  })
  const completedTasks = dayTasks.filter(task => task.status === 'Completed').length
  const dayEvents = events.filter(event => eventOccursOnDate(event, date))
  const progress = dailyReviewProgress(draft)

  const change = (key: keyof DailyReviewData, text: string) => {
    setDraft(current => ({ ...current, [key]: text }))
    setSaved(false)
    setError('')
  }

  async function save() {
    setSaving(true)
    setError('')
    try {
      await onSave(date, draft)
      setSaved(true)
    } catch {
      setError('Could not save the review. Your current draft is still on this screen.')
    } finally {
      setSaving(false)
    }
  }

  const morning = REVIEW_FIELDS.filter(field => field.section === 'morning')
  const evening = REVIEW_FIELDS.filter(field => field.section === 'evening')

  return (
    <div className="daily-review">
      <section className="panel review-hero">
        <div className="review-hero-copy">
          <span className="eyebrow cyan">DAILY OPERATING RITUAL</span>
          <h2>Make the day deliberate.</h2>
          <p>Set a small number of meaningful priorities, then close the loop with a short reflection. Everything saves on this device.</p>
        </div>
        <label className="review-date"><CalendarDays size={16}/><span>Review date</span><input type="date" value={date} onChange={event => onDateChange(event.target.value)} aria-label="Review date"/></label>
        <div className="review-progress">
          <div><b>{progress}% complete</b><span>{REVIEW_FIELDS.filter(field => draft[field.key].trim()).length} of {REVIEW_FIELDS.length} prompts filled</span></div>
          <div className="progress"><span style={{ width: progress + '%' }}/></div>
        </div>
      </section>
      <div className="review-stats">
        <div className="review-stat"><Target size={17}/><div><b>{dayTasks.length}</b><small>Tasks dated</small></div></div>
        <div className="review-stat"><Check size={17}/><div><b>{completedTasks}</b><small>Tasks completed</small></div></div>
        <div className="review-stat"><Clock3 size={17}/><div><b>{dayEvents.length}</b><small>Calendar events</small></div></div>
      </div>
      <section className="panel review-section">
        <header><span className="review-section-icon morning"><Sun size={18}/></span><div><h3>Start the day</h3><p>Choose direction before the noise starts.</p></div></header>
        <div className="review-fields">
          {morning.map(field => <label className="review-field" key={field.key}><span>{field.label}</span><textarea rows={2} value={draft[field.key]} onChange={event => change(field.key, event.target.value)} placeholder={field.hint}/></label>)}
        </div>
        <div className="review-quick-actions"><button type="button" className="secondary-btn" onClick={onAddTask}><Check size={15}/> Add a task</button><button type="button" className="secondary-btn" onClick={onOpenPlan}><CalendarDays size={15}/> Review schedule</button></div>
      </section>
      <section className="panel review-section">
        <header><span className="review-section-icon evening"><Moon size={18}/></span><div><h3>Close the day</h3><p>Capture what happened and make tomorrow easier.</p></div></header>
        <div className="review-fields evening-fields">
          {evening.map(field => <label className="review-field" key={field.key}><span>{field.label}</span><textarea rows={3} value={draft[field.key]} onChange={event => change(field.key, event.target.value)} placeholder={field.hint}/></label>)}
        </div>
      </section>
      <div className="review-save-row"><p>{error || (saved ? 'Saved locally for ' + date : 'Your draft stays on this screen until you save it.')}</p><button type="button" className="primary-btn" disabled={saving} onClick={save}><Save size={16}/>{saving ? 'Saving…' : 'Save daily review'}</button></div>
    </div>
  )
}

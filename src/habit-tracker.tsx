import { useMemo, useState, type FormEvent } from 'react'
import { Archive, Check, Flame, Plus, Repeat, Target } from 'lucide-react'
import type { RecordBase } from './db'

export function localDayKey(date: Date): string {
  return String(date.getFullYear()).padStart(4, '0') + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0')
}

export function habitLogTitle(habitId: string, date: string): string {
  return 'habit-log-' + habitId + '-' + date
}

export function listActiveHabits(records: RecordBase[]): RecordBase[] {
  return records.filter(record => record.kind === 'setting' && record.title === 'habit-definition' && record.value?.active !== false)
    .sort((a, b) => String(a.value?.name || '').localeCompare(String(b.value?.name || '')))
}

export function isHabitComplete(records: RecordBase[], habitId: string, date: string): boolean {
  const log = records.find(record => record.kind === 'setting' && record.title === habitLogTitle(habitId, date))
  return log?.value?.completed === true
}

export function habitWindow(endDate: string, startDate: string, days = 7): string[] {
  const end = new Date(endDate + 'T12:00:00')
  if (!Number.isFinite(end.getTime())) return []
  const window: string[] = []
  for (let offset = days - 1; offset >= 0; offset--) {
    const day = new Date(end)
    day.setDate(day.getDate() - offset)
    const key = localDayKey(day)
    if (key >= startDate) window.push(key)
  }
  return window
}

export function habitStreak(records: RecordBase[], habitId: string, endDate: string, startDate: string): number {
  const cursor = new Date(endDate + 'T12:00:00')
  if (!Number.isFinite(cursor.getTime())) return 0
  let streak = 0
  while (localDayKey(cursor) >= startDate && streak < 3650) {
    if (!isHabitComplete(records, habitId, localDayKey(cursor))) break
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export function habitConsistency(records: RecordBase[], habitId: string, endDate: string, startDate: string, days = 7): number {
  const window = habitWindow(endDate, startDate, days)
  if (!window.length) return 0
  return Math.round(window.filter(date => isHabitComplete(records, habitId, date)).length / window.length * 100)
}

interface Props {
  records: RecordBase[]
  selectedDate: string
  onDateChange: (date: string) => void
  onCreate: (name: string) => Promise<void>
  onToggle: (habitId: string, date: string, completed: boolean) => Promise<void>
  onArchive: (habitId: string) => Promise<void>
}

export default function HabitTracker({ records, selectedDate, onDateChange, onCreate, onToggle, onArchive }: Props) {
  const habits = useMemo(() => listActiveHabits(records), [records])
  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const completed = habits.filter(habit => isHabitComplete(records, habit.id, selectedDate)).length
  const bestStreak = habits.reduce((best, habit) => {
    const start = String(habit.value?.createdOn || habit.date || selectedDate)
    return Math.max(best, habitStreak(records, habit.id, selectedDate, start))
  }, 0)

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const clean = name.trim()
    if (!clean || creating) return
    setCreating(true)
    setError('')
    try {
      await onCreate(clean)
      setName('')
    } catch {
      setError('Could not save this habit. Your text is still available above.')
    } finally {
      setCreating(false)
    }
  }

  async function archive(habit: RecordBase) {
    const label = String(habit.value?.name || 'this habit')
    if (!window.confirm('Archive "' + label + '"? Its past check-ins will be kept.')) return
    await onArchive(habit.id)
  }

  return (
    <div className="habit-workspace">
      <section className="panel habit-intro">
        <div><span className="eyebrow cyan">CONSISTENCY ENGINE</span><h2>Small actions. Compounded results.</h2><p>Track the routines you want to repeat. Check-ins and streaks are calculated from this device’s saved history.</p></div>
        <label className="habit-date"><Target size={15}/>Date<input type="date" value={selectedDate} onChange={event => onDateChange(event.target.value)} aria-label="Habit check-in date"/></label>
      </section>
      <div className="habit-summary">
        <div className="habit-summary-card"><Repeat size={18}/><div><b>{habits.length}</b><small>Active habits</small></div></div>
        <div className="habit-summary-card"><Check size={18}/><div><b>{completed}/{habits.length}</b><small>Completed on selected day</small></div></div>
        <div className="habit-summary-card"><Flame size={18}/><div><b>{bestStreak} days</b><small>Best current streak</small></div></div>
      </div>
      <section className="panel">
        <form className="habit-add" onSubmit={create}>
          <input value={name} onChange={event => setName(event.target.value)} placeholder="Add a habit (e.g. Read 20 minutes)" maxLength={70} aria-label="New habit name"/>
          <button className="primary-btn" type="submit" disabled={creating || !name.trim()}><Plus size={16}/>{creating ? 'Adding…' : 'Add habit'}</button>
        </form>
        {error && <p role="alert" className="muted-note">{error}</p>}
      </section>
      <section className="habit-list" aria-label="Active habits">
        {habits.map(habit => {
          const startDate = String(habit.value?.createdOn || habit.date || selectedDate)
          const done = isHabitComplete(records, habit.id, selectedDate)
          const streak = habitStreak(records, habit.id, selectedDate, startDate)
          const window = habitWindow(selectedDate, startDate, 7)
          const consistency = habitConsistency(records, habit.id, selectedDate, startDate)
          return (
            <article className="habit-card" key={habit.id}>
              <div className="habit-card-head"><h3>{String(habit.value?.name || 'Untitled habit')}</h3><span className="habit-streak"><Flame size={14}/>{streak} day streak</span></div>
              <div className="habit-history" aria-label="Recent seven-day check-ins">
                {window.map(date => {
                  const isDone = isHabitComplete(records, habit.id, date)
                  return <span className={'habit-day ' + (isDone ? 'done ' : '') + (date === selectedDate ? 'today' : '')} key={date} aria-label={date + (isDone ? ' complete' : ' incomplete')}><span className="habit-day-dot">{isDone && <Check size={11}/>}</span><small>{date.slice(8)}</small></span>
                })}
              </div>
              <div className="progress"><span style={{ width: consistency + '%' }}/></div>
              <div className="habit-card-foot"><small>{consistency}% consistency · last {window.length} days</small><div className="habit-card-actions"><button type="button" className={'habit-mark ' + (done ? 'completed' : '')} onClick={() => void onToggle(habit.id, selectedDate, !done)}>{done ? <><Check size={13}/> Done</> : <><Plus size={13}/> Mark done</>}</button><button type="button" className="habit-archive" title="Archive habit" aria-label={'Archive ' + String(habit.value?.name || 'habit')} onClick={() => void archive(habit)}><Archive size={14}/></button></div></div>
            </article>
          )
        })}
        {!habits.length && <div className="habit-empty">No active habits yet. Add one above to begin building your routine.</div>}
      </section>
    </div>
  )
}

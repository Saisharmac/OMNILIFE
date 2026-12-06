import { useEffect, useMemo, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { ArrowRight, Command, CornerDownLeft, Plus, Search, X } from 'lucide-react'
import type { AppPage } from './app-navigation'
import type { Kind, RecordBase } from './db'

type PaletteCommand =
  | { id: string; title: string; description: string; terms: string; group: 'Navigate'; action: 'navigate'; page: AppPage }
  | { id: string; title: string; description: string; terms: string; group: 'Create'; action: 'create'; kind: Kind }
  | { id: string; title: string; description: string; terms: string; group: 'Tools'; action: 'focus' | 'quick' | 'backup' }

const COMMANDS: PaletteCommand[] = [
  { id: 'home', title: 'Open Home', description: 'Return to your command center', terms: 'dashboard today overview', group: 'Navigate', action: 'navigate', page: 'home' },
  { id: 'finance', title: 'Open Finance', description: 'Accounts, transactions and budgets', terms: 'money expenses income accounts', group: 'Navigate', action: 'navigate', page: 'finance' },
  { id: 'plan', title: 'Open Plan', description: 'Calendar and scheduled work', terms: 'calendar events schedule', group: 'Navigate', action: 'navigate', page: 'calendar' },
  { id: 'tasks', title: 'Open Tasks', description: 'Priorities, due dates and progress', terms: 'todo checklist work', group: 'Navigate', action: 'navigate', page: 'tasks' },
  { id: 'notes', title: 'Open Notes', description: 'Save and search standalone notes', terms: 'notes memo jot writing reference', group: 'Navigate', action: 'navigate', page: 'notes' },
  { id: 'ideas', title: 'Open Idea Vault', description: 'Capture and develop ideas', terms: 'brainstorm notes concepts', group: 'Navigate', action: 'navigate', page: 'ideas' },
  { id: 'nutrition', title: 'Open Nutrition', description: 'Meals, macros and water log', terms: 'food calories protein hydration', group: 'Navigate', action: 'navigate', page: 'nutrition' },
  { id: 'journal', title: 'Open Hourly Journal', description: 'Planned versus actual time', terms: 'time log journal activity', group: 'Navigate', action: 'navigate', page: 'journal' },
  { id: 'insights', title: 'Open Insights', description: 'Review trends from local records', terms: 'analytics charts reports', group: 'Navigate', action: 'navigate', page: 'insights' },
  { id: 'settings', title: 'Open Settings', description: 'Preferences, privacy and backups', terms: 'configuration backup preferences', group: 'Navigate', action: 'navigate', page: 'settings' },
  { id: 'more', title: 'Open More', description: 'Additional workspace tools', terms: 'workspace modules', group: 'Navigate', action: 'navigate', page: 'more' },
  { id: 'review', title: 'Open Daily Review', description: 'Plan the day and reflect on progress', terms: 'morning planning evening shutdown reflection ritual', group: 'Navigate', action: 'navigate', page: 'review' },
  { id: 'habits', title: 'Open Habit Tracker', description: 'Check in on daily habits and streaks', terms: 'routine consistency discipline daily check in', group: 'Navigate', action: 'navigate', page: 'habits' },
  { id: 'templates', title: 'Open Task Templates', description: 'Create or launch repeatable task checklists', terms: 'template workflow recurring checklist reusable task', group: 'Navigate', action: 'navigate', page: 'templates' },
  { id: 'inbox', title: 'Open Smart Inbox', description: 'Triage inbox tasks, overdue work and ideas', terms: 'triage due overdue unscheduled ideas queue', group: 'Navigate', action: 'navigate', page: 'inbox' },
  { id: 'weekly', title: 'Open Weekly Review', description: 'Review weekly execution and set next-week focus', terms: 'weekly planning reflection summary review trends', group: 'Navigate', action: 'navigate', page: 'weekly' },
  { id: 'new-task', title: 'Create task', description: 'Add a task to your local task list', terms: 'new add todo reminder action item', group: 'Create', action: 'create', kind: 'task' },
  { id: 'new-expense', title: 'Log expense', description: 'Record an expense (₹)', terms: 'spend payment bill transaction money', group: 'Create', action: 'create', kind: 'transaction' },
  { id: 'new-event', title: 'Add event', description: 'Schedule an event in Plan', terms: 'appointment meeting calendar', group: 'Create', action: 'create', kind: 'event' },
  { id: 'new-note', title: 'Save a note', description: 'Write a standalone note on this device', terms: 'new note memo write capture thought', group: 'Create', action: 'create', kind: 'note' },
  { id: 'new-idea', title: 'Capture idea', description: 'Save a thought in Idea Vault', terms: 'note brainstorm concept', group: 'Create', action: 'create', kind: 'idea' },
  { id: 'new-food', title: 'Log meal or water', description: 'Add a nutrition diary entry', terms: 'food meal drink hydration', group: 'Create', action: 'create', kind: 'foodEntry' },
  { id: 'new-journal', title: 'Add journal entry', description: 'Record what you worked on', terms: 'time tracking activity actual work', group: 'Create', action: 'create', kind: 'journal' },
  { id: 'focus', title: 'Start or stop focus session', description: 'Track a focused-work interval locally', terms: 'pomodoro deep work timer start pause', group: 'Tools', action: 'focus' },
  { id: 'quick-capture', title: 'Open Quick Capture', description: 'Show the fast-add menu', terms: 'plus quick add capture', group: 'Tools', action: 'quick' },
  { id: 'backup-now', title: 'Create backup now', description: 'Save a local snapshot and export JSON', terms: 'backup export data safety download', group: 'Tools', action: 'backup' },
]

export function searchPaletteCommands(query: string): PaletteCommand[] {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return COMMANDS
  return COMMANDS.filter(command =>
    (command.title + ' ' + command.description + ' ' + command.terms).toLowerCase().includes(normalized)
  )
}

export function searchPaletteRecords(records: RecordBase[], query: string): RecordBase[] {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return []
  return records.filter(record =>
    [record.title, record.notes, record.description, record.content, record.tags, record.category, record.date, record.status]
      .some(value => String(value ?? '').toLowerCase().includes(normalized))
  ).slice(0, 12)
}

export function recordPageForKind(kind: Kind): AppPage {
  if (['account', 'transaction', 'investment', 'loan', 'goal', 'budget'].includes(kind)) return 'finance'
  if (kind === 'event') return 'calendar'
  if (kind === 'task') return 'tasks'
  if (kind === 'idea') return 'ideas'
  if (kind === 'food' || kind === 'foodEntry') return 'nutrition'
  if (kind === 'journal') return 'journal'
  if (kind === 'note') return 'notes'
  return 'settings'
}

interface Props {
  open: boolean
  records: RecordBase[]
  focusRunning: boolean
  onClose: () => void
  onNavigate: (page: AppPage) => void
  onCreate: (kind: Kind) => void
  onFocusToggle: () => void
  onQuickCapture: () => void
  onBackup: () => void
}

type PaletteEntry = { type: 'command'; command: PaletteCommand } | { type: 'record'; record: RecordBase }

export default function CommandPalette({
  open, records, focusRunning, onClose, onNavigate, onCreate, onFocusToggle, onQuickCapture, onBackup,
}: Props) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const actions = useMemo(() => searchPaletteCommands(query), [query])
  const recordResults = useMemo(() => searchPaletteRecords(records, query), [records, query])
  const entries: PaletteEntry[] = useMemo(() => [
    ...actions.map(command => ({ type: 'command' as const, command })),
    ...recordResults.map(record => ({ type: 'record' as const, record })),
  ], [actions, recordResults])

  useEffect(() => {
    if (open) {
      setQuery('')
      setActiveIndex(0)
    }
  }, [open])
  useEffect(() => setActiveIndex(0), [query])

  if (!open) return null

  function runCommand(command: PaletteCommand) {
    onClose()
    if (command.action === 'navigate') onNavigate(command.page)
    else if (command.action === 'create') onCreate(command.kind)
    else if (command.action === 'focus') onFocusToggle()
    else if (command.action === 'quick') onQuickCapture()
    else onBackup()
  }

  function runEntry(entry?: PaletteEntry) {
    if (!entry) return
    if (entry.type === 'command') runCommand(entry.command)
    else {
      onClose()
      onNavigate(recordPageForKind(entry.record.kind))
    }
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' && entries.length) {
      event.preventDefault()
      setActiveIndex(current => (current + 1) % entries.length)
    } else if (event.key === 'ArrowUp' && entries.length) {
      event.preventDefault()
      setActiveIndex(current => (current - 1 + entries.length) % entries.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      runEntry(entries[activeIndex])
    }
  }

  const groupedCommands = ['Navigate', 'Create', 'Tools'] as const
  return (
    <div className="command-backdrop" onClick={onClose}>
      <section className="command-palette" role="dialog" aria-modal="true" aria-labelledby="omnilife-command-title" onClick={event => event.stopPropagation()}>
        <header className="command-header">
          <div className="command-brand"><span className="command-mark"><Command size={15}/></span><div><b id="omnilife-command-title">COMMAND CENTER</b><small>Search screens, actions and your local records</small></div></div>
          <button type="button" className="icon-btn command-close" onClick={onClose} aria-label="Close command palette"><X size={17}/></button>
        </header>
        <div className="command-input-wrap">
          <Search size={18}/>
          <input autoFocus value={query} onChange={event => setQuery(event.target.value)} onKeyDown={handleKeyDown} placeholder="Try “new task”, “expense” or a record name..." aria-label="Search commands and records" aria-controls="omnilife-command-results" aria-activedescendant={entries[activeIndex] ? 'omnilife-command-option-' + activeIndex : undefined}/>
          <kbd>ESC</kbd>
        </div>
        <div className="command-results" id="omnilife-command-results" role="listbox" aria-label="Command results">
          {groupedCommands.map(group => {
            const groupCommands = actions.filter(command => command.group === group)
            if (!groupCommands.length) return null
            return <div className="command-group" key={group}>
              <div className="command-group-title">{group}</div>
              {groupCommands.map(command => {
                const index = entries.findIndex(entry => entry.type === 'command' && entry.command.id === command.id)
                const active = activeIndex === index
                return <button type="button" role="option" id={'omnilife-command-option-' + index} aria-selected={active} className={'command-option ' + (active ? 'active' : '')} key={command.id} onMouseEnter={() => setActiveIndex(index)} onClick={() => runCommand(command)}>
                  <span className="command-option-icon">{group === 'Navigate' ? <ArrowRight size={15}/> : group === 'Create' ? <Plus size={15}/> : <Command size={15}/>}</span>
                  <span className="command-option-copy"><b>{command.id === 'focus' ? (focusRunning ? 'Stop focus session' : 'Start focus session') : command.title}</b><small>{command.description}</small></span>
                  <span className="command-option-enter"><CornerDownLeft size={13}/></span>
                </button>
              })}
            </div>
          })}
          {recordResults.length > 0 && <div className="command-group">
            <div className="command-group-title">Local records</div>
            {recordResults.map((record, offset) => {
              const index = actions.length + offset
              const active = activeIndex === index
              return <button type="button" role="option" id={'omnilife-command-option-' + index} aria-selected={active} className={'command-option ' + (active ? 'active' : '')} key={record.id} onMouseEnter={() => setActiveIndex(index)} onClick={() => runEntry(entries[index])}>
                <span className="command-option-icon record"><Search size={14}/></span>
                <span className="command-option-copy"><b>{record.title}</b><small>{record.kind} · {record.date || record.status || 'Saved on this device'}</small></span>
                <span className="command-option-enter"><CornerDownLeft size={13}/></span>
              </button>
            })}
          </div>}
          {actions.length === 0 && recordResults.length === 0 && <p className="command-empty">No commands or local records match that search.</p>}
        </div>
        <footer className="command-footer"><span><kbd>↑</kbd><kbd>↓</kbd> Navigate</span><span><kbd>↵</kbd> Run command</span><span><kbd>Esc</kbd> Close</span></footer>
      </section>
    </div>
  )
}

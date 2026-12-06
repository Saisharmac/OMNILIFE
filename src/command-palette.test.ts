import { describe, expect, it } from 'vitest'
import type { RecordBase } from './db'
import { recordPageForKind, searchPaletteCommands, searchPaletteRecords } from './command-palette'

const record = (kind: RecordBase['kind'], title: string): RecordBase => ({
  id: kind + '-1', kind, title, date: '2026-12-06',
  createdAt: '2026-12-06T00:00:00.000Z', updatedAt: '2026-12-06T00:00:00.000Z',
})

describe('OMNILIFE command center', () => {
  it('shows commands when no query is entered', () => {
    const commands = searchPaletteCommands('')
    expect(commands.length).toBeGreaterThan(10)
    expect(commands.some(command => command.id === 'new-task')).toBe(true)
    expect(commands.some(command => command.id === 'new-note')).toBe(true)
    expect(commands.some(command => command.id === 'notes')).toBe(true)
    expect(commands.some(command => command.id === 'backup-now')).toBe(true)
  })
  it('matches commands by action intent and synonyms', () => {
    expect(searchPaletteCommands('todo').map(command => command.id)).toContain('new-task')
    expect(searchPaletteCommands('pomodoro').map(command => command.id)).toContain('focus')
    expect(searchPaletteCommands('money').map(command => command.id)).toContain('finance')
    expect(searchPaletteCommands('memo').map(command => command.id)).toContain('new-note')
  })
  it('searches local record metadata without modifying storage', () => {
    const rows = [record('task', 'Prepare monthly review'), record('idea', 'Garden automation'), record('loan', 'Vehicle loan'), { ...record('note', 'Sunday block'), content: 'Planning every Sunday at 11 AM' }]
    expect(searchPaletteRecords(rows, 'monthly')[0]?.title).toBe('Prepare monthly review')
    expect(searchPaletteRecords(rows, '11 AM')[0]?.title).toBe('Sunday block')
    expect(searchPaletteRecords(rows, 'missing')).toEqual([])
    expect(searchPaletteRecords(rows, '')).toEqual([])
  })
  it('routes record types to the owning workspace', () => {
    expect(recordPageForKind('transaction')).toBe('finance')
    expect(recordPageForKind('event')).toBe('calendar')
    expect(recordPageForKind('task')).toBe('tasks')
    expect(recordPageForKind('idea')).toBe('ideas')
    expect(recordPageForKind('foodEntry')).toBe('nutrition')
    expect(recordPageForKind('journal')).toBe('journal')
    expect(recordPageForKind('note')).toBe('notes')
    expect(recordPageForKind('setting')).toBe('settings')
  })
})

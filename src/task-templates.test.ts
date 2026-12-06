import { describe, expect, it } from 'vitest'
import type { RecordBase } from './db'
import { buildTaskFromTemplate, listActiveTaskTemplates, parseTemplateChecklist } from './task-templates'

const row = (id: string, active: boolean, name: string): RecordBase => ({
  id, kind: 'setting', title: 'task-template', value: { active, name },
  createdAt: '2026-12-06T00:00:00.000Z', updatedAt: '2026-12-06T00:00:00.000Z',
})

describe('task templates', () => {
  it('parses checklist lines and ignores empty rows', () => {
    expect(parseTemplateChecklist(' Gather input \n\n Draft \n Review  ')).toEqual(['Gather input', 'Draft', 'Review'])
  })
  it('lists active template records and excludes archived items', () => {
    expect(listActiveTaskTemplates([row('a', true, 'Report'), row('b', false, 'Old')]).map(item => item.value.name)).toEqual(['Report'])
  })
  it('creates a fresh ordinary task with an unchecked checklist', () => {
    const task = buildTaskFromTemplate({
      name: 'Report workflow', taskTitle: 'Prepare weekly report', description: 'Summarize progress',
      priority: 'High', category: 'Work', estimate: 45, checklist: ['Gather input', 'Review'],
    }, '2026-12-07')
    expect(task).toMatchObject({ title: 'Prepare weekly report', date: '2026-12-07', status: 'Not started', priority: 'High', estimate: 45 })
    expect(task.checklist).toEqual([{ text: 'Gather input', done: false }, { text: 'Review', done: false }])
  })
  it('uses safe defaults for partial template values', () => {
    expect(buildTaskFromTemplate({}, '2026-12-06')).toMatchObject({ title: 'New task', priority: 'Medium', category: 'Other', status: 'Not started', checklist: [] })
  })
})

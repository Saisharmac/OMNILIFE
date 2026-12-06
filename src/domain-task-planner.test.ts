import { describe, expect, it } from 'vitest'
import { reconcileDailyPlan, inclusivePlanDates } from './domain-task-planner'
import type { RecordBase } from './db'

const master = (fields: Record<string, unknown> = {}) => ({
  id: 'master-1', kind: 'task', title: 'Study economics', createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z', planStartDate: '2026-12-07', planEndDate: '2026-12-09',
  dailyMinutes: 90, planStartTime: '08:00', ...fields,
}) as RecordBase

describe('multi-day task planning', () => {
  it('creates one inclusive daily allocation per date with independent time blocks', () => {
    const result = reconcileDailyPlan(master(), [], () => 'new-id', '2026-12-06T00:00:00.000Z')
    expect(result.activeCount).toBe(3)
    expect(result.createdCount).toBe(3)
    expect(result.upserts.map(row => row.allocationDate)).toEqual(['2026-12-07', '2026-12-08', '2026-12-09'])
    expect(result.upserts[0]).toMatchObject({ planAllocation: true, planGroupId: 'master-1', estimate: 90, start: '2026-12-07T08:00', end: '2026-12-07T09:30' })
  })

  it('preserves daily status and actual minutes when a plan is edited', () => {
    const existing = [{ id: 'day-1', kind: 'task', title: 'Old', createdAt: 'old', updatedAt: 'old', planGroupId: 'master-1', planAllocation: true, allocationDate: '2026-12-07', status: 'Completed', actual: 105 }] as RecordBase[]
    const result = reconcileDailyPlan(master({ planEndDate: '2026-12-10' }), existing, () => 'new-id', '2026-12-06T00:00:00.000Z')
    expect(result.upserts.find(row => row.id === 'day-1')).toMatchObject({ status: 'Completed', actual: 105, archived: false, allocationDate: '2026-12-07' })
    expect(result.createdCount).toBe(3)
  })

  it('archives removed dates without deleting or losing progress', () => {
    const existing = [{ id: 'day-1', kind: 'task', title: 'Old', createdAt: 'old', updatedAt: 'old', planGroupId: 'master-1', planAllocation: true, allocationDate: '2026-12-09', status: 'Completed', actual: 80 }] as RecordBase[]
    const result = reconcileDailyPlan(master({ planEndDate: '2026-12-08' }), existing, () => 'new-id', '2026-12-06T00:00:00.000Z')
    expect(result.archivedIds).toEqual(['day-1'])
    expect(result.upserts.find(row => row.id === 'day-1')).toMatchObject({ archived: true, status: 'Completed', actual: 80 })
  })

  it('reactivates a previously archived date without resetting progress', () => {
    const existing = [{ id: 'day-1', kind: 'task', title: 'Old', createdAt: 'old', updatedAt: 'old', planGroupId: 'master-1', planAllocation: true, allocationDate: '2026-12-07', archived: true, status: 'In progress', actual: 25 }] as RecordBase[]
    const result = reconcileDailyPlan(master(), existing, () => 'new-id', '2026-12-06T00:00:00.000Z')
    expect(result.upserts[0]).toMatchObject({ id: 'day-1', archived: false, status: 'In progress', actual: 25 })
    expect(result.createdCount).toBe(2)
  })

  it('rejects reversed, impossible and overly long ranges and invalid daily effort', () => {
    expect(() => inclusivePlanDates('2026-12-09', '2026-12-07')).toThrow()
    expect(() => inclusivePlanDates('2026-02-30', '2026-03-01')).toThrow()
    expect(() => inclusivePlanDates('2026-01-01', '2027-01-02')).toThrow(/366/)
    expect(() => reconcileDailyPlan(master({ dailyMinutes: 0 }), [], () => 'id')).toThrow(/Daily minutes/)
  })

  it('archives duplicate active allocations for the same date while preserving the canonical row', () => {
    const existing = [
      { id: 'day-1', kind: 'task', title: 'First', createdAt: 'old', updatedAt: 'old', planGroupId: 'master-1', planAllocation: true, allocationDate: '2026-12-07', status: 'Completed', actual: 60 },
      { id: 'day-duplicate', kind: 'task', title: 'Duplicate', createdAt: 'old', updatedAt: 'old', planGroupId: 'master-1', planAllocation: true, allocationDate: '2026-12-07', status: 'In progress', actual: 20 },
    ] as RecordBase[]
    const result = reconcileDailyPlan(master(), existing, () => 'new-id', '2026-12-06T00:00:00.000Z')
    expect(result.archivedIds).toEqual(['day-duplicate'])
    expect(result.upserts.find(row => row.id === 'day-1')).toMatchObject({ status: 'Completed', actual: 60, archived: false })
    expect(result.upserts.find(row => row.id === 'day-duplicate')).toMatchObject({ status: 'In progress', actual: 20, archived: true })
  })

  it('archives allocations when a plan range is intentionally cleared', () => {
    const existing = [{ id: 'day-1', kind: 'task', title: 'Old', createdAt: 'old', updatedAt: 'old', planGroupId: 'master-1', planAllocation: true, allocationDate: '2026-12-07' }] as RecordBase[]
    const result = reconcileDailyPlan(master({ planStartDate: '', planEndDate: '' }), existing, () => 'new-id')
    expect(result.archivedIds).toEqual(['day-1'])
    expect(result.activeCount).toBe(0)
  })
})

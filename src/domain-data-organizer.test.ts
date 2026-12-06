import { describe, expect, it } from 'vitest'
import type { RecordBase } from './db'
import { analyzeRecords, buildRepairProposal, applyRepairProposals } from './domain-data-organizer'

const record = (id: string, kind: string, title: string, extra: Record<string, unknown> = {}): RecordBase =>
  ({ id, kind: kind as any, title, createdAt: '2024-01-01T10:00:00.000Z', updatedAt: '2024-01-01T10:00:00.000Z', ...extra } as RecordBase)

describe('legacy data organizer', () => {
  it('normalizes legacy task fields without inventing a deadline', () => {
    const task = record('t1', 'task', '  Read   economics  ', {
      status: 'legacy-status', scheduledStart: '2026-12-08T08:00', scheduledEnd: '2026-12-08T09:00',
    })
    const proposal = buildRepairProposal(task, [task])
    expect(proposal?.patch).toMatchObject({
      title: 'Read economics', status: 'Not started',
      start: '2026-12-08T08:00', end: '2026-12-08T09:00',
    })
    expect(proposal?.patch).not.toHaveProperty('date')
  })

  it('preserves legacy completion meaning across case and wording variants', () => {
    const task = record('t-complete', 'task', 'Finished work', { status: 'completed' })
    expect(buildRepairProposal(task, [task])?.patch.status).toBe('Completed')
  })

  it('leaves unrecognized custom statuses unchanged', () => {
    const task = record('t-custom', 'task', 'Review work', { status: 'Waiting for approval' })
    expect(buildRepairProposal(task, [task])).toBeNull()
  })

  it('recovers a deadline only from a valid legacy dueDate', () => {
    const task = record('t1', 'task', 'Read economics', { dueDate: '2026-12-12' })
    expect(buildRepairProposal(task, [task])?.patch.date).toBe('2026-12-12')
    const invalid = record('t2', 'task', 'Bad date', { dueDate: 'not-a-date' })
    const impossible = record('t3', 'task', 'Impossible date', { dueDate: '2026-02-31' })
    expect(buildRepairProposal(invalid, [invalid])?.patch).not.toHaveProperty('date')
    expect(buildRepairProposal(impossible, [impossible])?.patch).not.toHaveProperty('date')
  })

  it('reconnects accounts only when the name match is unique', () => {
    const account = record('a1', 'account', 'Savings')
    const transaction = record('x1', 'transaction', 'Salary', { account: ' savings ' })
    expect(buildRepairProposal(transaction, [account, transaction])?.patch.accountId).toBe('a1')
    const duplicate = record('a2', 'account', 'SAVINGS')
    expect(buildRepairProposal(transaction, [account, duplicate, transaction])).toBeNull()
  })

  it('flags duplicate candidates but never deletes or merges them', () => {
    const first = record('n1', 'note', 'Meeting', { date: '2026-12-01' })
    const second = record('n2', 'note', ' Meeting ', { date: '2026-12-01' })
    const report = analyzeRecords([first, second])
    expect(report.duplicateCandidates).toBe(1)
    expect(report.scanned).toBe(2)
    expect(applyRepairProposals([first, second], report.proposals)).toHaveLength(2)
  })

  it('preserves IDs and creation timestamps when applying approved repairs', () => {
    const task = record('t1', 'task', '  Plan  ')
    const result = applyRepairProposals([task], [buildRepairProposal(task, [task])!])
    expect(result[0]).toMatchObject({ id: 't1', title: 'Plan', createdAt: task.createdAt })
  })
})

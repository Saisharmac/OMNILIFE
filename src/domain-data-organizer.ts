import type { RecordBase } from './db'

export type RepairProposal = { id: string; title: string; kind: string; patch: Partial<RecordBase>; reasons: string[] }
export type OrganizerReport = { scanned: number; repairable: number; duplicateCandidates: number; byKind: Record<string, number>; proposals: RepairProposal[] }

const validDate = (value: unknown): value is string => { if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false; const parsed = new Date(value + 'T12:00:00'); return !Number.isNaN(parsed.getTime()) && parsed.getFullYear() + '-' + String(parsed.getMonth() + 1).padStart(2, '0') + '-' + String(parsed.getDate()).padStart(2, '0') === value }
const cleanText = (value: unknown) => typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : value
function normalizeLegacyStatus(value: unknown): string | undefined {
  const status = String(value ?? '').trim().toLocaleLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ')
  if (!status) return 'Not started'
  if (['inbox', 'backlog', 'to do', 'todo', 'pending', 'not started', 'not-started'].includes(status)) return status === 'inbox' ? 'Inbox' : 'Not started'
  if (['in progress', 'doing', 'started', 'active'].includes(status)) return 'In progress'
  if (['completed', 'complete', 'done', 'finished'].includes(status)) return 'Completed'
  if (['deferred', 'postponed', 'on hold'].includes(status)) return 'Deferred'
  if (['cancelled', 'canceled', 'cancel'].includes(status)) return 'Cancelled'
  return undefined
}

function uniqueAccountId(records: RecordBase[], label: unknown): string | undefined {
  const name = String(label || '').trim().toLocaleLowerCase()
  if (!name) return
  const matches = records.filter(r => r.kind === 'account' && r.title.trim().toLocaleLowerCase() === name)
  return matches.length === 1 ? matches[0].id : undefined
}

/** Build conservative, reviewable repairs. Never guesses a date from creation time. */
export function buildRepairProposal(record: RecordBase, records: RecordBase[]): RepairProposal | null {
  const patch: Partial<RecordBase> = {}
  const reasons: string[] = []
  const title = cleanText(record.title)
  if (typeof title === 'string' && title && title !== record.title) {
    patch.title = title
    reasons.push('Trim title whitespace')
  }
  if (record.category && typeof record.category === 'string' && cleanText(record.category) !== record.category) {
    patch.category = cleanText(record.category) as string
    reasons.push('Normalize category spacing')
  }
  if (record.kind === 'task') {
    const status = normalizeLegacyStatus(record.status)
    if (status && status !== record.status) {
      patch.status = status
      reasons.push('Normalize legacy task status')
    }
    if (!record.date && validDate(record.dueDate)) {
      patch.date = record.dueDate
      reasons.push('Recover deadline from legacy dueDate field')
    }
    if (!record.start && typeof record.scheduledStart === 'string' && record.scheduledStart.trim()) {
      patch.start = record.scheduledStart.trim()
      reasons.push('Recover scheduled start from legacy field')
    }
    if (!record.end && typeof record.scheduledEnd === 'string' && record.scheduledEnd.trim()) {
      patch.end = record.scheduledEnd.trim()
      reasons.push('Recover scheduled end from legacy field')
    }
  }
  if (record.kind === 'event' && !record.date && validDate(record.eventDate)) {
    patch.date = record.eventDate
    reasons.push('Recover event date from legacy eventDate field')
  }
  if (record.kind === 'transaction' && !record.date && validDate(record.transactionDate)) {
    patch.date = record.transactionDate
    reasons.push('Recover transaction date from legacy transactionDate field')
  }
  if (record.kind === 'transaction' || record.kind === 'goal') {
    if (!record.accountId && record.account) {
      const id = uniqueAccountId(records, record.account)
      if (id) { patch.accountId = id; reasons.push('Reconnect account using a unique exact name match') }
    }
  }
  if (record.kind === 'transaction' && !record.toAccountId && record.toAccount) {
    const id = uniqueAccountId(records, record.toAccount)
    if (id) { patch.toAccountId = id; reasons.push('Reconnect destination account using a unique exact name match') }
  }
  return reasons.length ? { id: record.id, title: record.title, kind: record.kind, patch, reasons } : null
}

export function analyzeRecords(records: RecordBase[]): OrganizerReport {
  const byKind: Record<string, number> = {}
  for (const record of records) byKind[record.kind] = (byKind[record.kind] || 0) + 1
  const proposals = records.map(record => buildRepairProposal(record, records)).filter((x): x is RepairProposal => Boolean(x))
  const groups = new Map<string, number>()
  for (const record of records) {
    const key = [record.kind, String(record.title || '').trim().toLocaleLowerCase(), String(record.date || record.createdAt || '').slice(0, 10)].join('|')
    groups.set(key, (groups.get(key) || 0) + 1)
  }
  const duplicateCandidates = [...groups.values()].reduce((sum, count) => sum + (count > 1 ? count - 1 : 0), 0)
  return { scanned: records.length, repairable: proposals.length, duplicateCandidates, byKind, proposals }
}

export function applyRepairProposals(records: RecordBase[], proposals: RepairProposal[]): RecordBase[] {
  const patches = new Map(proposals.map(proposal => [proposal.id, proposal.patch]))
  return records.map(record => {
    const patch = patches.get(record.id)
    return patch ? { ...record, ...patch } : record
  })
}

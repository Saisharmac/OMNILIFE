import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, addRecord, allRecords, exportAll, importAll } from './db'

describe('IndexedDB records and backup merge', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })
  afterEach(async () => {
    db.close()
  })

  it('writes, reads and exports records with schema version 3', async () => {
    await addRecord({ kind: 'task', title: 'Test task', date: '2026-12-06' })
    const rows = await allRecords()
    const backup = await exportAll()
    expect(rows).toHaveLength(1)
    expect(rows[0].title).toBe('Test task')
    expect(backup.schemaVersion).toBe(3)
    expect(backup.records[0].id).toBe(rows[0].id)
  })

  it('merges only new IDs and never overwrites existing local records', async () => {
    const current = await addRecord({ kind: 'task', title: 'Local version' })
    const time = new Date().toISOString()
    await importAll({
      app: 'OMNILIFE',
      schemaVersion: 3,
      records: [
        { id: current.id, kind: 'task', title: 'Backup version', createdAt: time, updatedAt: time },
        { id: 'new-id', kind: 'idea', title: 'New from backup', createdAt: time, updatedAt: time },
      ],
    }, 'merge')
    const rows = await allRecords()
    expect(rows).toHaveLength(2)
    expect((await db.records.get(current.id))?.title).toBe('Local version')
    expect((await db.records.get('new-id'))?.title).toBe('New from backup')
  })

  it('replaces all records only in explicit replace mode', async () => {
    await addRecord({ kind: 'task', title: 'Old local record' })
    const time = new Date().toISOString()
    await importAll({
      app: 'OMNILIFE',
      schemaVersion: 3,
      records: [{ id: 'restored', kind: 'idea', title: 'Restored record', createdAt: time, updatedAt: time }],
    }, 'replace')
    const rows = await allRecords()
    expect(rows).toHaveLength(1)
    expect(rows[0].id).toBe('restored')
  })
})

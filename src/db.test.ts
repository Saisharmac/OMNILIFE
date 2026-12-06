import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, addRecord, allRecords, exportAll, importAll, sanitizeStoredBackups } from './db'

describe('IndexedDB records and backup merge', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })
  afterEach(async () => {
    db.close()
  })

  it('writes, reads and exports records with schema version 4', async () => {
    await addRecord({ kind: 'task', title: 'Test task', date: '2026-12-06' })
    const rows = await allRecords()
    const backup = await exportAll()
    expect(rows).toHaveLength(1)
    expect(rows[0].title).toBe('Test task')
    expect(backup.schemaVersion).toBe(4)
    expect(backup.records[0].id).toBe(rows[0].id)
  })

  it('saves and restores dedicated note records with their full content', async () => {
    const note = await addRecord({ kind: 'note', title: 'Sunday planning', content: 'Every Sunday\\n11:00–12:00 planning block', tags: 'weekly, planning' })
    const backup = await exportAll()
    expect(note.kind).toBe('note')
    expect(backup.records.find((record:any) => record.id === note.id)).toMatchObject({ title: 'Sunday planning', content: 'Every Sunday\\n11:00–12:00 planning block' })
    await importAll({ app: 'OMNILIFE', schemaVersion: 4, records: [] }, 'replace')
    await importAll(backup, 'merge')
    expect((await db.records.get(note.id))?.content).toContain('11:00–12:00')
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

  it('never exports API credentials and reports excluded settings', async () => {
    await addRecord({ kind: 'setting', title: 'nutrition-ai-key', value: { key: 'secret-gemini-key', model: 'gemini-2.5-flash' } })
    await addRecord({ kind: 'setting', title: 'jarvis-preferences', value: { voiceLanguage: 'en-IN' } })
    const backup = await exportAll()
    expect(backup.records.some((record:any) => record.title === 'nutrition-ai-key')).toBe(false)
    expect(JSON.stringify(backup)).not.toContain('secret-gemini-key')
    expect(backup.excludedSensitiveSettings).toBe(1)
    expect(backup.records.some((record:any) => record.title === 'jarvis-preferences')).toBe(true)
  })

  it('scrubs credentials from legacy internal snapshots', async () => {
    const time = new Date().toISOString()
    await db.backups.add({
      id: 'legacy-snapshot',
      scheduledFor: '',
      createdAt: time,
      payload: { app: 'OMNILIFE', records: [
        { id: 'legacy-secret', kind: 'setting', title: 'nutrition-ai-key', value: { key: 'old-snapshot-secret' }, createdAt: time, updatedAt: time },
        { id: 'ordinary', kind: 'setting', title: 'jarvis-preferences', value: { voiceLanguage: 'en-IN' }, createdAt: time, updatedAt: time },
      ] },
    })
    expect(await sanitizeStoredBackups()).toBe(1)
    const saved = await db.backups.get('legacy-snapshot')
    expect(JSON.stringify(saved?.payload)).not.toContain('old-snapshot-secret')
    expect(saved?.payload.records).toHaveLength(1)
    expect(saved?.payload.records[0].id).toBe('ordinary')
  })

  it('preserves the current device API key when restoring a backup', async () => {
    await addRecord({ kind: 'setting', title: 'nutrition-ai-key', value: { key: 'keep-this-local-key' } })
    const time = new Date().toISOString()
    await importAll({
      app: 'OMNILIFE',
      schemaVersion: 3,
      records: [
        { id: 'restored', kind: 'idea', title: 'Restored idea', createdAt: time, updatedAt: time },
        { id: 'foreign-secret', kind: 'setting', title: 'nutrition-ai-key', value: { key: 'foreign-backup-key' }, createdAt: time, updatedAt: time },
      ],
    }, 'replace')
    const rows = await allRecords()
    expect(rows.some(row => row.id === 'restored')).toBe(true)
    expect(rows.some(row => row.id === 'foreign-secret')).toBe(false)
    expect(rows.find(row => row.title === 'nutrition-ai-key')?.value?.key).toBe('keep-this-local-key')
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

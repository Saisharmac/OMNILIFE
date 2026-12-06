import { describe, expect, it, vi } from 'vitest'
import { formatStorageBytes, inspectStorage, requestPersistentStorage } from './domain-storage'

describe('browser storage diagnostics', () => {
  it('reports persistence state and browser-provided usage without reading app records', async () => {
    const api = {
      persisted: vi.fn().mockResolvedValue(true),
      estimate: vi.fn().mockResolvedValue({ usage: 1536, quota: 8192 }),
      persist: vi.fn(),
    }
    await expect(inspectStorage(api)).resolves.toEqual({
      supported: true,
      persistenceSupported: true,
      persisted: true,
      usageBytes: 1536,
      quotaBytes: 8192,
    })
    expect(api.estimate).toHaveBeenCalledOnce()
    expect(api.persisted).toHaveBeenCalledOnce()
  })

  it('keeps the app usable when the browser has no storage API', async () => {
    await expect(inspectStorage()).resolves.toEqual({
      supported: false,
      persistenceSupported: false,
      persisted: null,
      usageBytes: null,
      quotaBytes: null,
    })
    await expect(requestPersistentStorage()).resolves.toBeNull()
  })

  it('treats estimate failures as unavailable metadata instead of throwing', async () => {
    const result = await inspectStorage({
      estimate: vi.fn().mockRejectedValue(new Error('blocked')),
      persisted: vi.fn().mockResolvedValue(false),
    })
    expect(result).toMatchObject({ supported: true, persisted: false, usageBytes: null, quotaBytes: null })
  })

  it('requests persistent storage only through the supplied browser API', async () => {
    const persist = vi.fn().mockResolvedValue(true)
    await expect(requestPersistentStorage({ persist })).resolves.toBe(true)
    expect(persist).toHaveBeenCalledOnce()
    await expect(requestPersistentStorage({})).resolves.toBeNull()
  })

  it('formats storage quantities without displaying invalid values as real usage', () => {
    expect(formatStorageBytes(0)).toBe('0 B')
    expect(formatStorageBytes(1536)).toBe('1.5 KB')
    expect(formatStorageBytes(1048576)).toBe('1.0 MB')
    expect(formatStorageBytes(null)).toBe('Unavailable')
    expect(formatStorageBytes(Number.NaN)).toBe('Unavailable')
  })
})

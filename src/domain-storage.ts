export interface StorageApi {
  estimate?: () => Promise<{ usage?: number; quota?: number }>
  persisted?: () => Promise<boolean>
  persist?: () => Promise<boolean>
}

export interface StorageDiagnostics {
  supported: boolean
  persistenceSupported: boolean
  persisted: boolean | null
  usageBytes: number | null
  quotaBytes: number | null
}

/** Read only browser-provided storage metadata. No record contents are accessed. */
export async function inspectStorage(api?: StorageApi): Promise<StorageDiagnostics> {
  const supported = Boolean(api && (
    typeof api.estimate === 'function' ||
    typeof api.persisted === 'function' ||
    typeof api.persist === 'function'
  ))
  if (!supported || !api) {
    return { supported: false, persistenceSupported: false, persisted: null, usageBytes: null, quotaBytes: null }
  }

  let persisted: boolean | null = null
  let usageBytes: number | null = null
  let quotaBytes: number | null = null

  if (typeof api.persisted === 'function') {
    try { persisted = await api.persisted() } catch { /* status remains unknown */ }
  }
  if (typeof api.estimate === 'function') {
    try {
      const estimate = await api.estimate()
      usageBytes = typeof estimate.usage === 'number' && Number.isFinite(estimate.usage) && estimate.usage >= 0 ? estimate.usage : null
      quotaBytes = typeof estimate.quota === 'number' && Number.isFinite(estimate.quota) && estimate.quota >= 0 ? estimate.quota : null
    } catch { /* usage estimates are optional and must not block the app */ }
  }

  return {
    supported,
    persistenceSupported: typeof api.persist === 'function',
    persisted,
    usageBytes,
    quotaBytes,
  }
}

/** Must be called from a user action because the browser decides whether to grant it. */
export async function requestPersistentStorage(api?: StorageApi): Promise<boolean | null> {
  if (!api || typeof api.persist !== 'function') return null
  return api.persist()
}

export function formatStorageBytes(value: number | null): string {
  if (value === null || !Number.isFinite(value) || value < 0) return 'Unavailable'
  if (value < 1024) return Math.round(value) + ' B'
  const units = ['KB', 'MB', 'GB', 'TB']
  let scaled = value / 1024
  let unit = 0
  while (scaled >= 1024 && unit < units.length - 1) {
    scaled /= 1024
    unit += 1
  }
  return scaled.toFixed(1) + ' ' + units[unit]
}

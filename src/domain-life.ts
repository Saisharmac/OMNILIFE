/** Nutrition, journal-duration and backup validation helpers. */
import { minutesBetween } from './domain-calendar'
import { numeric, type PlainRecord } from './domain-finance'
import { deriveNutritionEnergy } from './domain-nutrition'

export interface NutritionTotals {
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber: number
  sugar: number
  waterGlasses: number
  incompleteEntries: number
}

export function scaleFoodMacros(perServing: PlainRecord, servings: unknown): Record<string, number | null> {
  const multiplier = Math.max(0, numeric(servings))
  const energy = deriveNutritionEnergy(perServing)
  const fields = ['protein', 'carbs', 'fat', 'fiber', 'sugar']
  const scaled = Object.fromEntries(fields.map(field => {
    const value = perServing[field]
    return [field, value === null || value === undefined || value === '' ? null : Math.round(numeric(value) * multiplier * 100) / 100]
  }))
  return { calories: energy.calories === null ? null : Math.round(energy.calories * multiplier * 100) / 100, ...scaled }
}

export function nutritionTotals(entries: PlainRecord[]): NutritionTotals {
  return entries.reduce<NutritionTotals>((total, entry) => {
    if (entry.meal === 'Water') {
      const quantity = numeric(entry.quantity)
      const unit = String(entry.unit || 'glasses').toLowerCase()
      total.waterGlasses += ['ml', 'millilitre', 'millilitres', 'milliliter', 'milliliters'].includes(unit) ? quantity / 250
        : ['l', 'litre', 'litres', 'liter', 'liters'].includes(unit) ? quantity * 4 : quantity
      return total
    }
    const validNutrient = (value: unknown) => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value)) && Number(value) >= 0
    if (entry.nutritionIncomplete === true || !validNutrient(entry.calories) || !validNutrient(entry.protein) || !validNutrient(entry.carbs) || !validNutrient(entry.fat)) total.incompleteEntries += 1
    const safeNutrient = (value: unknown) => validNutrient(value) ? Number(value) : 0
    total.calories += safeNutrient(entry.calories)
    total.protein += safeNutrient(entry.protein)
    total.carbs += safeNutrient(entry.carbs)
    total.fat += safeNutrient(entry.fat)
    total.fiber += safeNutrient(entry.fiber)
    total.sugar += safeNutrient(entry.sugar)
    return total
  }, { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, waterGlasses: 0, incompleteEntries: 0 })
}

export function journalDurationMinutes(entries: PlainRecord[], mode: 'planned' | 'actual'): number {
  const intervals: Array<[number, number]> = []
  for (const entry of entries) {
    const start = mode === 'planned' ? entry.plannedStart : entry.actualStart
    const end = mode === 'planned' ? entry.plannedEnd : entry.actualEnd
    if (!start || !end || !entry.date) continue
    const startMatch = String(start).match(/(?:T|^)(\d{1,2}):(\d{2})/)
    const endMatch = String(end).match(/(?:T|^)(\d{1,2}):(\d{2})/)
    if (!startMatch || !endMatch) continue
    const from = Number(startMatch[1]) * 60 + Number(startMatch[2])
    let to = Number(endMatch[1]) * 60 + Number(endMatch[2])
    if (to < from) to += 1440
    if (to === from) continue
    const [year, month, day] = String(entry.date).split('-').map(Number)
    if (!year || !month || !day) continue
    const dayIndex = Math.floor(Date.UTC(year, month - 1, day) / 86400000)
    intervals.push([dayIndex * 1440 + from, dayIndex * 1440 + to])
  }
  intervals.sort((a, b) => a[0] - b[0])
  let total = 0, start = -1, end = -1
  for (const [from, to] of intervals) {
    if (start < 0) { start = from; end = to }
    else if (from <= end) end = Math.max(end, to)
    else { total += end - start; start = from; end = to }
  }
  if (start >= 0) total += end - start
  return total
}

function hoursForRange(start?: string, end?: string): number[] {
  if (!start) return []
  const fromMatch = start.match(/(?:T|^)(\d{1,2}):(\d{2})/)
  if (!fromMatch) return []
  const from = Number(fromMatch[1]) * 60 + Number(fromMatch[2])
  if (!end) return [Math.floor(from / 60)]
  const duration = minutesBetween(start, end)
  if (!duration) return [Math.floor(from / 60)]
  const count = Math.min(24, Math.ceil(((from % 60) + duration) / 60))
  return Array.from({ length: count }, (_, index) => Math.floor((from + index * 60) / 60) % 24)
}

export function journalHours(entry: PlainRecord): number[] {
  return Array.from(new Set(hoursForRange(entry.plannedStart, entry.plannedEnd).concat(hoursForRange(entry.actualStart, entry.actualEnd)))).sort((a, b) => a - b)
}

export function validateBackupPayload(payload: any, validKinds: Set<string>): void {
  if (!payload || payload.app !== 'OMNILIFE' || !Array.isArray(payload.records)) throw new Error('This is not a valid OMNILIFE backup.')
  if (payload.schemaVersion != null && (!Number.isInteger(payload.schemaVersion) || payload.schemaVersion < 1 || payload.schemaVersion > 4)) throw new Error('This backup uses an unsupported OMNILIFE data version.')
  const seen = new Set<string>()
  for (const record of payload.records) {
    if (!record || typeof record.id !== 'string' || !record.id || !validKinds.has(record.kind) || typeof record.title !== 'string' || !record.title.trim()) throw new Error('Backup contains an invalid record.')
    if (seen.has(record.id)) throw new Error('Backup contains duplicate record IDs.')
    seen.add(record.id)
  }
}

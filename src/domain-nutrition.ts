export type NutritionEnergySource = 'label' | 'macro-derived' | 'unknown'
export interface NutritionMacros {
  calories?: unknown
  protein?: unknown
  carbs?: unknown
  fat?: unknown
}
export interface NutritionEnergy {
  calories: number | null
  source: NutritionEnergySource
  formula?: string
}
function presentNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 ? number : null
}
/** Normalize a nutrient while preserving unknown values as null and explicit zero as zero. */
export function knownNutritionValue(value: unknown): number | null {
  return presentNumber(value)
}
/** Prefer declared label energy. If absent, estimate from available macros using 4/4/9 kcal/g. */
export function deriveNutritionEnergy(input: NutritionMacros): NutritionEnergy {
  const label = presentNumber(input.calories)
  if (label !== null) return { calories: Math.round(label * 10) / 10, source: 'label' }
  const protein = presentNumber(input.protein)
  const carbs = presentNumber(input.carbs)
  const fat = presentNumber(input.fat)
  if (protein === null && carbs === null && fat === null) return { calories: null, source: 'unknown' }
  const calories = (protein || 0) * 4 + (carbs || 0) * 4 + (fat || 0) * 9
  return { calories: Math.round(calories * 10) / 10, source: 'macro-derived', formula: '4 × protein + 4 × carbohydrates + 9 × fat' }
}
export function scaleNutritionMacros(input: NutritionMacros, multiplier: number): { calories: number | null; protein: number; carbs: number; fat: number; energySource: NutritionEnergySource } {
  const factor = Number.isFinite(multiplier) ? Math.max(0, multiplier) : 0
  const energy = deriveNutritionEnergy(input)
  return {
    calories: energy.calories === null ? null : Math.round(energy.calories * factor * 10) / 10,
    protein: Math.round((presentNumber(input.protein) || 0) * factor * 100) / 100,
    carbs: Math.round((presentNumber(input.carbs) || 0) * factor * 100) / 100,
    fat: Math.round((presentNumber(input.fat) || 0) * factor * 100) / 100,
    energySource: energy.source,
  }
}

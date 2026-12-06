import { describe, expect, it } from 'vitest'
import { deriveNutritionEnergy, scaleNutritionMacros } from './domain-nutrition'

describe('nutrition energy accounting', () => {
  it('prefers declared label calories over a macro estimate', () => {
    expect(deriveNutritionEnergy({ calories: 110, protein: 24, carbs: 3, fat: 2 })).toEqual({ calories: 110, source: 'label' })
  })
  it('derives calories from protein, carbohydrate and fat when label energy is absent', () => {
    expect(deriveNutritionEnergy({ protein: 24, carbs: 3, fat: 2 })).toMatchObject({ calories: 126, source: 'macro-derived' })
  })
  it('counts protein energy instead of treating protein powder as calorie-free', () => {
    expect(deriveNutritionEnergy({ protein: 25 })).toMatchObject({ calories: 100, source: 'macro-derived' })
  })
  it('does not turn missing nutrition data into a false zero-calorie claim', () => {
    expect(deriveNutritionEnergy({})).toEqual({ calories: null, source: 'unknown' })
    expect(deriveNutritionEnergy({ calories: null, protein: null, carbs: null, fat: null })).toEqual({ calories: null, source: 'unknown' })
  })
  it('keeps an explicitly declared zero-calorie product distinct from unknown', () => {
    expect(deriveNutritionEnergy({ calories: 0 })).toEqual({ calories: 0, source: 'label' })
  })
  it('scales a serving without multiplying calories twice', () => {
    expect(scaleNutritionMacros({ protein: 24, carbs: 3, fat: 2 }, 2)).toMatchObject({ calories: 252, protein: 48, carbs: 6, fat: 4, energySource: 'macro-derived' })
  })
  it('scales per-gram nutrient bases correctly for a gram-based search quantity', () => {
    expect(scaleNutritionMacros({ protein: 0.2, carbs: 0.3, fat: 0.1 }, 150)).toMatchObject({ calories: 345, protein: 30, carbs: 45, fat: 15 })
  })

  it('does not add sugar a second time because it is part of total carbohydrates', () => {
    expect(deriveNutritionEnergy({ protein: 0, carbs: 10, fat: 0 })).toMatchObject({ calories: 40 })
  })
  it('rejects negative and non-finite nutrient values from calculation', () => {
    expect(deriveNutritionEnergy({ protein: -4, carbs: Number.NaN, fat: Number.POSITIVE_INFINITY })).toEqual({ calories: 0, source: 'macro-derived', formula: '4 × protein + 4 × carbohydrates + 9 × fat' })
  })
})

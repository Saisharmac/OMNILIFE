import { describe, expect, it } from 'vitest'
import { dailyReviewProgress, emptyDailyReview, normalizeDailyReview } from './daily-review'

describe('daily review journal', () => {
  it('starts with eight empty prompts and zero completion', () => {
    const review = emptyDailyReview()
    expect(Object.keys(review)).toHaveLength(8)
    expect(dailyReviewProgress(review)).toBe(0)
  })
  it('normalizes old or partial saved values safely', () => {
    expect(normalizeDailyReview({ topOne: 'Ship the report', wins: 42 })).toMatchObject({
      topOne: 'Ship the report', wins: '42', topTwo: '', lesson: '', tomorrow: '',
    })
  })
  it('calculates completion from non-empty user answers', () => {
    const review = { ...emptyDailyReview(), topOne: 'Focus', topTwo: 'Review', wins: 'Done' }
    expect(dailyReviewProgress(review)).toBe(38)
    expect(dailyReviewProgress({ ...review, topThree: 'Exercise', focus: '9 AM', avoid: 'Scrolling', lesson: 'Delegate', tomorrow: 'Start early' })).toBe(100)
  })
})

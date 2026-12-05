import { describe, expect, it } from 'vitest'
import { loanForecast } from './domain-finance'

describe('loan payoff forecast', () => {
  it('estimates a fixed-rate monthly reducing-balance payoff', () => {
    const result = loanForecast(100000, 12, 8500)
    expect(result.status).toBe('on-track')
    expect(result.monthsRemaining).toBeGreaterThan(12)
    expect(result.monthsRemaining).toBeLessThan(14)
    expect(result.firstMonthInterestMinor).toBe(100000)
  })

  it('handles zero-interest loans without dividing by zero', () => {
    const result = loanForecast(12000, 0, 3000)
    expect(result.status).toBe('on-track')
    expect(result.monthsRemaining).toBe(4)
    expect(result.totalRemainingPaymentsMinor).toBe(1200000)
  })

  it('flags an EMI that cannot cover monthly interest', () => {
    const result = loanForecast(100000, 24, 1000)
    expect(result.status).toBe('payment-too-low')
    expect(result.monthsRemaining).toBeNull()
  })

  it('handles already-settled loans and missing payments', () => {
    expect(loanForecast(0, 12, 0).status).toBe('paid-off')
    expect(loanForecast(25000, 12, 0).status).toBe('missing-payment')
  })
})

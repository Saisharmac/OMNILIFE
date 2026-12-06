import { describe, expect, it } from 'vitest'
import {
  accountBalanceMinor, budgetUsageMinor, eventOccursInMonth, eventOccursOnDate, isPendingToday, journalHours,
  journalDurationMinutes, minutesBetween, nutritionTotals, scaleFoodMacros, recurrenceDates, shiftCalendarDate, summarizeFinance,
  rebaseDateTime, taskOccursInMonth, taskOccursOnDate, taskProgress, timeRangeCoversHour, toMinor, validateBackupPayload,
} from './domain'

describe('finance calculations', () => {
  it('keeps transfers out of income and expenses while moving balances and charging fees', () => {
    const accounts = [{ id: 'cash', title: 'Cash', openingBalance: 100 }, { id: 'bank', title: 'Bank', openingBalance: 0 }]
    const transactions = [
      { transactionType: 'Income', accountId: 'cash', amount: 10 },
      { transactionType: 'Expense', accountId: 'cash', amount: 5 },
      { transactionType: 'Transfer', accountId: 'cash', toAccountId: 'bank', amount: 20, transferFee: 2 },
    ]
    const summary = summarizeFinance(accounts, transactions, [], [], '2026-12')
    expect(summary.accountBalances.get('cash')).toBe(8300)
    expect(summary.accountBalances.get('bank')).toBe(2000)
    expect(summary.incomeMinor).toBe(1000)
    expect(summary.expensesMinor).toBe(700)
    expect(summary.cashMinor).toBe(10300)
    expect(summary.netWorthMinor).toBe(10300)
  })

  it('uses integer paise and safely falls back from missing stored minor values', () => {
    const account = { id: 'a', title: 'A', openingBalance: 0.1 }
    const transactions = [
      { transactionType: 'Income', accountId: 'a', amount: 0.2 },
      { transactionType: 'Expense', accountId: 'a', amount: 0.1 },
    ]
    expect(accountBalanceMinor(account, transactions)).toBe(20)
    expect(toMinor(0.29)).toBe(29)
    expect(toMinor(12.34, null)).toBe(1234)
    expect(toMinor(12.34, 1235)).toBe(1235)
  })

  it('supports legacy account title references only when unique', () => {
    const account = { id: 'a', title: 'Main', openingBalance: 50 }
    expect(accountBalanceMinor(account, [{ transactionType: 'Expense', account: 'Main', amount: 12.5 }])).toBe(3750)
    const duplicate = { id: 'b', title: 'Main', openingBalance: 20 }
    expect(summarizeFinance([account, duplicate], [{ transactionType: 'Expense', account: 'Main', amount: 12.5 }], [], [], '2026-12').cashMinor).toBe(7000)
  })

  it('calculates category and month-matched budget use, including transfer fees only', () => {
    const budget = { title: 'Food', category: 'Food', date: '2026-12', limit: 5000 }
    const rows = [
      { transactionType: 'Expense', category: 'Food', date: '2026-12-01', amount: 120 },
      { transactionType: 'Expense', category: 'Travel', date: '2026-12-02', amount: 50 },
      { transactionType: 'Income', category: 'Food', date: '2026-12-03', amount: 10 },
      { transactionType: 'Expense', category: 'Food', date: '2026-11-30', amount: 80 },
      { transactionType: 'Transfer', category: 'Food', date: '2026-12-04', amount: 900, transferFee: 12.5 },
    ]
    expect(budgetUsageMinor(budget, rows)).toBe(13250)
  })

  it('includes investments and subtracts outstanding liabilities in net worth', () => {
    const summary = summarizeFinance([{ id: 'a', title: 'Cash', openingBalance: 100 }], [], [{ value: 25, valueMinor: 2550 }], [{ outstanding: 10, outstandingMinor: 1000 }], '2026-12')
    expect(summary.assetsMinor).toBe(12550)
    expect(summary.netWorthMinor).toBe(11550)
  })

  it('classifies brokerage account cash as investment assets, not everyday cash', () => {
    const summary = summarizeFinance([
      { id: 'bank', title: 'Savings', accountType: 'Savings', openingBalance: 100 },
      { id: 'broker', title: 'Brokerage', accountType: 'Investment account', openingBalance: 50 },
    ], [], [{ value: 200 }], [], '2026-12')
    expect(summary.cashMinor).toBe(10000)
    expect(summary.investmentsMinor).toBe(25000)
    expect(summary.assetsMinor).toBe(35000)
  })

  it('does not let a negative liability inflate net worth', () => {
    const summary = summarizeFinance([], [], [], [{ outstanding: -500, outstandingMinor: -50000 }], '2026-12')
    expect(summary.liabilitiesMinor).toBe(0)
    expect(summary.netWorthMinor).toBe(0)
  })

  it('returns no savings rate when the selected month has no income', () => {
    const summary = summarizeFinance([], [{ transactionType: 'Income', date: '2026-11', amount: 100 }], [], [], '2026-12')
    expect(summary.savingsRate).toBeNull()
  })
})

describe('tasks, calendar and time', () => {
  it('does not count cancelled tasks in completion percentages', () => {
    expect(taskProgress([{ status: 'Completed' }, { status: 'In progress' }, { status: 'Cancelled' }, { status: 'Completed', recurrence: 'Weekly' }]))
      .toEqual({ completed: 1, total: 2, percent: 50 })
  })

  it('counts a dated recurring seed as the first task while excluding an unanchored schedule rule', () => {
    expect(taskProgress([
      { status: 'Completed', recurrence: 'Weekly', date: '2026-12-06' },
      { status: 'Completed', recurrence: 'Weekly' },
      { status: 'In progress', recurrenceSource: 'rule-id' },
    ])).toEqual({ completed: 1, total: 2, percent: 50 })
  })

  it('excludes deferred and cancelled items from today priority counts', () => {
    expect(isPendingToday({ date: '2026-12-06', status: 'Not started' }, '2026-12-06')).toBe(true)
    expect(isPendingToday({ date: '2026-12-06', status: 'Deferred' }, '2026-12-06')).toBe(false)
    expect(isPendingToday({ date: '2026-12-06', status: 'Cancelled' }, '2026-12-06')).toBe(false)
  })

  it('shows multi-day events on every covered date and month', () => {
    const event = { date: '2026-12-05', endDate: '2027-01-03' }
    expect(eventOccursOnDate(event, '2026-12-07')).toBe(true)
    expect(eventOccursOnDate(event, '2027-01-01')).toBe(true)
    expect(eventOccursOnDate(event, '2027-01-04')).toBe(false)
    expect(eventOccursInMonth(event, '2026-12')).toBe(true)
    expect(eventOccursInMonth(event, '2027-01')).toBe(true)
  })

  it('shows tasks on scheduled dates as well as due dates', () => {
    const task = { date: '2026-12-08', start: '2026-12-06T10:00' }
    expect(taskOccursOnDate(task, '2026-12-06')).toBe(true)
    expect(taskOccursOnDate(task, '2026-12-08')).toBe(true)
    expect(taskOccursInMonth(task, '2026-12')).toBe(true)
    expect(taskOccursInMonth({ date: '2026-12-01', start: '2026-11-30T22:00', end: '2026-12-01T01:00' }, '2026-12')).toBe(true)
    expect(rebaseDateTime('2026-12-06T10:30', '2026-12-06', '2026-12-07')).toBe('2026-12-07T10:30')
    expect(rebaseDateTime('2026-12-07T01:00', '2026-12-06', '2026-12-07')).toBe('2026-12-08T01:00')
  })

  it('avoids month-end navigation skipping a month', () => {
    expect(shiftCalendarDate('2026-01-31', 'Month', 1)).toBe('2026-02-01')
    expect(shiftCalendarDate('2026-12-18', 'Year', 1)).toBe('2027-01-01')
  })

  it('handles cross-midnight intervals and hour cell intersections', () => {
    expect(minutesBetween('23:30', '00:30')).toBe(60)
    expect(timeRangeCoversHour('08:30', '10:15', 10)).toBe(true)
    expect(timeRangeCoversHour('08:30', '10:15', 7)).toBe(false)
    expect(timeRangeCoversHour('23:30', '24:00', 23)).toBe(true)
    expect(timeRangeCoversHour('23:30', '00:30', 0)).toBe(true)
    expect(journalHours({ actualStart: '09:30', actualEnd: '11:15' })).toEqual([9, 10, 11])
    expect(journalHours({ plannedStart: '23:30', plannedEnd: '00:30' })).toEqual([0, 23])
    expect(journalDurationMinutes([
      { date: '2026-12-06', actualStart: '09:00', actualEnd: '10:00' },
      { date: '2026-12-06', actualStart: '09:30', actualEnd: '11:00' },
    ], 'actual')).toBe(120)
    expect(journalDurationMinutes([
      { date: '2026-12-06', actualStart: '23:30', actualEnd: '00:30' },
      { date: '2026-12-07', actualStart: '00:15', actualEnd: '01:00' },
    ], 'actual')).toBe(90)
  })
})

describe('nutrition, recurrence and backup', () => {
  it('normalizes millilitres and litres into 250ml glass equivalents', () => {
    const totals = nutritionTotals([
      { meal: 'Breakfast', calories: 300, protein: 20, carbs: 30, fat: 10 },
      { meal: 'Water', quantity: 500, unit: 'ml' },
      { meal: 'Water', quantity: 0.5, unit: 'l' },
      { meal: 'Water', quantity: 2, unit: 'glasses' },
    ])
    expect(totals.calories).toBe(300)
    expect(totals.protein).toBe(20)
    expect(totals.waterGlasses).toBe(6)
  })

  it('flags entries with incomplete label or macro data without counting water as incomplete', () => {
    const totals = nutritionTotals([
      { meal: 'Snack', calories: 90, protein: null, carbs: 20, fat: null },
      { meal: 'Supplement', calories: 100, protein: 25, carbs: null, fat: null, nutritionIncomplete: true },
      { meal: 'Water', quantity: 500, unit: 'ml', calories: 0, protein: 0, carbs: 0, fat: 0 },
    ])
    expect(totals.incompleteEntries).toBe(2)
    expect(totals.calories).toBe(190)
  })

  it('marks blank, negative and non-finite macro fields incomplete and excludes them from totals', () => {
    const totals = nutritionTotals([
      { meal: 'Snack', calories: '', protein: 10, carbs: 5, fat: 2 },
      { meal: 'Lunch', calories: 500, protein: -4, carbs: Number.NaN, fat: 10 },
    ])
    expect(totals.incompleteEntries).toBe(2)
    expect(totals.calories).toBe(500)
    expect(totals.protein).toBe(10)
    expect(totals.carbs).toBe(0)
  })

  it('scales a saved food nutrition profile by servings', () => {
    expect(scaleFoodMacros({ calories: 240, protein: 20, carbs: 30, fat: 8, fiber: 3, sugar: 4 }, 1.5))
      .toEqual({ calories: 360, protein: 30, carbs: 45, fat: 12, fiber: 4.5, sugar: 6 })
  })

  it('derives scaled food energy from macros when label calories are missing', () => {
    expect(scaleFoodMacros({ protein: 24, carbs: 3, fat: 2 }, 2)).toEqual({ calories: 252, protein: 48, carbs: 6, fat: 4, fiber: null, sugar: null })
  })

  it('preserves unknown food energy instead of converting it to zero', () => {
    expect(scaleFoodMacros({ protein: null, carbs: null, fat: null }, 1).calories).toBeNull()
  })

  it('clamps monthly recurrence dates rather than skipping months', () => {
    expect(recurrenceDates('2026-01-31', 'Monthly', '2026-04-01')).toEqual(['2026-02-28', '2026-03-31'])
  })

  it('rejects malformed, unsupported and duplicate backups', () => {
    const kinds = new Set(['task', 'setting'])
    expect(() => validateBackupPayload({ app: 'OTHER', records: [] }, kinds)).toThrow()
    expect(() => validateBackupPayload({ app: 'OMNILIFE', schemaVersion: 99, records: [] }, kinds)).toThrow(/version/i)
    expect(() => validateBackupPayload({ app: 'OMNILIFE', records: [
      { id: '1', kind: 'task', title: 'A' }, { id: '1', kind: 'task', title: 'B' },
    ] }, kinds)).toThrow(/duplicate/i)
  })
})

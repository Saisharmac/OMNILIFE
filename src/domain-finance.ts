/** Finance, balance and progress calculations. Currency is represented as integer paise. */
export type PlainRecord = Record<string, any>

export const numeric = (value: unknown): number => {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : 0
}
export const toMinor = (value: unknown, storedMinor?: unknown): number =>
  typeof storedMinor === 'number' && Number.isSafeInteger(storedMinor) ? storedMinor : Math.round(numeric(value) * 100)
export const monthOf = (date?: string): string => String(date || '').slice(0, 7)

const accountMatches = (transaction: PlainRecord, account: PlainRecord, side: 'source' | 'destination', accounts?: PlainRecord[]): boolean => {
  const id = side === 'source' ? transaction.accountId : transaction.toAccountId
  const legacyName = side === 'source' ? transaction.account : transaction.toAccount
  if (id) return id === account.id
  const matches = accounts?.filter(item => item.title === legacyName)
  return legacyName === account.title && (!matches || matches.length === 1)
}

export function accountBalanceMinor(account: PlainRecord, transactions: PlainRecord[], accounts?: PlainRecord[]): number {
  return transactions.reduce((balance, transaction) => {
    const amount = toMinor(transaction.amount, transaction.amountMinor)
    const fee = toMinor(transaction.transferFee, transaction.transferFeeMinor)
    const source = accountMatches(transaction, account, 'source', accounts)
    const destination = accountMatches(transaction, account, 'destination', accounts)
    if (transaction.transactionType === 'Income' && source) return balance + amount
    if (transaction.transactionType === 'Expense' && source) return balance - amount
    if (transaction.transactionType === 'Transfer') {
      if (source) return balance - amount - fee
      if (destination) return balance + amount
    }
    return balance
  }, toMinor(account.openingBalance, account.openingBalanceMinor))
}

export interface FinanceSummary {
  incomeMinor: number
  expensesMinor: number
  monthIncomeMinor: number
  monthExpensesMinor: number
  cashMinor: number
  investmentsMinor: number
  liabilitiesMinor: number
  assetsMinor: number
  netWorthMinor: number
  savingsRate: number | null
  accountBalances: Map<string, number>
}

export function summarizeFinance(accounts: PlainRecord[], transactions: PlainRecord[], investments: PlainRecord[], loans: PlainRecord[], month = (() => {
  const now = new Date()
  return String(now.getFullYear()) + '-' + String(now.getMonth() + 1).padStart(2, '0')
})()): FinanceSummary {
  const incomes = transactions.filter(item => item.transactionType === 'Income')
  const expenses = transactions.filter(item => item.transactionType === 'Expense')
  const transfers = transactions.filter(item => item.transactionType === 'Transfer')
  const sum = (items: PlainRecord[], value: (item: PlainRecord) => number) => items.reduce((total, item) => total + value(item), 0)
  const incomeMinor = sum(incomes, item => toMinor(item.amount, item.amountMinor))
  const expensesMinor = sum(expenses, item => toMinor(item.amount, item.amountMinor)) + sum(transfers, item => toMinor(item.transferFee, item.transferFeeMinor))
  const inMonth = (item: PlainRecord) => monthOf(item.date) === month
  const monthIncomeMinor = sum(incomes.filter(inMonth), item => toMinor(item.amount, item.amountMinor))
  const monthExpensesMinor = sum(expenses.filter(inMonth), item => toMinor(item.amount, item.amountMinor)) + sum(transfers.filter(inMonth), item => toMinor(item.transferFee, item.transferFeeMinor))
  const accountBalances = new Map<string, number>()
  for (const account of accounts) accountBalances.set(account.id, accountBalanceMinor(account, transactions, accounts))
  const investmentAccountIds = new Set(accounts.filter(account => String(account.accountType || '').toLowerCase().includes('investment')).map(account => account.id))
  const cashMinor = Array.from(accountBalances.entries()).reduce((total, [id, value]) => total + (investmentAccountIds.has(id) ? 0 : value), 0)
  const investmentAccountCashMinor = Array.from(accountBalances.entries()).reduce((total, [id, value]) => total + (investmentAccountIds.has(id) ? value : 0), 0)
  const investmentsMinor = sum(investments, item => toMinor(item.value, item.valueMinor)) + investmentAccountCashMinor
  const liabilitiesMinor = sum(loans, item => Math.max(0, toMinor(item.outstanding, item.outstandingMinor)))
  const assetsMinor = cashMinor + investmentsMinor
  const netWorthMinor = assetsMinor - liabilitiesMinor
  const savingsRate = monthIncomeMinor > 0 ? (monthIncomeMinor - monthExpensesMinor) / monthIncomeMinor : null
  return { incomeMinor, expensesMinor, monthIncomeMinor, monthExpensesMinor, cashMinor, investmentsMinor, liabilitiesMinor, assetsMinor, netWorthMinor, savingsRate, accountBalances }
}

export function budgetUsageMinor(budget: PlainRecord, transactions: PlainRecord[]): number {
  const category = String(budget.category || budget.title || '').trim().toLowerCase()
  const month = monthOf(budget.date)
  return transactions.reduce((total, transaction) => {
    if (!['Expense', 'Transfer'].includes(transaction.transactionType) || monthOf(transaction.date) !== month) return total
    if (String(transaction.category || 'Other').trim().toLowerCase() !== category) return total
    return total + (transaction.transactionType === 'Transfer'
      ? toMinor(transaction.transferFee, transaction.transferFeeMinor)
      : toMinor(transaction.amount, transaction.amountMinor))
  }, 0)
}

export function taskProgress(tasks: PlainRecord[]): { completed: number; total: number; percent: number } {
  const trackable = tasks.filter(task => task.status !== 'Cancelled' && !(task.recurrence && task.recurrence !== 'None' && !task.recurrenceSource && !task.date && !String(task.start || '').includes('T')))
  const completed = trackable.filter(task => task.status === 'Completed').length
  return { completed, total: trackable.length, percent: trackable.length ? Math.round(completed / trackable.length * 100) : 0 }
}

export function isPendingToday(task: PlainRecord, date: string): boolean {
  return task.date === date && !['Completed', 'Cancelled', 'Deferred'].includes(task.status || 'Not started')
}


export interface LoanForecast {
  status: 'paid-off' | 'missing-payment' | 'payment-too-low' | 'on-track' | 'limit-reached'
  monthsRemaining: number | null
  firstMonthInterestMinor: number
  firstMonthPrincipalMinor: number
  totalRemainingPaymentsMinor: number | null
}

/**
 * Estimates a reducing-balance loan payoff using an annual interest rate and a
 * fixed monthly EMI. Amounts returned are integer paise. This is a planning
 * estimate, not a lender statement; fees, rate resets and payment-date rules vary.
 */
export function loanForecast(outstanding: unknown, annualRate: unknown, monthlyPayment: unknown): LoanForecast {
  let balance = Math.max(0, Math.round(numeric(outstanding) * 100))
  const payment = Math.max(0, Math.round(numeric(monthlyPayment) * 100))
  const monthlyRate = Math.max(0, numeric(annualRate)) / 1200
  if (balance === 0) {
    return { status: 'paid-off', monthsRemaining: 0, firstMonthInterestMinor: 0, firstMonthPrincipalMinor: 0, totalRemainingPaymentsMinor: 0 }
  }
  if (payment <= 0) {
    return { status: 'missing-payment', monthsRemaining: null, firstMonthInterestMinor: Math.round(balance * monthlyRate), firstMonthPrincipalMinor: 0, totalRemainingPaymentsMinor: null }
  }

  const firstMonthInterestMinor = Math.round(balance * monthlyRate)
  const firstMonthPrincipalMinor = Math.max(0, payment - firstMonthInterestMinor)
  if (payment <= firstMonthInterestMinor) {
    return { status: 'payment-too-low', monthsRemaining: null, firstMonthInterestMinor, firstMonthPrincipalMinor: 0, totalRemainingPaymentsMinor: null }
  }

  let monthsRemaining = 0
  let totalRemainingPaymentsMinor = 0
  while (balance > 0 && monthsRemaining < 1200) {
    const interest = Math.round(balance * monthlyRate)
    const actualPayment = Math.min(payment, balance + interest)
    const principalPaid = actualPayment - interest
    if (principalPaid <= 0) {
      return { status: 'payment-too-low', monthsRemaining: null, firstMonthInterestMinor, firstMonthPrincipalMinor, totalRemainingPaymentsMinor: null }
    }
    balance = Math.max(0, balance - principalPaid)
    totalRemainingPaymentsMinor += actualPayment
    monthsRemaining += 1
  }

  if (balance > 0) {
    return { status: 'limit-reached', monthsRemaining: null, firstMonthInterestMinor, firstMonthPrincipalMinor, totalRemainingPaymentsMinor: null }
  }

  return { status: 'on-track', monthsRemaining, firstMonthInterestMinor, firstMonthPrincipalMinor, totalRemainingPaymentsMinor }
}

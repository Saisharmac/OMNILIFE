import 'fake-indexeddb/auto'
import {afterEach,beforeEach,describe,expect,it} from 'vitest'
import {allRecords,db} from './db'
import {executeFinanceAction} from './omni-finance-action'
import type {FinanceTransactionDraft} from './omni-finance-intent'

const draft=(overrides:Partial<FinanceTransactionDraft>={}):FinanceTransactionDraft=>({
  transactionType:'Expense',title:'Groceries',amount:250,amountMinor:25000,
  accountId:'account-hdfc',accountName:'HDFC Savings',
  category:'Food',date:'2026-12-06',sourceText:'I spent ₹250 on groceries from HDFC Savings',
  ...overrides
})
describe('OMNI finance action registry integration',()=>{
  beforeEach(async()=>{await db.delete();await db.open();const now=new Date().toISOString();await db.records.add({id:'account-hdfc',kind:'account',title:'HDFC Savings',createdAt:now,updatedAt:now})})
  afterEach(()=>{db.close()})
  it('blocks a finance write until explicit confirmation',async()=>{
    const result=await executeFinanceAction(draft(),false)
    expect(result).toMatchObject({ok:false,message:'This action requires explicit confirmation.'})
    expect(await allRecords('transaction')).toHaveLength(0)
  })
  it('writes transaction and audit receipt atomically after confirmation',async()=>{
    const result=await executeFinanceAction(draft(),true)
    expect(result.ok).toBe(true)
    const transactions=await allRecords('transaction')
    const audits=(await allRecords('setting')).filter(record=>record.title==='jarvis-action-audit')
    expect(transactions).toHaveLength(1)
    expect(transactions[0]).toMatchObject({transactionType:'Expense',title:'Groceries',amountMinor:25000,accountId:'account-hdfc',category:'Food'})
    expect(audits).toHaveLength(1)
    expect(audits[0].value).toMatchObject({operation:'finance_transaction_create',recordId:transactions[0].id,confirmed:true})
  })
  it('does not create the same approved action twice inside the duplicate window',async()=>{
    await executeFinanceAction(draft(),true)
    const result=await executeFinanceAction(draft(),true)
    expect(result.ok).toBe(false)
    expect(result.message).toContain('No duplicate was created')
    expect(await allRecords('transaction')).toHaveLength(1)
  })
  it('requires a valid saved destination for an internal transfer',async()=>{
    const result=await executeFinanceAction(draft({transactionType:'Transfer',toAccountId:'missing',toAccountName:'Unknown'}),true)
    expect(result.ok).toBe(false)
    expect(await allRecords('transaction')).toHaveLength(0)
  })
  it('writes an internal transfer only after explicit approval',async()=>{
    const now=new Date().toISOString()
    await db.records.add({id:'account-sbi',kind:'account',title:'SBI Salary',createdAt:now,updatedAt:now})
    const transfer=draft({transactionType:'Transfer',title:'Account transfer',toAccountId:'account-sbi',toAccountName:'SBI Salary'})
    const result=await executeFinanceAction(transfer,true)
    expect(result.ok).toBe(true)
    expect(await allRecords('transaction')).toHaveLength(1)
    expect((await allRecords('transaction'))[0]).toMatchObject({transactionType:'Transfer',title:'Account transfer',accountId:'account-hdfc',toAccountId:'account-sbi'})
  })
  it('refuses a stale or renamed source account',async()=>{
    await db.records.update('account-hdfc',{title:'Renamed account'})
    const result=await executeFinanceAction(draft(),true)
    expect(result.ok).toBe(false)
    expect(await allRecords('transaction')).toHaveLength(0)
  })
})

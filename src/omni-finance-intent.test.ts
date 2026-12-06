import {describe,expect,it} from 'vitest'
import type {RecordBase} from './db'
import {parseFinanceIntent} from './omni-finance-intent'

const account=(id:string,title:string):RecordBase=>({id,kind:'account',title,createdAt:'2026-12-01T00:00:00Z',updatedAt:'2026-12-01T00:00:00Z'})
const base=[account('a1','HDFC Savings'),account('a2','SBI Salary')]
describe('OMNI finance intent',()=>{
  it('prepares an expense from an explicit amount and local account',()=>{
    const r=parseFinanceIntent(base,'I spent ₹250 on groceries from HDFC Savings','2026-12-06')
    expect(r.status).toBe('ready')
    if(r.status==='ready')expect(r.draft).toMatchObject({transactionType:'Expense',title:'Groceries',amount:250,amountMinor:25000,accountId:'a1',accountName:'HDFC Savings',category:'Food',date:'2026-12-06'})
  })
  it('prepares income from an explicit account',()=>{
    const r=parseFinanceIntent(base,'I received 50000 rupees salary in SBI Salary','2026-12-06')
    expect(r.status).toBe('ready')
    if(r.status==='ready')expect(r.draft).toMatchObject({transactionType:'Income',title:'Salary',amount:50000,accountId:'a2',category:'Salary'})
  })
  it('requires a saved source and destination for internal transfers',()=>{
    expect(parseFinanceIntent(base,'Transfer ₹1000 from HDFC Savings to SBI Salary','2026-12-06')).toMatchObject({status:'ready',draft:{transactionType:'Transfer',title:'Account transfer',amount:1000,accountId:'a1',toAccountId:'a2'}})
  })
  it('asks for an account instead of guessing',()=>{
    expect(parseFinanceIntent(base,'I spent 250 on food','2026-12-06')).toMatchObject({status:'missing',missing:['account']})
  })
  it('asks for the amount instead of guessing',()=>{
    expect(parseFinanceIntent(base,'I spent money on food from HDFC Savings','2026-12-06')).toMatchObject({status:'missing',missing:['amount']})
  })
  it('flags ambiguous account names',()=>{
    const records=[...base,account('a3','HDFC Current')]
    expect(parseFinanceIntent(records,'I paid 250 from HDFC','2026-12-06')).toMatchObject({status:'missing',missing:['account (ambiguous)']})
  })
  it('rejects transfers between the same account',()=>{
    expect(parseFinanceIntent(base,'Transfer 1000 from HDFC Savings to HDFC Savings','2026-12-06')).toMatchObject({status:'missing',missing:['two different accounts']})
  })
  it('does not classify unrelated language as finance',()=>{
    expect(parseFinanceIntent(base,'I had a meeting yesterday','2026-12-06')).toEqual({status:'not-finance'})
  })
  it('rejects impossible ISO dates instead of saving them',()=>{expect(parseFinanceIntent(base,'I spent 250 from HDFC Savings on 2026-02-30','2026-12-06')).toMatchObject({status:'missing',missing:['valid date']})})
  it('uses the user-stated yesterday date',()=>{
    const r=parseFinanceIntent(base,'I spent 250 from HDFC Savings yesterday','2026-12-06')
    expect(r.status).toBe('ready')
    if(r.status==='ready')expect(r.draft.date).toBe('2026-12-05')
  })
})

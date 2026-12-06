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
  it('parses the reported 10rs UPI Indus Bank expense',()=>{
    const records=[account('indus','Indus Bank'),...base]
    const r=parseFinanceIntent(records,'I spent 10rs on food from UPI Indus Bank','2026-12-06')
    expect(r.status).toBe('ready')
    if(r.status==='ready')expect(r.draft).toMatchObject({
      transactionType:'Expense',title:'Food',amount:10,amountMinor:1000,
      accountId:'indus',accountName:'Indus Bank',paymentMethod:'UPI',category:'Food'
    })
  })
  it('matches the shorthand Indus name to one saved IndusInd account',()=>{
    const records=[account('indus','IndusInd Bank Savings'),...base]
    const r=parseFinanceIntent(records,'I spent 10rs on food from UPI Indus Bank','2026-12-06')
    expect(r.status).toBe('ready')
    if(r.status==='ready')expect(r.draft.accountId).toBe('indus')
  })
  it('asks which Indus account when savings and current accounts both match',()=>{
    const records=[account('indus-savings','IndusInd Bank Savings'),account('indus-current','IndusInd Bank Current')]
    expect(parseFinanceIntent(records,'I spent 10rs on food from UPI Indus Bank','2026-12-06')).toMatchObject({
      status:'missing',missing:['account (ambiguous)'],choices:['IndusInd Bank Savings','IndusInd Bank Current']
    })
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
  it('resolves a user-approved account alias when no exact account title is present',()=>{
    const alias:RecordBase={id:'alias-1',kind:'setting',title:'omni-alias',value:{alias:'main account',domain:'finance-account',targetId:'a1',targetName:'HDFC Savings',active:true},createdAt:'2026-12-01T00:00:00Z',updatedAt:'2026-12-01T00:00:00Z'}
    const r=parseFinanceIntent([...base,alias],'I spent ₹250 from main account on groceries','2026-12-06')
    expect(r.status).toBe('ready')
    if(r.status==='ready')expect(r.draft).toMatchObject({accountId:'a1',accountName:'HDFC Savings'})
  })
  it('uses exact saved account names before aliases',()=>{
    const alias:RecordBase={id:'alias-1',kind:'setting',title:'omni-alias',value:{alias:'HDFC Savings',domain:'finance-account',targetId:'a2',targetName:'SBI Salary',active:true},createdAt:'2026-12-01T00:00:00Z',updatedAt:'2026-12-01T00:00:00Z'}
    const r=parseFinanceIntent([...base,alias],'I spent ₹250 from HDFC Savings','2026-12-06')
    expect(r.status).toBe('ready')
    if(r.status==='ready')expect(r.draft.accountId).toBe('a1')
  })
  it('does not fall through to partial account matching when an approved alias target is stale',()=>{
    const stale:RecordBase={id:'alias-1',kind:'setting',title:'omni-alias',value:{alias:'main account',domain:'finance-account',targetId:'deleted-account',targetName:'Old Main Account',active:true},createdAt:'2026-12-01T00:00:00Z',updatedAt:'2026-12-01T00:00:00Z'}
    const records=[account('a3','Main Street Bank'),stale]
    expect(parseFinanceIntent(records,'I spent ₹250 from main account','2026-12-06')).toMatchObject({status:'missing',missing:['account']})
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

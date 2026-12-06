import 'fake-indexeddb/auto'
import {afterEach,beforeEach,describe,expect,it} from 'vitest'
import {allRecords,db} from './db'
import {executeLoanAction} from './omni-loan-action'
import type {LoanDraft} from './omni-loan-intent'
const draft=(overrides:Partial<LoanDraft>={}):LoanDraft=>({
  title:'Personal Loan',principal:500000,outstanding:400000,interest:12,emi:10000,
  lender:'HDFC Bank',frequency:'Monthly',defaultedFrequency:true,
  sourceText:'Add personal loan principal ₹5 lakh, outstanding ₹4 lakh, interest 12%, EMI ₹10,000 from HDFC Bank',
  ...overrides
})
describe('OMNI loan action registry integration',()=>{
  beforeEach(async()=>{await db.delete();await db.open()})
  afterEach(()=>{db.close()})
  it('does not save a loan until explicit confirmation',async()=>{
    const result=await executeLoanAction(draft(),false)
    expect(result).toMatchObject({ok:false,message:'This action requires explicit confirmation.'})
    expect(await allRecords('loan')).toHaveLength(0)
  })
  it('saves the complete loan and audit receipt atomically',async()=>{
    const result=await executeLoanAction(draft(),true)
    expect(result.ok).toBe(true)
    const loans=await allRecords('loan'),audits=(await allRecords('setting')).filter(r=>r.title==='jarvis-action-audit')
    expect(loans).toHaveLength(1)
    expect(loans[0]).toMatchObject({title:'Personal Loan',principal:500000,outstanding:400000,interest:12,emi:10000,lender:'HDFC Bank',frequency:'Monthly'})
    expect(audits).toHaveLength(1)
    expect(audits[0].value).toMatchObject({operation:'finance_loan_create',recordId:loans[0].id,confirmed:true})
  })
  it('prevents duplicate execution of the exact same command',async()=>{
    await executeLoanAction(draft(),true)
    const result=await executeLoanAction(draft(),true)
    expect(result.ok).toBe(false)
    expect(result.message).toContain('No duplicate was created')
    expect(await allRecords('loan')).toHaveLength(1)
  })
  it('rejects outstanding principal greater than original principal',async()=>{
    const result=await executeLoanAction(draft({principal:200000,outstanding:300000}),true)
    expect(result.ok).toBe(false)
    expect(await allRecords('loan')).toHaveLength(0)
  })
})

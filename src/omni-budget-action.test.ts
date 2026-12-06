import 'fake-indexeddb/auto'
import {afterEach,beforeEach,describe,expect,it} from 'vitest'
import {allRecords,db} from './db'
import {executeBudgetAction} from './omni-budget-action'
import type {BudgetDraft} from './omni-budget-intent'
const draft=(overrides:Partial<BudgetDraft>={}):BudgetDraft=>({
  category:'Food',title:'Food',limit:10000,limitMinor:1000000,month:'2026-12',
  sourceText:'Set a food budget of ₹10,000 for December 2026',defaultedMonth:false,...overrides
})
describe('OMNI budget action registry integration',()=>{
  beforeEach(async()=>{await db.delete();await db.open()})
  afterEach(()=>{db.close()})
  it('does not write until explicitly confirmed',async()=>{
    const result=await executeBudgetAction(draft(),false)
    expect(result).toMatchObject({ok:false,message:'This action requires explicit confirmation.'})
    expect(await allRecords('budget')).toHaveLength(0)
  })
  it('saves a budget and its audit receipt atomically after confirmation',async()=>{
    const result=await executeBudgetAction(draft(),true)
    expect(result.ok).toBe(true)
    const budgets=await allRecords('budget'),audits=(await allRecords('setting')).filter(item=>item.title==='jarvis-action-audit')
    expect(budgets).toHaveLength(1)
    expect(budgets[0]).toMatchObject({kind:'budget',category:'Food',date:'2026-12',limitMinor:1000000})
    expect(audits).toHaveLength(1)
    expect(audits[0].value).toMatchObject({operation:'finance_budget_create',recordId:budgets[0].id,confirmed:true})
  })
  it('rejects a duplicate category and month',async()=>{
    await executeBudgetAction(draft(),true)
    const result=await executeBudgetAction(draft({sourceText:'another wording'}),true)
    expect(result.ok).toBe(false)
    expect(result.message).toContain('already exists')
    expect(await allRecords('budget')).toHaveLength(1)
  })
})

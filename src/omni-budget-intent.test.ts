import {describe,expect,it} from 'vitest'
import type {RecordBase} from './db'
import {parseBudgetIntent} from './omni-budget-intent'
const budget=(category:string,date:string,limit:number):RecordBase=>({id:'budget-1',kind:'budget',title:category,category,date,limit,createdAt:'2026-12-01T00:00:00Z',updatedAt:'2026-12-01T00:00:00Z'})
describe('OMNI budget intent',()=>{
  it('parses category, rupee limit and named month',()=>{
    const r=parseBudgetIntent([],'Set a food budget of ₹10,000 for December 2026','2026-12-06')
    expect(r.status).toBe('ready')
    if(r.status==='ready')expect(r.draft).toMatchObject({category:'Food',title:'Food',limit:10000,limitMinor:1000000,month:'2026-12',defaultedMonth:false})
  })
  it('uses the current month when none is stated and marks it as defaulted',()=>{
    const r=parseBudgetIntent([],'Create a transport budget of 2500','2026-12-06')
    expect(r.status).toBe('ready')
    if(r.status==='ready')expect(r.draft).toMatchObject({month:'2026-12',defaultedMonth:true})
  })
  it('asks for an amount rather than inventing one',()=>{
    expect(parseBudgetIntent([],'Set a food budget for December 2026','2026-12-06')).toMatchObject({status:'missing',missing:['monthly limit']})
  })
  it('asks for a category when it cannot identify one',()=>{
    expect(parseBudgetIntent([],'Set a monthly budget of ₹5000','2026-12-06')).toMatchObject({status:'missing',missing:['budget category']})
  })
  it('rejects an invalid numeric month',()=>{
    expect(parseBudgetIntent([],'Create a food budget of ₹5000 for 2026-13','2026-12-06')).toMatchObject({status:'missing',missing:['valid month']})
  })
  it('does not create a duplicate category budget for the same month',()=>{
    expect(parseBudgetIntent([budget('Food','2026-12',9000)],'Set a food budget of ₹10,000 for December 2026','2026-12-06')).toMatchObject({status:'already-exists',category:'Food',month:'2026-12',budgetId:'budget-1'})
  })
  it('uses canonical integer paise when showing an existing budget',()=>{
    const existing={...budget('Food','2026-12',90),limit:90,limitMinor:12345}
    expect(parseBudgetIntent([existing],'Set a food budget of ₹10,000 for December 2026','2026-12-06')).toMatchObject({status:'already-exists',limitMinor:12345})
  })
  it('does not consume a finance summary query',()=>{
    expect(parseBudgetIntent([],'budget status','2026-12-06')).toEqual({status:'not-budget'})
  })
  it('supports an ISO year-month',()=>{
    const r=parseBudgetIntent([],'Create a travel budget of Rs. 3000 for 2027-01','2026-12-06')
    expect(r.status).toBe('ready')
    if(r.status==='ready')expect(r.draft.month).toBe('2027-01')
  })
})

import { describe, expect, it } from 'vitest'
import { executeOmniLocalTool, omniLocalToolDeclaration, searchOptInLocalRecords } from './omni-ai-tools'
import type { RecordBase } from './db'

const record=(id:string,kind:RecordBase['kind'],title:string,extra:Record<string,unknown>={}):RecordBase=>({
 id,kind,title,date:'2026-12-06',createdAt:'2026-12-06T10:00:00.000Z',updatedAt:'2026-12-06T10:00:00.000Z',...extra
})

describe('OMNI opt-in local agent tools',()=>{
 it('declares only the categories the user selected',()=>{
  const schema=omniLocalToolDeclaration(['finance','nutrition'])
  expect(schema.functionDeclarations[0].parameters.properties.category.enum).toEqual(['finance','nutrition'])
 })
 it('searches only the selected category and returns a capped redacted summary',()=>{
  const records=[
   record('tx1','transaction','Lunch',{transactionType:'Expense',amount:150,category:'Food',paymentMethod:'UPI',accountId:'secret-account-id',notes:'private note'}),
   record('task1','task','Study',{status:'Not started'}),
  ]
  const results=searchOptInLocalRecords(records,'finance','Lunch')
  expect(results).toHaveLength(1)
  expect(results[0]).toMatchObject({type:'Expense',title:'Lunch',amount:150,category:'Food'})
  expect(results[0]).not.toHaveProperty('accountId')
  expect(results[0]).not.toHaveProperty('notes')
 })
 it('never returns records from a category that is not approved',()=>{
  const records=[record('t1','task','Study today'),record('tx1','transaction','Lunch expense')]
  expect(executeOmniLocalTool('search_local_records',{query:'Study',category:'productivity'},records,['finance'])).toMatchObject({ok:false})
 })
 it('searches user-approved memories only when memories are selected',()=>{
  const records=[
   record('m1','setting','jarvis-memory-item',{value:{text:'Prefers concise plans'}}),
   record('s1','setting','nutrition-ai-key',{value:{key:'do-not-expose'}}),
  ]
  const result=searchOptInLocalRecords(records,'memories','concise')
  expect(result).toEqual([{type:'approved memory',memory:'Prefers concise plans'}])
  expect(JSON.stringify(result)).not.toContain('do-not-expose')
 })
 it('rejects unknown tools, oversize queries and unknown categories',()=>{
  const records=[record('tx1','transaction','Lunch')]
  expect(executeOmniLocalTool('delete_records',{},records,['finance'])).toMatchObject({ok:false})
  expect(executeOmniLocalTool('search_local_records',{query:'x'.repeat(101),category:'finance'},records,['finance'])).toMatchObject({ok:false})
  expect(executeOmniLocalTool('search_local_records',{query:'Lunch',category:'memories'},records,['finance'])).toMatchObject({ok:false})
 })
 it('caps model-visible result count to five',()=>{
  const records=Array.from({length:12},(_,i)=>record('tx'+i,'transaction','Food expense '+i,{amount:i+1}))
  expect(searchOptInLocalRecords(records,'finance','Food',12)).toHaveLength(5)
 })
})

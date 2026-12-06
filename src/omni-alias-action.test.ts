import 'fake-indexeddb/auto'
import {afterEach,beforeEach,describe,expect,it} from 'vitest'
import {allRecords,db} from './db'
import {executeAliasAction} from './omni-alias-action'
import type {AliasDraft} from './omni-alias-intent'
const draft=(overrides:Partial<AliasDraft>={}):AliasDraft=>({alias:'main account',domain:'finance-account',targetId:'account-1',targetName:'HDFC Savings',sourceText:'Remember "main account" as an alias for "HDFC Savings"',...overrides})
describe('OMNI approved alias action',()=>{
  beforeEach(async()=>{await db.delete();await db.open();const now=new Date().toISOString();await db.records.add({id:'account-1',kind:'account',title:'HDFC Savings',createdAt:now,updatedAt:now})})
  afterEach(()=>{db.close()})
  it('does not save an alias without explicit approval',async()=>{
    const result=await executeAliasAction(draft(),false)
    expect(result).toMatchObject({ok:false,message:'This action requires explicit confirmation.'})
    expect(await allRecords('setting')).toHaveLength(0)
  })
  it('saves an approved alias and audit receipt atomically',async()=>{
    const result=await executeAliasAction(draft(),true)
    expect(result.ok).toBe(true)
    const settings=await allRecords('setting')
    expect(settings.filter(r=>r.title==='omni-alias')).toHaveLength(1)
    expect(settings.filter(r=>r.title==='jarvis-action-audit')).toMatchObject([expect.objectContaining({value:expect.objectContaining({operation:'preference_alias_create',confirmed:true})})])
  })
  it('refuses a mapping whose target no longer exists',async()=>{
    await db.records.delete('account-1')
    const result=await executeAliasAction(draft(),true)
    expect(result.ok).toBe(false)
    expect(await allRecords('setting')).toHaveLength(0)
  })
  it('does not create duplicate aliases for the same module and alias',async()=>{
    await executeAliasAction(draft(),true)
    const result=await executeAliasAction(draft({sourceText:'Please remember main account for HDFC Savings'}),true)
    expect(result.ok).toBe(false)
    expect(await allRecords('setting')).toHaveLength(2)
  })
})

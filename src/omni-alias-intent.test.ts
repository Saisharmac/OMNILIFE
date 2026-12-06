import {describe,expect,it} from 'vitest'
import type {RecordBase} from './db'
import {parseAliasIntent} from './omni-alias-intent'
const record=(id:string,kind:'account'|'food',title:string):RecordBase=>({id,kind,title,createdAt:'2026-12-01T00:00:00Z',updatedAt:'2026-12-01T00:00:00Z'})
describe('OMNI approved alias intent',()=>{
  it('prepares a finance-account alias only against an exact saved account',()=>{
    const r=parseAliasIntent([record('a1','account','HDFC Savings')],'Remember "main account" as an alias for "HDFC Savings"')
    expect(r).toMatchObject({status:'ready',draft:{alias:'main account',domain:'finance-account',targetId:'a1',targetName:'HDFC Savings'}})
  })
  it('prepares a Nutrition alias only against an exact saved food catalogue item',()=>{
    const r=parseAliasIntent([record('f1','food','Banana')],'Remember "yellow fruit" as an alias for "Banana"')
    expect(r).toMatchObject({status:'ready',draft:{domain:'nutrition-food',targetId:'f1'}})
  })
  it('does not offer archived food entries as alias targets',()=>{
    const archived={...record('f1','food','Banana'),active:false}
    expect(parseAliasIntent([archived],'Remember yellow fruit as an alias for Banana')).toMatchObject({status:'missing-target'})
  })
  it('does not guess when a target does not exist',()=>{
    expect(parseAliasIntent([],'Remember "main account" as an alias for "HDFC Savings"')).toMatchObject({status:'missing-target'})
  })
  it('asks for disambiguation if an account and food share a target name',()=>{
    expect(parseAliasIntent([record('a1','account','Cash'),record('f1','food','Cash')],'Remember "cash" as an alias for "Cash"')).toMatchObject({status:'ambiguous'})
  })
  it('recognizes an existing identical approved alias',()=>{
    const alias:RecordBase={id:'x1',kind:'setting',title:'omni-alias',value:{domain:'finance-account',alias:'main account',targetId:'a1',targetName:'HDFC Savings',active:true},createdAt:'2026-12-01T00:00:00Z',updatedAt:'2026-12-01T00:00:00Z'}
    expect(parseAliasIntent([record('a1','account','HDFC Savings'),alias],'Remember "main account" as an alias for "HDFC Savings"')).toMatchObject({status:'already-exists'})
  })
  it('refuses silently repointing an approved alias',()=>{
    const alias:RecordBase={id:'x1',kind:'setting',title:'omni-alias',value:{domain:'finance-account',alias:'main account',targetId:'a1',targetName:'HDFC Savings',active:true},createdAt:'2026-12-01T00:00:00Z',updatedAt:'2026-12-01T00:00:00Z'}
    expect(parseAliasIntent([record('a2','account','SBI Savings'),alias],'Remember "main account" as an alias for "SBI Savings"')).toMatchObject({status:'conflict',existingTarget:'HDFC Savings'})
  })
})

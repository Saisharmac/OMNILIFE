import {describe,expect,it} from 'vitest'
import {resolveFoodCapture} from './omni-food-capture'
import type {RecordBase} from './db'
const food=(title:string,serving:string):RecordBase=>({id:title,kind:'food',title,serving,calories:105,protein:1.3,carbs:27,fat:.4,fiber:2.6,sugar:14.4,createdAt:'2026-12-06T00:00:00Z',updatedAt:'2026-12-06T00:00:00Z'})
describe('OMNI food capture',()=>{
 it('creates a standard medium-banana proposal when the food catalogue is empty',()=>{
  const r=resolveFoodCapture([],'I ate 1 banana')
  expect(r.status).toBe('ready')
  if(r.status==='ready')expect(r).toMatchObject({source:'usda-reference',quantity:1,unit:'pieces',food:{title:'Banana',serving:'1 medium banana (118 g)'},macros:{calories:105,protein:1.3,carbs:27,fat:.4,fiber:3.1,sugar:14.4}})
 })
 it('supports number words for common food quantities',()=>{
  const r=resolveFoodCapture([],'I ate two bananas')
  expect(r.status).toBe('ready')
  if(r.status==='ready')expect(r).toMatchObject({source:'usda-reference',quantity:2,macros:{calories:210,protein:2.6,carbs:54,fat:.8,fiber:6.2,sugar:28.8}})
 })
 it('keeps a saved catalogue banana ahead of the default reference',()=>{
  const r=resolveFoodCapture([food('Banana','1 medium banana')],'I ate 1 banana')
  expect(r.status).toBe('ready')
  if(r.status==='ready')expect(r.source).toBe('catalogue')
 })
 it('scales saved banana nutrition values',()=>{const r=resolveFoodCapture([food('Banana','1 medium banana')],'I ate 2 bananas');expect(r.status).toBe('ready');if(r.status==='ready')expect(r.macros).toMatchObject({calories:210,protein:2.6,carbs:54,fat:.8})})
 it('treats a singular unquantified food as one saved serving',()=>{const r=resolveFoodCapture([food('Banana','1 medium banana')],'I ate banana');expect(r.status).toBe('ready');if(r.status==='ready'){expect(r.quantity).toBe(1);expect(r.macros.calories).toBe(105)}})
 it('asks for quantity when an unquantified plural is used',()=>expect(resolveFoodCapture([food('Banana','1 medium banana')],'I ate bananas')).toEqual({status:'quantity-ambiguous',foodName:'Banana'}))
 it('accepts a natural singular article',()=>expect(resolveFoodCapture([food('Banana','1 medium banana')],'I ate a banana')).toMatchObject({status:'ready',quantity:1}))
 it('does not treat missing nutrition fields as zero',()=>{const item=food('Banana','1 medium banana');delete item.fiber;expect(resolveFoodCapture([item],'I ate banana')).toMatchObject({status:'nutrition-incomplete',foodName:'Banana',missing:['fiber']})})
 it('resolves a user-approved food alias against the saved catalogue item',()=>{
  const alias:RecordBase={id:'alias-1',kind:'setting',title:'omni-alias',value:{alias:'yellow fruit',domain:'nutrition-food',targetId:'Banana',targetName:'Banana',active:true},createdAt:'2026-12-06T00:00:00Z',updatedAt:'2026-12-06T00:00:00Z'}
  const r=resolveFoodCapture([food('Banana','1 medium banana'),alias],'I ate yellow fruit')
  expect(r.status).toBe('ready')
  if(r.status==='ready')expect(r).toMatchObject({food:{title:'Banana'},quantity:1,macros:{calories:105}})
 })
 it('ignores aliases that point to a missing food record',()=>expect(resolveFoodCapture([{id:'alias-1',kind:'setting',title:'omni-alias',value:{alias:'yellow fruit',domain:'nutrition-food',targetId:'gone',active:true},createdAt:'2026-12-06T00:00:00Z',updatedAt:'2026-12-06T00:00:00Z'}],'I ate yellow fruit')).toEqual({status:'not-found'}))
 it('ignores an inactive approved food alias',()=>{
  const alias:RecordBase={id:'alias-1',kind:'setting',title:'omni-alias',value:{alias:'yellow fruit',domain:'nutrition-food',targetId:'Banana',active:false},createdAt:'2026-12-06T00:00:00Z',updatedAt:'2026-12-06T00:00:00Z'}
  expect(resolveFoodCapture([food('Banana','1 medium banana'),alias],'I ate yellow fruit')).toEqual({status:'not-found'})
 })
 it('uses a direct saved food name before an alias that shares the same phrase',()=>{
  const alias:RecordBase={id:'alias-1',kind:'setting',title:'omni-alias',value:{alias:'banana',domain:'nutrition-food',targetId:'Apple',active:true},createdAt:'2026-12-06T00:00:00Z',updatedAt:'2026-12-06T00:00:00Z'}
  const r=resolveFoodCapture([food('Banana','1 medium banana'),food('Apple','1 medium apple'),alias],'I ate banana')
  expect(r.status).toBe('ready')
  if(r.status==='ready')expect(r.food.title).toBe('Banana')
 })
 it('rejects gram-based descriptions even when they name banana',()=>expect(resolveFoodCapture([food('Banana','100 g banana')],'I ate banana')).toMatchObject({status:'serving-ambiguous'}))
 it('rejects catalogue servings that contain two bananas',()=>expect(resolveFoodCapture([food('Banana','2 medium bananas')],'I ate banana')).toMatchObject({status:'serving-ambiguous'}))
 it('rejects a cup measure when the command asks for a banana',()=>expect(resolveFoodCapture([food('Banana','1 cup mashed banana')],'I ate banana')).toMatchObject({status:'serving-ambiguous'}))
 it('accepts a one-piece countable catalogue serving',()=>expect(resolveFoodCapture([food('Banana','1 piece')],'I ate banana')).toMatchObject({status:'ready',quantity:1}))
 it('normalizes -o plural foods',()=>expect(resolveFoodCapture([food('Tomato','1 whole tomato')],'I ate 2 tomatoes')).toMatchObject({status:'ready',quantity:2}))
 it('asks for quantity on unquantified -o plurals',()=>expect(resolveFoodCapture([food('Tomato','1 whole tomato')],'I ate tomatoes')).toMatchObject({status:'quantity-ambiguous'}))
 it('rejects a smoothie serving as one whole banana',()=>expect(resolveFoodCapture([food('Banana','1 banana smoothie')],'I ate banana')).toMatchObject({status:'serving-ambiguous'}))
 it('refuses uncertain gram-based serving conversion',()=>expect(resolveFoodCapture([food('Banana','100 g')],'I ate 2 bananas')).toMatchObject({status:'serving-ambiguous'}))
 it('flags ambiguous catalogue matches',()=>expect(resolveFoodCapture([food('Banana','1 piece'),food('Banana large','1 piece')],'I ate 2 bananas')).toMatchObject({status:'ambiguous'}))
 it('does not fabricate nutrition for an unsupported food',()=>expect(resolveFoodCapture([],'I ate 2 dragonfruits')).toEqual({status:'not-found'}))
})

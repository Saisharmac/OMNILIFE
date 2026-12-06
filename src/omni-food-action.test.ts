import 'fake-indexeddb/auto'
import {afterEach,beforeEach,describe,expect,it} from 'vitest'
import {addRecord,allRecords,db} from './db'
import {executeFoodCapture,undoFoodCapture} from './omni-food-action'
import {resolveFoodCapture} from './omni-food-capture'
import type {RecordBase} from './db'

const food:RecordBase={id:'food-banana',kind:'food',title:'Banana',serving:'1 medium banana',calories:105,protein:1.3,carbs:27,fat:.4,fiber:2.6,sugar:14.4,createdAt:'2026-12-06T00:00:00Z',updatedAt:'2026-12-06T00:00:00Z'}
describe('OMNI instant food log action',()=>{
  beforeEach(async()=>{await db.delete();await db.open();await db.records.add(food)})
  afterEach(()=>{db.close()})
  it('saves a direct food statement without a second confirmation',async()=>{
    const resolved=resolveFoodCapture([food],'I ate banana')
    expect(resolved.status).toBe('ready')
    if(resolved.status!=='ready')return
    const result=await executeFoodCapture(resolved,'2026-12-06')
    expect(result.ok).toBe(true)
    const entries=await allRecords('foodEntry')
    const audits=(await allRecords('setting')).filter(item=>item.value?.operation==='nutrition_food_log_create')
    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({foodId:'food-banana',title:'Banana',quantity:1,calories:105,protein:1.3,source:'omni-approved-natural-language'})
    expect(audits).toHaveLength(1)
    expect(audits[0].value).toMatchObject({recordId:entries[0].id,confirmed:true,confirmationPolicy:'undo-window'})
  })
  it('creates a local reference food plus food entry from a banana command on an empty catalogue',async()=>{
    await db.records.delete('food-banana')
    const resolved=resolveFoodCapture(await allRecords(),'I ate 1 banana')
    expect(resolved.status).toBe('ready')
    if(resolved.status!=='ready')return
    expect(resolved.food.source).toBe('usda-reference')
    const result=await executeFoodCapture(resolved,'2026-12-06')
    expect(result.ok).toBe(true)
    const foods=await allRecords('food')
    const entries=await allRecords('foodEntry')
    const audits=(await allRecords('setting')).filter(item=>item.value?.operation==='nutrition_food_log_create')
    expect(foods).toHaveLength(1)
    expect(foods[0]).toMatchObject({title:'Banana',serving:'1 medium banana (118 g)',source:'usda-reference',referenceId:'FDC 173944',calories:105})
    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({title:'Banana',quantity:1,unit:'pieces',foodId:foods[0].id,calories:105,protein:1.3,carbs:27,fat:.4,fiber:3.1,sugar:14.4})
    expect(audits).toHaveLength(1)
    expect(audits[0].value).toMatchObject({recordId:entries[0].id,foodId:foods[0].id,confirmed:true,confirmationPolicy:'undo-window'})
    expect(result.undoToken).toBe(entries[0].id)
  })
  it('blocks an immediate repeat banana command after the reference has been saved',async()=>{
    await db.records.delete('food-banana')
    const resolved=resolveFoodCapture(await allRecords(),'I ate 1 banana')
    if(resolved.status!=='ready')throw new Error('Expected a ready banana reference')
    await executeFoodCapture(resolved,'2026-12-06')
    const second=resolveFoodCapture(await allRecords(),'I ate 1 banana')
    expect(second.status).toBe('ready')
    if(second.status!=='ready')return
    const result=await executeFoodCapture(second,'2026-12-06')
    expect(result.ok).toBe(false)
    expect(result.message).toContain('No duplicate was created')
    expect(await allRecords('foodEntry')).toHaveLength(1)
  })
  it('blocks an immediate duplicate command',async()=>{
    const resolved=resolveFoodCapture([food],'I ate banana')
    if(resolved.status!=='ready')throw new Error('Expected a ready food capture')
    await executeFoodCapture(resolved,'2026-12-06')
    const second=await executeFoodCapture(resolved,'2026-12-06')
    expect(second.ok).toBe(false)
    expect(second.message).toContain('No duplicate was created')
    expect(await allRecords('foodEntry')).toHaveLength(1)
  })
  it('rechecks the live catalogue before writing',async()=>{
    const resolved=resolveFoodCapture([food],'I ate banana')
    if(resolved.status!=='ready')throw new Error('Expected a ready food capture')
    await db.records.update('food-banana',{serving:'100 g'})
    const result=await executeFoodCapture(resolved,'2026-12-06')
    expect(result.ok).toBe(false)
    expect(result.message).toContain('catalogue changed')
    expect(await allRecords('foodEntry')).toHaveLength(0)
  })
  it('undoes a recent food entry and leaves the food catalogue intact',async()=>{
    const resolved=resolveFoodCapture([food],'I ate banana')
    if(resolved.status!=='ready')throw new Error('Expected a ready food capture')
    const created=await executeFoodCapture(resolved,'2026-12-06')
    expect(created.ok).toBe(true)
    if(!created.ok||!created.undoToken)throw new Error('Expected an undo token')
    const undone=await undoFoodCapture(created.undoToken,true)
    expect(undone.ok).toBe(true)
    expect(await allRecords('foodEntry')).toHaveLength(0)
    expect(await db.records.get('food-banana')).toMatchObject({kind:'food',title:'Banana'})
    expect((await allRecords('setting')).some(item=>item.value?.operation==='nutrition_food_log_undo')).toBe(true)
  })
  it('requires an explicit undo click and cannot undo arbitrary food entries',async()=>{
    const resolved=resolveFoodCapture([food],'I ate banana')
    if(resolved.status!=='ready')throw new Error('Expected a ready food capture')
    const created=await executeFoodCapture(resolved,'2026-12-06')
    if(!created.ok||!created.undoToken)throw new Error('Expected an undo token')
    expect(await undoFoodCapture(created.undoToken,false)).toMatchObject({ok:false,message:'This action requires explicit confirmation.'})
    const manual=await addRecord({kind:'foodEntry',title:'Apple',date:'2026-12-06',meal:'Other',quantity:1,unit:'pieces',source:'manual'})
    expect(await undoFoodCapture(manual.id,true)).toMatchObject({ok:false})
    expect(await allRecords('foodEntry')).toHaveLength(2)
  })
})

import {describe,expect,it} from 'vitest'
import {calculateRecoverySnapshot} from './domain-physiology'

describe('training recovery estimate',()=>{
 const now=new Date('2026-12-06T12:00:00.000Z')
 it('returns a calm baseline with no training sessions',()=>{
  const result=calculateRecoverySnapshot([],[],[],70,now)
  expect(result.acuteStress).toBe(0)
  expect(result.readiness).toBe(100)
  expect(result.sessionCount).toBe(0)
 })
 it('models training load and groups without claiming biomarker measurements',()=>{
  const sessions=[{createdAt:'2026-12-06T11:00:00.000Z',value:{trainingType:'Resistance',exercise:'Squat',muscleGroups:['Quads','Glutes'],sets:4,reps:8,weightKg:80,rpe:9,durationMinutes:55}}]
  const result=calculateRecoverySnapshot(sessions,[],[],70,now)
  expect(result.acuteStress).toBeGreaterThan(0)
  expect(result.muscleGroups.map(x=>x.name)).toContain('Quads')
  expect(result.mpsPhase).toContain('Early')
  expect(result.modelLabel).toContain('not a physiological measurement')
 })
 it('links logged food, water and creatine into support context',()=>{
  const foods=[{protein:50,carbs:80,calories:650},{drinkType:'Water',quantity:1000,unit:'ml'}]
  const supplements=[{value:{name:'Creatine monohydrate',completed:true}}]
  const result=calculateRecoverySnapshot([],foods,supplements,70,now)
  expect(result.protein).toBe(50)
  expect(result.waterMl).toBe(1000)
  expect(result.creatineLogged).toBe(true)
  expect(result.nutritionSupport).toBeGreaterThan(0)
 })
 it('uses optional self-reported sleep, soreness and energy in readiness without changing logged training data',()=>{
  const rested=calculateRecoverySnapshot([],[],[],70,now,{sleepHours:8,sleepQuality:5,soreness:0,energy:5})
  const tired=calculateRecoverySnapshot([],[],[],70,now,{sleepHours:4,sleepQuality:1,soreness:8,energy:1})
  expect(rested.readiness).toBeGreaterThan(tired.readiness)
  expect(rested.sleepScore).toBe(100)
  expect(tired.subjectiveRecovery).toBeLessThan(rested.subjectiveRecovery||0)
 })
 it('uses the most recent workout when reporting time since training',()=>{
  const sessions=[
   {createdAt:'2026-12-05T12:00:00.000Z',value:{trainingType:'Resistance',durationMinutes:45,rpe:7}},
   {createdAt:'2026-12-06T11:00:00.000Z',value:{trainingType:'Resistance',durationMinutes:30,rpe:6}},
   {createdAt:'2026-12-06T10:00:00.000Z',value:{trainingType:'Cardio',durationMinutes:30,rpe:5}},
  ]
  const result=calculateRecoverySnapshot(sessions,[],[],70,now)
  expect(result.resistanceHoursSince).toBe(1)
  expect(result.cardioHoursSince).toBe(2)
  expect(result.mpsPhase).toContain('Early')
 })
 it('clamps high stress and readiness outputs to display-safe bounds',()=>{
  const sessions=Array.from({length:8},(_,i)=>({createdAt:'2026-12-06T11:00:00.000Z',value:{trainingType:'Resistance',muscleGroups:['Back'],sets:30,reps:30,weightKg:250,rpe:10,durationMinutes:300}}))
  const result=calculateRecoverySnapshot(sessions,[],[],75,now)
  expect(result.acuteStress).toBeLessThanOrEqual(100)
  expect(result.readiness).toBeGreaterThanOrEqual(0)
  expect(result.readiness).toBeLessThanOrEqual(100)
 })
})

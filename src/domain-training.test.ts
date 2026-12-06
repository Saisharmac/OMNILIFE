import {describe,expect,it} from 'vitest'
import {calculateTrainingAnalytics} from './domain-training'

describe('training analytics',()=>{
 const now=new Date('2026-12-06T12:00:00')
 it('summarizes 28-day resistance volume and muscle group exposure',()=>{
  const data=[{date:'2026-12-06',value:{exercise:'Squat',trainingType:'Resistance',muscleGroups:['Quads','Glutes'],sets:3,reps:10,weightKg:50}},{date:'2026-12-05',value:{exercise:'Run',trainingType:'Cardio',muscleGroups:['Legs'],sets:0,reps:0,weightKg:0,durationMinutes:30}}]
  const result=calculateTrainingAnalytics(data,now)
  expect(result.sessions28d).toBe(2)
  expect(result.resistanceVolume28d).toBe(1500)
  expect(result.muscleExposure[0].sets).toBe(3)
 })
 it('compares consecutive seven-day resistance volume windows',()=>{
  const data=[{date:'2026-12-06',value:{exercise:'Squat',trainingType:'Resistance',sets:4,reps:8,weightKg:100}},{date:'2026-11-30',value:{exercise:'Squat',trainingType:'Resistance',sets:3,reps:8,weightKg:100}}]
  const result=calculateTrainingAnalytics(data,now)
  expect(result.currentWeekVolume).toBe(3200)
  expect(result.previousWeekVolume).toBe(2400)
  expect(result.volumeChange).toBe(33)
  expect(result.note).toContain('rising quickly')
 })
 it('returns no misleading percentage when prior week is empty',()=>{
  const result=calculateTrainingAnalytics([{date:'2026-12-06',value:{exercise:'Bike',trainingType:'Endurance',durationMinutes:45}}],now)
  expect(result.volumeChange).toBeNull()
 })
})

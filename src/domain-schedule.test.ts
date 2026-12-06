import { describe, expect, it } from 'vitest'
import { findScheduleConflicts } from './domain-schedule'

describe('JARVIS schedule conflict detection',()=>{
  it('detects overlap with a timed calendar event',()=>{
    const conflicts=findScheduleConflicts([{title:'Workout',date:'2026-12-07',time:'07:30',durationMinutes:60}],[{kind:'event',title:'Doctor appointment',date:'2026-12-07',start:'08:00',end:'09:00',allDay:'No'}])
    expect(conflicts).toEqual(['Workout overlaps Doctor appointment on 2026-12-07'])
  })
  it('detects overlap with a task using datetime-local fields',()=>{
    const conflicts=findScheduleConflicts([{title:'Study',date:'2026-12-07',time:'10:00',durationMinutes:60}],[{kind:'task',title:'Office work',date:'2026-12-07',start:'2026-12-07T10:30',end:'2026-12-07T11:30',status:'In progress'}])
    expect(conflicts).toHaveLength(1)
  })
  it('detects draft-to-draft overlap and ignores completed tasks and all-day events',()=>{
    const conflicts=findScheduleConflicts([{title:'Run',date:'2026-12-07',time:'06:00',durationMinutes:60},{title:'Gym',date:'2026-12-07',time:'06:30',durationMinutes:60}],[{kind:'task',title:'Finished task',date:'2026-12-07',time:'06:15',status:'Completed'},{kind:'event',title:'Holiday',date:'2026-12-07',allDay:'Yes'}])
    expect(conflicts).toEqual(['Run overlaps Gym on 2026-12-07'])
  })
  it('does not flag adjacent non-overlapping blocks',()=>{
    expect(findScheduleConflicts([{title:'Walk',date:'2026-12-07',time:'07:00',durationMinutes:30}],[{kind:'event',title:'Call',date:'2026-12-07',start:'07:30',end:'08:00'}])).toEqual([])
  })
})

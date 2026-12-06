import {describe,expect,it} from 'vitest'
import {parseJournalIntent} from './omni-journal-intent'
describe('OMNI journal intent',()=>{
 it('captures a two-hour study activity without inventing start/end times',()=>expect(parseJournalIntent('I studied for 2 hours','2026-12-06')).toEqual({title:'Studied',actual:'I studied for 2 hours',category:'Learning',durationMinutes:120,date:'2026-12-06'}))
 it('supports minute durations',()=>expect(parseJournalIntent('I worked on project for 45 minutes','2026-12-06')).toMatchObject({category:'Work',durationMinutes:45}))
 it('rejects missing or unreasonable durations',()=>{expect(parseJournalIntent('I studied today','2026-12-06')).toBeNull();expect(parseJournalIntent('I slept for 30 hours','2026-12-06')).toBeNull()})
})

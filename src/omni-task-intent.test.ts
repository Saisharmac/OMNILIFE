import { describe,expect,it } from 'vitest'
import { parseTaskIntent } from './omni-task-intent'
describe('OMNI task intent parser',()=>{
 const today='2026-12-06',tomorrow='2026-12-07'
 it('extracts title, medium priority, explicit ordinal date and 5 AM start',()=>expect(parseTaskIntent('Create a medium-priority task called Book list by 7th Dec 2026 as deadline starting at morning 5 am',today,tomorrow)).toEqual({title:'Book list',date:'2026-12-07',priority:'Medium',time:'05:00',durationMinutes:undefined}))
 it('parses ISO dates and 12-hour times',()=>expect(parseTaskIntent('Create task called Read book due 2026-12-10 at 7:30 pm high priority',today,tomorrow)).toMatchObject({title:'Read book',date:'2026-12-10',priority:'High',time:'19:30'}))
 it('uses the supplied default date when none is stated',()=>expect(parseTaskIntent('Create task called Plan week',today,tomorrow)).toMatchObject({title:'Plan week',date:tomorrow,priority:'Medium'}))
 it('rejects empty or title-less requests',()=>expect(parseTaskIntent('create task by 7 Dec 2026',today,tomorrow)).toBeNull())
 it('parses duration',()=>expect(parseTaskIntent('Create task called Read for 45 minutes tomorrow',today,tomorrow)).toMatchObject({title:'Read',durationMinutes:45,date:tomorrow}))
})

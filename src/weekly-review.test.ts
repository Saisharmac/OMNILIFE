import {describe,expect,it} from 'vitest'
import type {RecordBase} from './db'
import {durationMinutes,normalizeWeeklyReview,weeklyRange,weeklyReflectionProgress,weeklySummary} from './weekly-review'
const row=(id:string,kind:RecordBase['kind'],extra:Record<string,unknown>={}):RecordBase=>({id,kind,title:id,createdAt:'2026-12-01T00:00:00.000Z',updatedAt:'2026-12-01T00:00:00.000Z',...extra})
describe('weekly review aggregation',()=>{
 it('builds Monday-to-Sunday local week ranges',()=>{expect(weeklyRange('2026-12-06')).toMatchObject({start:'2026-11-30',end:'2026-12-06'});expect(weeklyRange('2026-12-01').days).toHaveLength(7)})
 it('calculates actual journal duration including overnight periods',()=>{expect(durationMinutes('09:30','11:00')).toBe(90);expect(durationMinutes('23:30','00:15')).toBe(45);expect(durationMinutes('invalid','12:00')).toBe(0)})
 it('aggregates dated tasks, events, journal time and habit logs inside the selected week',()=>{
  const rows=[row('done','task',{date:'2026-12-02',status:'Completed'}),row('open','task',{date:'2026-12-03',status:'Not started'}),row('old','task',{date:'2026-11-29',status:'Completed'}),row('event','event',{date:'2026-12-04'}),row('journal','journal',{date:'2026-12-04',actualStart:'10:00',actualEnd:'11:30'}),row('habit','setting',{title:'habit-definition',date:'2026-11-30',value:{name:'Read',createdOn:'2026-11-30',active:true}}),row('log','setting',{title:'habit-log-habit-2026-12-04',date:'2026-12-04',value:{habitId:'habit',date:'2026-12-04',completed:true}})]
  const summary=weeklySummary(rows,'2026-12-06')
  expect(summary.taskCount).toBe(2);expect(summary.completedCount).toBe(1);expect(summary.eventCount).toBe(1);expect(summary.focusMinutes).toBe(90);expect(summary.habitCheckIns).toBe(1);expect(summary.habitOpportunities).toBe(7)
 })
 it('normalizes partial reflections and tracks progress',()=>{expect(normalizeWeeklyReview({biggestWin:'Shipped'})).toMatchObject({biggestWin:'Shipped',challenge:'',lesson:'',nextWeekFocus:''});expect(weeklyReflectionProgress({biggestWin:'Win',challenge:'Friction'})).toBe(50)})
})

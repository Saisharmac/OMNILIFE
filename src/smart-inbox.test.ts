import { describe, expect, it } from 'vitest'
import type { RecordBase } from './db'
import { getSmartInbox, isOpenTask } from './smart-inbox'
const row=(id:string,kind:RecordBase['kind'],extra:Record<string,unknown>={}):RecordBase=>({id,kind,title:id,date:'2026-12-06',createdAt:'2026-12-01T00:00:00.000Z',updatedAt:'2026-12-01T00:00:00.000Z',...extra})
describe('Smart Inbox triage',()=>{
 it('separates overdue tasks from Inbox tasks and sorts priorities',()=>{
  const queue=getSmartInbox([row('old','task',{date:'2026-12-02',status:'Not started'}),row('urgent','task',{date:'2026-12-09',status:'Inbox',priority:'Urgent'}),row('low','task',{date:'2026-12-10',status:'Inbox',priority:'Low'}),row('done','task',{date:'2026-12-01',status:'Completed'})],'2026-12-06')
  expect(queue.overdueTasks.map(task=>task.id)).toEqual(['old'])
  expect(queue.inboxTasks.map(task=>task.id)).toEqual(['urgent','low'])
 })
 it('keeps deferred and cancelled tasks out of the overdue queue',()=>{
  expect(isOpenTask(row('deferred','task',{status:'Deferred'}))).toBe(false)
  expect(isOpenTask(row('cancelled','task',{status:'Cancelled'}))).toBe(false)
  expect(getSmartInbox([row('later','task',{date:'2026-12-01',status:'Deferred'})],'2026-12-06').overdueTasks).toEqual([])
 })
 it('excludes archived tasks and daily plan allocations from triage',()=>{
  const queue=getSmartInbox([
   row('archived','task',{status:'Inbox',archived:true}),
   row('allocation','task',{status:'Inbox',planAllocation:true,allocationType:'daily',planGroupId:'master'}),
   row('real-inbox','task',{status:'Inbox'}),
  ],'2026-12-06')
  expect(queue.inboxTasks.map(task=>task.id)).toEqual(['real-inbox'])
 })
 it('lists only unconverted Inbox and Exploring ideas',()=>{
  const queue=getSmartInbox([row('idea-inbox','idea',{status:'Inbox'}),row('idea-exploring','idea',{status:'Exploring'}),row('idea-done','idea',{status:'Completed'}),row('idea-linked','idea',{status:'Inbox',convertedTaskId:'task-1'})],'2026-12-06')
  expect(queue.ideas.map(idea=>idea.id).sort()).toEqual(['idea-exploring','idea-inbox'])
 })
 it('does not mutate source records while building the queue',()=>{
  const records=[row('task','task',{status:'Inbox'}),row('idea','idea',{status:'Exploring'})]
  const before=structuredClone(records)
  getSmartInbox(records,'2026-12-06')
  expect(records).toEqual(before)
 })
})

import { describe, expect, it } from 'vitest'
import { compareRecordsByMode } from './domain-sorting'

const rows = [
  { id: '3', kind: 'task', title: 'Alpha', date: '2026-12-10', start: '2026-12-09T10:00', priority: 'Low', status: 'Not started', createdAt: '2026-12-01', updatedAt: '2026-12-02' },
  { id: '2', kind: 'task', title: 'Beta', date: '2026-12-08', start: '2026-12-08T09:00', priority: 'High', status: 'In progress', createdAt: '2026-12-02', updatedAt: '2026-12-03' },
  { id: '1', kind: 'task', title: 'Gamma', date: '', start: '', priority: 'Urgent', status: 'Completed', createdAt: '2026-12-03', updatedAt: '2026-12-04' },
]
describe('record sorting', () => {
  it('sorts task defaults by explicit deadline then scheduled date and priority', () => {
    expect([...rows].sort((a,b)=>compareRecordsByMode(a,b,'recommended','tasks')).map(x=>x.id)).toEqual(['2','3','1'])
  })
  it('keeps missing dates last for both oldest and newest date sorting', () => {
    expect([...rows].sort((a,b)=>compareRecordsByMode(a,b,'date-oldest','tasks')).map(x=>x.id)).toEqual(['2','3','1'])
    expect([...rows].sort((a,b)=>compareRecordsByMode(a,b,'date-newest','tasks')).map(x=>x.id)).toEqual(['3','2','1'])
  })
  it('sorts priorities by defined urgency and uses stable title ties', () => {
    const items=[{id:'b',title:'Beta',priority:'High'},{id:'a',title:'Alpha',priority:'High'},{id:'c',title:'Gamma',priority:'Low'}]
    expect(items.sort((a,b)=>compareRecordsByMode(a,b,'priority','tasks')).map(x=>x.id)).toEqual(['a','b','c'])
  })
  it('sorts created dates and titles deterministically', () => {
    expect([...rows].sort((a,b)=>compareRecordsByMode(a,b,'oldest','tasks')).map(x=>x.id)).toEqual(['3','2','1'])
    expect([...rows].sort((a,b)=>compareRecordsByMode(a,b,'title','tasks')).map(x=>x.title)).toEqual(['Alpha','Beta','Gamma'])
  })
  it('does not mutate source records while comparing', () => {
    const before=JSON.stringify(rows)
    ;[...rows].sort((a,b)=>compareRecordsByMode(a,b,'recommended','tasks'))
    expect(JSON.stringify(rows)).toBe(before)
  })
})

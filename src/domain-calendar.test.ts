import { describe, expect, it } from 'vitest'
import { recurrenceDatesBetween, rebaseDateTime } from './domain-calendar'

describe('future recurring schedules',()=>{
  it('populates weekly Sunday occurrences for the next 90 days',()=>{
    expect(recurrenceDatesBetween('2026-12-06','Weekly','2026-12-07','2027-03-06',20,0)).toEqual([
      '2026-12-13','2026-12-20','2026-12-27','2027-01-03','2027-01-10','2027-01-17','2027-01-24','2027-01-31','2027-02-07','2027-02-14','2027-02-21','2027-02-28'
    ])
  })
  it('includes an occurrence due today when it is the next recurrence',()=>{
    expect(recurrenceDatesBetween('2026-11-29','Weekly','2026-12-06','2026-12-20',10,0)).toEqual(['2026-12-06','2026-12-13','2026-12-20'])
  })
  it('keeps daily occurrences inside the requested window',()=>{
    expect(recurrenceDatesBetween('2026-12-01','Daily','2026-12-05','2026-12-07')).toEqual(['2026-12-05','2026-12-06','2026-12-07'])
  })
  it('rebases scheduled datetime-local values without changing their wall-clock time',()=>{
    expect(rebaseDateTime('2026-12-06T11:00','2026-12-06','2026-12-13')).toBe('2026-12-13T11:00')
    expect(rebaseDateTime('2026-12-06T12:00','2026-12-06','2026-12-13')).toBe('2026-12-13T12:00')
  })
})

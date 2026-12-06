import { describe, expect, it } from 'vitest'
import { describeOmniSearchResults, getOmniHelp, searchOmniRecords } from './omni-guide-search'
import type { RecordBase } from './db'
const record=(kind:RecordBase['kind'],title:string,extra:Partial<RecordBase>={}):RecordBase=>({id:title,kind,title,createdAt:'2026-12-06T00:00:00.000Z',updatedAt:'2026-12-06T00:00:00.000Z',...extra})
describe('OMNI guide and local search',()=>{
 it('routes loan questions to Finance',()=>expect(getOmniHelp('How do I track a loan?','jarvis')).toContain('Finance tracks'))
 it('searches across modules and excludes settings',()=>{const results=searchOmniRecords([record('loan','Bike loan'),record('journal','Study loan options'),record('setting','Gemini API key')],'loan');expect(results.map(x=>x.title)).toEqual(['Bike loan','Study loan options'])})
 it('describes local results without inventing data',()=>expect(describeOmniSearchResults([record('task','Book list',{date:'2026-12-07'})])).toContain('Book list [task, 2026-12-07]'))
 it('returns an empty state',()=>expect(describeOmniSearchResults([])).toContain('could not find'))
})

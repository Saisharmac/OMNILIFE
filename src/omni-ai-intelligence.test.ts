import { describe, expect, it } from 'vitest'
import { buildOmniGeminiPrompt, describeOmniCapabilities, parseOmniGeminiResponse, rankOmniCapabilities } from './omni-ai-intelligence'

describe('OMNI adaptive intelligence',()=>{
  it('ranks finance capture for a UPI food expense',()=>{
    expect(rankOmniCapabilities('I spent 10rs on food from UPI Indus Bank')[0]?.id).toBe('finance-capture')
  })
  it('suggests food logging for a banana command',()=>{
    expect(rankOmniCapabilities('I ate 1 banana')[0]?.id).toBe('nutrition')
  })
  it('explains relevant capability examples instead of a generic unsupported-action response',()=>{
    expect(describeOmniCapabilities('how much did I spend this month')).toContain('Finance analysis')
    expect(describeOmniCapabilities('how much did I spend this month')).toContain('How much did I spend this month?')
  })
  it('builds a grounded prompt with privacy and action boundaries',()=>{
    const prompt=buildOmniGeminiPrompt({today:'2026-12-06',specialist:'Finance',context:{financeAggregate:{income:100,expenses:40}},userMessage:'Summarise my month'})
    expect(prompt).toContain('only categories the user explicitly selected')
    expect(prompt).toContain('cannot directly mutate OMNILIFE records')
    expect(prompt).toContain('"expenses":40')
    expect(prompt).not.toContain('OPTIONAL RECENT CONVERSATION: [{"role":"')
  })
  it('parses fenced JSON and safely falls back to plain text',()=>{
    expect(parseOmniGeminiResponse('```json\n{"reply":"Ready","proposedTasks":[]}\n```').reply).toBe('Ready')
    expect(parseOmniGeminiResponse('Plain answer').proposedTasks).toEqual([])
  })
})

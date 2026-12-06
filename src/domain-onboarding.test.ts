import { describe, expect, it } from 'vitest'
import { shouldShowOnboarding } from './domain-onboarding'

describe('first-run onboarding',()=>{
  it('shows for an empty installation and the default governance record',()=>{
    expect(shouldShowOnboarding([])).toBe(true)
    expect(shouldShowOnboarding([{kind:'setting',title:'ai-governance'}])).toBe(true)
  })
  it('does not interrupt an installation that already contains user data or preferences',()=>{
    expect(shouldShowOnboarding([{kind:'task',title:'First task'}])).toBe(false)
    expect(shouldShowOnboarding([{kind:'setting',title:'nutrition-targets'}])).toBe(false)
  })
  it('does not show after the user completes or skips the guide',()=>{
    expect(shouldShowOnboarding([{kind:'setting',title:'ai-governance'},{kind:'setting',title:'onboarding-complete'}])).toBe(false)
  })
})

import { describe, expect, it } from 'vitest'
import { popAppPage, pushAppPage } from './app-navigation'

describe('native-style in-app navigation', () => {
  it('records screen transitions without duplicate adjacent pages', () => {
    const stack = pushAppPage(['home'], 'finance')
    expect(pushAppPage(stack, 'finance')).toEqual(['home', 'finance'])
    expect(pushAppPage(stack, 'tasks')).toEqual(['home', 'finance', 'tasks'])
  })

  it('returns to the previous screen one step at a time', () => {
    const result = popAppPage(['home', 'finance', 'tasks'])
    expect(result).toEqual({ stack: ['home', 'finance'], page: 'finance', canGoBack: true })
  })

  it('never navigates outside the app from Home', () => {
    expect(popAppPage(['home'])).toEqual({ stack: ['home'], page: 'home', canGoBack: false })
  })

  it('bounds the in-app stack to avoid unbounded history growth', () => {
    let stack: ReturnType<typeof pushAppPage> = ['home']
    const pages = ['finance', 'calendar', 'tasks', 'nutrition', 'more'] as const
    for (let index = 0; index < 80; index++) stack = pushAppPage(stack, pages[index % pages.length])
    expect(stack.length).toBeLessThanOrEqual(32)
  })
})

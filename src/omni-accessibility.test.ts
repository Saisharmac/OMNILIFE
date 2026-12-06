import { describe, expect, it } from 'vitest'
import { isOmniOpenShortcut } from './omni-accessibility'

describe('OMNI accessibility shortcuts',()=>{
 it('opens OMNI with Alt+Shift+O',()=>{
  expect(isOmniOpenShortcut({key:'o',altKey:true,shiftKey:true,ctrlKey:false,metaKey:false})).toBe(true)
  expect(isOmniOpenShortcut({key:'O',altKey:true,shiftKey:true,ctrlKey:false,metaKey:false})).toBe(true)
 })
 it('does not capture browser or platform shortcuts',()=>{
  expect(isOmniOpenShortcut({key:'o',altKey:false,shiftKey:true,ctrlKey:false,metaKey:false})).toBe(false)
  expect(isOmniOpenShortcut({key:'o',altKey:true,shiftKey:false,ctrlKey:false,metaKey:false})).toBe(false)
  expect(isOmniOpenShortcut({key:'o',altKey:true,shiftKey:true,ctrlKey:true,metaKey:false})).toBe(false)
  expect(isOmniOpenShortcut({key:'o',altKey:true,shiftKey:true,ctrlKey:false,metaKey:true})).toBe(false)
 })
})

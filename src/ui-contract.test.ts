import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

const appText = readFileSync(new URL('./App.tsx', import.meta.url), 'utf8')
const stylesText = readFileSync(new URL('./styles.css', import.meta.url), 'utf8')
const mobileShellStyles = stylesText.slice(stylesText.indexOf('OMNILIFE MOBILE APP SHELL — v4'))
const source = ts.createSourceFile('App.tsx', appText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)

function attributeNames(node: ts.JsxOpeningElement): string[] {
  if (!ts.isJsxAttributes(node.attributes)) return []
  return node.attributes.properties.filter(ts.isJsxAttribute).map(attr => attr.name.getText(source))
}

function walk(node: ts.Node, visit: (node: ts.Node) => void) {
  visit(node)
  node.forEachChild(child => walk(child, visit))
}

describe('interactive UI contract', () => {
  it('wires every button to a click handler or a native form submit', () => {
    const missing: string[] = []
    walk(source, node => {
      if (!ts.isJsxOpeningElement(node) || node.tagName.getText(source) !== 'button') return
      const names = attributeNames(node)
      const submit = node.attributes.properties.some(prop =>
        ts.isJsxAttribute(prop) && prop.name.getText(source) === 'type' && prop.initializer?.getText(source).includes('submit')
      )
      if (!names.includes('onClick') && !submit) {
        const { line } = source.getLineAndCharacterOfPosition(node.getStart(source))
        missing.push('line ' + (line + 1))
      }
    })
    expect(missing, 'Buttons without actions: ' + missing.join(', ')).toEqual([])
  })

  it('wires editable form controls to change handlers', () => {
    const missing: string[] = []
    walk(source, node => {
      if (!ts.isJsxOpeningElement(node)) return
      const tag = node.tagName.getText(source)
      if (!['input', 'select', 'textarea'].includes(tag)) return
      const names = attributeNames(node)
      if (!names.includes('onChange')) {
        const { line } = source.getLineAndCharacterOfPosition(node.getStart(source))
        missing.push(tag + ' at line ' + (line + 1))
      }
    })
    expect(missing, 'Controls without change handlers: ' + missing.join(', ')).toEqual([])
  })
})


describe('mobile app shell and Android navigation contract', () => {
  it('keeps the application shell fixed and confines scrolling to the active screen', () => {
    expect(mobileShellStyles).toContain('position:fixed!important')
    expect(mobileShellStyles).toContain('overflow-y:auto!important')
    expect(mobileShellStyles).toContain('grid-template-columns:repeat(6,minmax(0,1fr))')
    expect(mobileShellStyles).toContain('env(safe-area-inset-bottom)')
  })

  it('intercepts OS/browser Back and restores in-app screens before Home', () => {
    expect(appText).toContain("window.addEventListener('popstate',onPopState)")
    expect(appText).toContain('window.history.pushState')
    expect(appText).toContain('backActionRef.current()')
    expect(appText).toContain("You're already at Home. OMNILIFE is still open.")
    expect((appText.match(/setPage\(/g) || []).length).toBe(2)
  })

  it('exposes the primary tabs as accessible navigation controls', () => {
    expect(appText).toContain('aria-label="Primary navigation"')
    expect(appText).toContain("aria-current={active?'page':undefined}")
  })
})


describe('OMNILIFE command center integration', () => {
  it('opens the command palette with Ctrl/Cmd+K and mounts it outside the scroll pane', () => {
    expect(appText).toContain("event.metaKey||event.ctrlKey")
    expect(appText).toContain('<CommandPalette open={searchOpen}')
    expect(stylesText).toContain('.command-backdrop{')
    expect(stylesText).toContain('max-height:86dvh')
  })
})


describe('OMNILIFE task board UI', () => {
  it('offers List and Board views and renders all workflow stages', () => {
    expect(appText).toContain("useState<'List'|'Board'>('List')")
    expect(appText).toContain("<TaskBoard tasks={visible.filter(r=>r.kind===")
    expect(stylesText).toContain('.task-board{')
    expect(stylesText).toContain('grid-auto-columns:minmax(78vw,1fr)')
  })
})


describe('OMNILIFE Smart Inbox UI',()=>{
 it('adds a dedicated inbox route and excludes it from the generic record list',()=>{
  expect(appText).toContain("inbox:'Smart Inbox'")
  expect(appText).toContain('<SmartInbox records={records}')
  expect(appText).toContain("page!=='inbox'")
  expect(appText).toContain("title:'Smart Inbox'")
  expect(stylesText).toContain('.smart-inbox{')
 })
})

describe('OMNILIFE weekly review UI',()=>{
 it('registers the weekly review page and mounts the local summary panel',()=>{
  expect(appText).toContain("weekly:'Weekly Review'")
  expect(appText).toContain('<WeeklyReviewPanel')
  expect(appText).toContain("page!=='weekly'")
  expect(appText).toContain("title:'Weekly Review'")
  expect(stylesText).toContain('.weekly-review{')
 })
})

import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

const appText = readFileSync(new URL('./App.tsx', import.meta.url), 'utf8')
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

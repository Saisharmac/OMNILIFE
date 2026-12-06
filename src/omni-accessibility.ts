export const omniOpenShortcutLabel = 'Alt + Shift + O'

export type OmniShortcutKeyEvent = Pick<KeyboardEvent,'key'|'altKey'|'shiftKey'|'ctrlKey'|'metaKey'>

export function isOmniOpenShortcut(event:OmniShortcutKeyEvent):boolean {
  return event.altKey&&event.shiftKey&&!event.ctrlKey&&!event.metaKey&&event.key.toLocaleLowerCase()==='o'
}

export type AppPage =
  | 'home'
  | 'finance'
  | 'calendar'
  | 'tasks'
  | 'ideas'
  | 'notes'
  | 'nutrition'
  | 'journal'
  | 'insights'
  | 'settings'
  | 'more'
  | 'review'
  | 'habits'
  | 'templates'
  | 'inbox'
  | 'weekly'
  | 'jarvis'

/** Append an in-app destination without creating duplicate adjacent history entries. */
export function pushAppPage(stack: AppPage[], destination: AppPage): AppPage[] {
  if (stack[stack.length - 1] === destination) return stack
  const next = [...stack, destination]
  return next.length > 32 ? next.slice(next.length - 32) : next
}

/** Move one screen back, never leaving the Home screen as the app root. */
export function popAppPage(stack: AppPage[]): { stack: AppPage[]; page: AppPage; canGoBack: boolean } {
  if (stack.length <= 1) {
    return { stack: [stack[0] || 'home'], page: stack[0] || 'home', canGoBack: false }
  }
  const next = stack.slice(0, -1)
  return { stack: next, page: next[next.length - 1] || 'home', canGoBack: true }
}

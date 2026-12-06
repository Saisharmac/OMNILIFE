import type { RecordBase } from './db'
import type { AppPage } from './app-navigation'

const pageHelp: Record<string, string> = {
  home: 'Home is your Command Center. Review priorities, events, nutrition, journal activity and recent records.',
  finance: 'Finance tracks accounts, income, expenses, transfers, investments, loans, savings goals and budgets. Add the relevant record type and provide its amount, account and date. OMNI must ask before creating or changing financial records.',
  calendar: 'Plan is your calendar workspace. Add events with a date, start/end time, location and recurrence. Timed tasks also appear in planning views.',
  tasks: 'Tasks supports due dates, scheduled start/end, priority, status, category, estimates, subtasks, checklists and recurrence.',
  ideas: 'Idea Vault stores ideas with descriptions, categories, tags, priority, status, links and next actions.',
  nutrition: 'Nutrition contains saved foods, food entries, meals, macro totals, supplements and training/recovery tools. Select a saved food and log a serving; never guess missing nutrition values.',
  journal: 'Hourly Journal records planned and actual activities, date, start/end times, category, status, focus and notes.',
  habits: 'Habits lets you define recurring behaviours and record daily check-ins.',
  settings: 'Settings contains AI provider configuration, privacy and backup controls, onboarding replay, voice preferences and notifications. The Gemini key is stored locally but is not encrypted by IndexedDB.',
  insights: 'Insights provides summaries and trends derived from records on this device. Estimates are not medical measurements.',
  jarvis: 'OMNI is the app assistant. Ask for help, search local records, or use supported commands. AI requests require configured Gemini access and consent.'
}
const kindPage: Partial<Record<RecordBase['kind'], AppPage>> = { account:'finance', transaction:'finance', investment:'finance', loan:'finance', goal:'finance', budget:'finance', task:'tasks', event:'calendar', idea:'ideas', food:'nutrition', foodEntry:'nutrition', journal:'journal' }
function searchable(record: RecordBase): string {
  return [record.title,record.date,record.category,record.description,record.notes,record.status,record.priority,record.transactionType,record.meal,record.actual,record.planned,record.location,record.institution,record.lender,record.paymentMethod,record.amount].filter(v=>v!==undefined&&v!==null).join(' ').toLocaleLowerCase()
}
export function getOmniHelp(query: string, currentPage: AppPage | string = 'home'): string {
  const q=query.toLocaleLowerCase()
  const route = /finance|loan|emi|account|budget|expense|income/.test(q)?'finance':/nutrition|food|meal|calorie|protein|supplement|workout|exercise|training/.test(q)?'nutrition':/journal|study time|time log/.test(q)?'journal':/calendar|event|appointment|schedule/.test(q)?'calendar':/habit/.test(q)?'habits':/idea/.test(q)?'ideas':/task|deadline|priority/.test(q)?'tasks':currentPage
  return 'For '+route+', here is how the app works: '+(pageHelp[route]||pageHelp.home)
}
export function searchOmniRecords(records: RecordBase[], query: string, limit = 6): RecordBase[] {
  const terms=query.toLocaleLowerCase().split(/[^a-z0-9]+/i).filter(term=>term.length>1)
  if(!terms.length)return []
  return records.filter(record=>record.kind!=='setting').map(record=>{
    const title=String(record.title||'').toLocaleLowerCase(), body=searchable(record)
    const score=terms.reduce((total,term)=>total+(title.includes(term)?4:body.includes(term)?1:0),0)
    return {record,score}
  }).filter(item=>item.score>0).sort((a,b)=>b.score-a.score||String(b.record.updatedAt).localeCompare(String(a.record.updatedAt))).slice(0,Math.max(1,limit)).map(item=>item.record)
}
export function describeOmniSearchResults(results: RecordBase[]): string {
  if(!results.length)return 'I could not find a matching saved record. Try a more specific name, category or date.'
  return 'I found '+results.length+' matching record(s): '+results.map(r=>r.title+' ['+r.kind+(r.date?', '+r.date:'')+']').join('; ')+'. These results came from your local records.'
}
export function pageForOmniRecord(record: RecordBase): AppPage | undefined { return kindPage[record.kind] }

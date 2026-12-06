import { useEffect, useMemo, useRef, useState } from 'react'
import { Activity, Bot, Check, Mic, MicOff, Send, ShieldCheck, Sparkles, Volume2, VolumeX } from 'lucide-react'
import type { RecordBase } from './db'
import type { AppPage } from './app-navigation'
import { addRecord, updateRecord, removeRecord, db } from './db'
import { deriveNutritionEnergy, knownNutritionValue } from './domain-nutrition'
import { calculateRecoverySnapshot } from './domain-physiology'
import { calculateTrainingAnalytics } from './domain-training'
import { budgetUsageMinor, eventOccursOnDate, summarizeFinance, taskOccursOnDate, toMinor } from './domain'
import { findScheduleConflicts } from './domain-schedule'
import { parseTaskIntent } from './omni-task-intent'
import { parseJournalIntent, type JournalIntent } from './omni-journal-intent'
import { resolveFoodCapture } from './omni-food-capture'
import { executeFoodCapture, undoFoodCapture } from './omni-food-action'
import { parseFinanceIntent, type FinanceTransactionDraft } from './omni-finance-intent'
import { executeFinanceAction } from './omni-finance-action'
import { parseBudgetIntent, type BudgetDraft } from './omni-budget-intent'
import { executeBudgetAction } from './omni-budget-action'
import { parseLoanIntent, type LoanDraft } from './omni-loan-intent'
import { executeLoanAction } from './omni-loan-action'
import { parseAliasIntent, type AliasDraft } from './omni-alias-intent'
import { executeAliasAction } from './omni-alias-action'
import { describeOmniSearchResults, getOmniHelp, pageForOmniRecord, searchOmniRecords } from './omni-guide-search'
import { omniOpenShortcutLabel } from './omni-accessibility'
import { buildOmniGeminiPrompt, describeOmniCapabilities, parseOmniGeminiResponse, rankOmniCapabilities } from './omni-ai-intelligence'
import { executeOmniLocalTool, omniLocalToolDeclaration, type OmniLocalSearchCategory } from './omni-ai-tools'

type Props = { records: RecordBase[]; currentPage?: AppPage; ready: boolean; onRefresh: () => Promise<void>; onNotice: (message: string) => void; onNavigate: (page: AppPage) => void }
type DraftTask = { title: string; date: string; priority: string; time?: string; durationMinutes?: number }
type NutritionDraft = { kind:'supplement'; supplementId:string; name:string; dose:number; unit:string } | { kind:'workout'; exercise:string; trainingType:string; muscleGroups:string[]; sets:number; reps:number; weightKg:number; rpe:number; durationMinutes:number } | { kind:'food'; foodId:string; name:string; quantity:number; unit:string; calories:number; protein:number; carbs:number; fat:number; fiber:number; sugar:number; sourceText:string }
type FinanceDraft = FinanceTransactionDraft
type FoodUndoReceipt = { recordId:string; name:string; quantity:number; calories:number; protein:number; loggedAt:string }
type SpeechRecognitionLike = { lang: string; interimResults: boolean; continuous: boolean; onresult: ((event: any) => void) | null; onerror: ((event: any) => void) | null; onend: (() => void) | null; start: () => void; stop: () => void; abort: () => void }

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
const tomorrow = () => { const d = new Date(); d.setDate(d.getDate()+1); return iso(d) }
const clean = (s: string) => s.trim().replace(/^(please |jarvis )/i,'').replace(/[.!?]+$/,'')
const localStyle: React.CSSProperties = { background:'linear-gradient(135deg,rgba(14,165,233,.12),rgba(99,102,241,.10))', border:'1px solid var(--line,#263244)', borderRadius:18, padding:18, marginBottom:14 }

export default function OmniCommandCentre({ records, currentPage = 'jarvis', ready, onRefresh, onNotice, onNavigate }: Props) {
  const [input,setInput]=useState('')
  const [listening,setListening]=useState(false)
  const [voiceSession,setVoiceSession]=useState(false)
  const [speaking,setSpeaking]=useState(false)
  const [voiceError,setVoiceError]=useState('')
  const [voiceLanguage,setVoiceLanguage]=useState('en-IN')
  const [voiceRate,setVoiceRate]=useState(1)
  const [voiceURI,setVoiceURI]=useState('')
  const [availableVoices,setAvailableVoices]=useState<SpeechSynthesisVoice[]>([])
  const [notificationPermission,setNotificationPermission]=useState(typeof Notification==='undefined'?'unsupported':Notification.permission)
  const [messages,setMessages]=useState<{role:'jarvis'|'you';text:string}[]>([{role:'jarvis',text:'I am online. We can plan tomorrow, review your commitments, or check in on today. What would you like to do?'}])
  const [draft,setDraft]=useState<DraftTask[]>([])
  const [draftSource,setDraftSource]=useState('local')
  const [lastActionAudit,setLastActionAudit]=useState<RecordBase|null>(null)
  const [checkIn,setCheckIn]=useState<RecordBase|null>(null)
  const [checkInAnswer,setCheckInAnswer]=useState('')
  const [aiConsent,setAiConsent]=useState(false)
  const [aiBusy,setAiBusy]=useState(false)
  const [includeMemory,setIncludeMemory]=useState(false)
  const [includeProductivity,setIncludeProductivity]=useState(false)
  const [includeFinance,setIncludeFinance]=useState(false)
  const [includeNutrition,setIncludeNutrition]=useState(false)
  const [includeConversation,setIncludeConversation]=useState(false)
  const [accessibilityLargeText,setAccessibilityLargeText]=useState(false)
  const [accessibilityHighContrast,setAccessibilityHighContrast]=useState(false)
  const [allowLocalLookup,setAllowLocalLookup]=useState(false)
  const approvedLookupCategories:OmniLocalSearchCategory[]=[...(includeProductivity?['productivity' as const]:[]),...(includeFinance?['finance' as const]:[]),...(includeNutrition?['nutrition' as const]:[]),...(includeMemory?['memories' as const]:[])]
  const [agentMode,setAgentMode]=useState('General')
  const [memoryInput,setMemoryInput]=useState('')
  const [memoryDraft,setMemoryDraft]=useState('')
  const [memoryEditId,setMemoryEditId]=useState('')
  const [nutritionDraft,setNutritionDraft]=useState<NutritionDraft|null>(null)
  const [foodUndoReceipt,setFoodUndoReceipt]=useState<FoodUndoReceipt|null>(null)
  const [journalDraft,setJournalDraft]=useState<JournalIntent|null>(null)
  const [financeDraft,setFinanceDraft]=useState<FinanceDraft|null>(null)
  const [budgetDraft,setBudgetDraft]=useState<BudgetDraft|null>(null)
  const [loanDraft,setLoanDraft]=useState<LoanDraft|null>(null)
  const [aliasDraft,setAliasDraft]=useState<AliasDraft|null>(null)
  const messageInputRef=useRef<HTMLInputElement|null>(null)
  const recognition=useRef<SpeechRecognitionLike|null>(null)
  const voiceSessionRef=useRef(false)
  const speakingRef=useRef(false)
  const restartTimer=useRef<number|undefined>(undefined)
  const sessionTimer=useRef<number|undefined>(undefined)
  const awaitingPlanDetails=useRef(false)
  const nextCheckAt=useRef(0)
  const active=useRef(true)
  const today=iso(new Date())
  const tomorrowTasks=useMemo(()=>records.filter(r=>r.kind==='task'&&taskOccursOnDate(r,tomorrow())&&!['Completed','Cancelled','Deferred'].includes(r.status||'')),[records])
  const tomorrowEvents=useMemo(()=>records.filter(r=>r.kind==='event'&&eventOccursOnDate(r,tomorrow())),[records])
  const openTasks=useMemo(()=>records.filter(r=>r.kind==='task'&&!['Completed','Cancelled','Deferred'].includes(r.status||'Not started')),[records])
  const habits=useMemo(()=>records.filter(r=>r.kind==='setting'&&r.title==='habit-definition'&&r.value?.active!==false),[records])
  const memoryItems=useMemo(()=>records.filter(r=>r.kind==='setting'&&r.title==='jarvis-memory-item').sort((a,b)=>String(b.value?.approvedAt||b.createdAt).localeCompare(String(a.value?.approvedAt||a.createdAt))),[records])
  const actionHistory=useMemo(()=>records.filter(r=>r.kind==='setting'&&r.title==='jarvis-action-audit').sort((a,b)=>String(b.value?.approvedAt||b.value?.deletedAt||b.createdAt).localeCompare(String(a.value?.approvedAt||a.value?.deletedAt||a.createdAt))).slice(0,15),[records])
  const approvedAliases=useMemo(()=>records.filter(r=>r.kind==='setting'&&r.title==='omni-alias'&&r.value?.active!==false),[records])
  const overdueCount=openTasks.filter(t=>t.date&&t.date<today).length
  const dueTodayCount=openTasks.filter(t=>t.date===today).length
  const eventTodayCount=records.filter(r=>r.kind==='event'&&r.date===today).length
  const pendingHabitCount=habits.filter(h=>!records.some(r=>r.kind==='setting'&&r.title===`habit-log-${h.id}-${today}`&&r.value?.completed)).length
  const scheduleConflicts=useMemo(()=>findScheduleConflicts(draft,records),[draft,records])
  const todayMeals=records.filter(r=>r.kind==='foodEntry'&&r.date===today)
  const todayCalories=todayMeals.reduce((s,r)=>s+Number(r.calories||0),0)
  const todayProtein=todayMeals.reduce((s,r)=>s+Number(r.protein||0),0)
  const todaySupplements=records.filter(r=>r.kind==='setting'&&(String(r.title||'').startsWith('supplement-log-')||String(r.title||'').startsWith('supplement-dose-'))&&r.date===today&&r.value?.completed)
  const supplementDefinitions=records.filter(r=>r.kind==='setting'&&r.title==='supplement-definition'&&r.value?.active!==false)
  const todayTraining=records.filter(r=>r.kind==='setting'&&r.title==='training-session'&&r.date===today)
  const todayCarbs=todayMeals.reduce((s,r)=>s+Number(r.carbs||0),0)
  const todayWater=todayMeals.reduce((s,r)=>s+(String(r.drinkType||'').toLowerCase()==='water'||/water/i.test(String(r.title||''))?Number(r.quantity||0)*(String(r.unit||'').toLowerCase()==='ml'?1:String(r.unit||'').toLowerCase()==='cup'?240:String(r.unit||'').toLowerCase()==='glass'?250:1):0),0)
  const fitnessProfile=records.find(r=>r.kind==='setting'&&r.title==='fitness-profile')?.value||{}
  const recoveryCheckin=records.filter(r=>r.kind==='setting'&&r.title==='recovery-checkin'&&r.date===today).sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)))[0]?.value
  const allTraining=records.filter(r=>r.kind==='setting'&&r.title==='training-session')
  const recoverySnapshot=calculateRecoverySnapshot(allTraining as any[],todayMeals as any[],todaySupplements as any[],Number(fitnessProfile.weight||0),new Date(),recoveryCheckin)
  const trainingAnalytics=calculateTrainingAnalytics(allTraining as any[])
  const supplementStatus=supplementDefinitions.length?`${todaySupplements.length} dose event(s) across ${new Set(todaySupplements.map(r=>r.value?.supplementId)).size} supplement(s) of ${supplementDefinitions.length} configured`:'no supplement list configured'
  const briefingText=`Today's OMNILIFE briefing. Productivity: ${overdueCount} overdue tasks, ${dueTodayCount} tasks due today, ${eventTodayCount} events and ${pendingHabitCount} habits awaiting check-in. Nutrition: ${Math.round(todayCalories)} kilocalories, ${Math.round(todayProtein)} grams protein and ${Math.round(todayCarbs)} grams carbohydrates logged. Hydration: ${Math.round(todayWater)} millilitres of water. Supplements: ${supplementStatus}. Training: ${todayTraining.length} workout entries today; ${trainingAnalytics.sessions28d} sessions in the last 28 days. Estimated readiness ${recoverySnapshot.readiness} out of 100 and acute training stress ${recoverySnapshot.acuteStress} out of 100. These recovery numbers are local training-load estimates, not measured biomarkers.`

  const briefingDismissed=records.some(r=>r.kind==='setting'&&r.title===`jarvis-briefing-dismissed-${today}`)
  const monthTransactions=records.filter(r=>r.kind==='transaction'&&String(r.date||'').slice(0,7)===today.slice(0,7))
  const monthIncome=monthTransactions.filter(r=>r.transactionType==='Income').reduce((s,r)=>s+Number(r.amount||0),0)
  const monthExpenses=monthTransactions.filter(r=>r.transactionType==='Expense').reduce((s,r)=>s+Number(r.amount||0),0)

  useEffect(()=>{active.current=true;return()=>{active.current=false;voiceSessionRef.current=false;if(restartTimer.current)window.clearTimeout(restartTimer.current);if(sessionTimer.current)window.clearTimeout(sessionTimer.current);recognition.current?.abort();if('speechSynthesis'in window)window.speechSynthesis.cancel()}},[])
  useEffect(()=>{setNotificationPermission(typeof Notification==='undefined'?'unsupported':Notification.permission)},[])
  useEffect(()=>{if(!('speechSynthesis'in window))return;const synth=window.speechSynthesis;const refresh=()=>setAvailableVoices(synth.getVoices());refresh();synth.addEventListener('voiceschanged',refresh);return()=>synth.removeEventListener('voiceschanged',refresh)},[])
  useEffect(()=>{if(!ready)return;const pref=records.find(r=>r.kind==='setting'&&r.title==='jarvis-preferences')?.value||{};setVoiceLanguage(String(pref.voiceLanguage||'en-IN'));setVoiceRate(Math.min(1.5,Math.max(0.7,Number(pref.voiceRate)||1)));setVoiceURI(String(pref.voiceURI||''));setAccessibilityLargeText(pref.accessibilityLargeText===true);setAccessibilityHighContrast(pref.accessibilityHighContrast===true)},[ready])
  useEffect(()=>{if(currentPage!=='jarvis')return;const timer=window.setTimeout(()=>messageInputRef.current?.focus({preventScroll:true}),80);return()=>window.clearTimeout(timer)},[currentPage])
  useEffect(()=>{if(!ready)return;const audit=records.filter(r=>r.kind==='setting'&&r.title==='jarvis-action-audit').sort((a,b)=>String(b.value?.approvedAt||b.createdAt).localeCompare(String(a.value?.approvedAt||a.createdAt)))[0];if(audit)setLastActionAudit(audit);const history=records.filter(r=>r.kind==='setting'&&r.title==='jarvis-message').sort((a,b)=>String(a.value?.createdAt||a.createdAt).localeCompare(String(b.value?.createdAt||b.createdAt))).slice(-30).map(r=>({role:r.value?.role==='you'?'you' as const:'jarvis' as const,text:String(r.value?.text||'')}));if(history.length)setMessages(history)},[ready])
  useEffect(()=>{
    let stopped=false
    const evaluate=async()=>{
      if(stopped||!ready||checkIn)return
      const pref=records.find(r=>r.kind==='setting'&&r.title==='jarvis-preferences')?.value||{}
      if(pref.paused||pref.proactiveEnabled===false||(pref.pausedUntil&&Date.now()<new Date(pref.pausedUntil).getTime()))return
      const hour=new Date().getHours()
      const start=Number(pref.windowStart??9),end=Number(pref.windowEnd??21)
      const insideWindow=start===end?false:start<end?hour>=start&&hour<end:hour>=start||hour<end
      if(!insideWindow)return
      const snooze=records.find(r=>r.kind==='setting'&&r.title==='jarvis-checkin-snooze')?.value?.until
      if(snooze&&Date.now()<new Date(snooze).getTime())return
      const planPromptKey=`jarvis-plan-prompt-${tomorrow()}`
      if(hour>=19&&hour<21&&!records.some(r=>r.kind==='setting'&&r.title===planPromptKey)){
        const now=new Date().toISOString()
        setCheckIn({id:planPromptKey,kind:'setting',title:'Prepare tomorrow’s plan',value:{planPrompt:true},createdAt:now,updatedAt:now} as RecordBase)
        void notifyCheckIn('Prepare tomorrow','OMNI is ready to plan tomorrow’s tasks, activities and habits.')
        await addRecord({kind:'setting',title:planPromptKey,date:today,value:{shownAt:now}})
        return
      }
      const key='jarvis-next-checkin'
      const saved=records.find(r=>r.kind==='setting'&&r.title===key)
      const due=Math.max(Number(saved?.value?.at||0),nextCheckAt.current)
      if(due&&Date.now()<due)return
      const shownToday=records.filter(r=>r.kind==='setting'&&r.title==='jarvis-checkin-shown'&&r.date===today).length
      if(shownToday>=Number(pref.maxCheckinsPerDay??6))return
      const taskOptions=openTasks.filter(t=>t.date===today||t.date===tomorrow()).slice(0,12).map(record=>({record,isHabit:false}))
      const habitOptions=habits.filter(h=>!records.some(r=>r.kind==='setting'&&r.title===`habit-log-${h.id}-${today}`&&r.value?.completed)).map(h=>({record:{id:h.id,kind:'setting',title:h.value.name||'Habit',value:{habitId:h.id},createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()} as RecordBase,isHabit:true}))
      const choices=[...taskOptions,...habitOptions]
      const selected=choices.length?choices[Math.floor(Math.random()*choices.length)]:null
      if(selected){
        const item=selected.record
        setCheckIn(item);setCheckInAnswer('')
        void notifyCheckIn('OMNI check-in',`Did you complete ${item.title}?`)
        await addRecord({kind:'setting',title:'jarvis-checkin-shown',date:today,value:{itemId:item.id,isHabit:selected.isHabit,shownAt:new Date().toISOString()}})
      }
      const minutes=Number(pref.minIntervalMinutes??75)+Math.floor(Math.random()*Math.max(1,Number(pref.randomRangeMinutes??75)))
      const next=Date.now()+minutes*60000
      nextCheckAt.current=next
      if(saved)await updateRecord(saved.id,{value:{at:next}})
      else await addRecord({kind:'setting',title:key,value:{at:next}})
    }
    void evaluate()
    const timer=window.setInterval(()=>void evaluate(),30000)
    const resume=()=>{if(document.visibilityState==='visible')void evaluate()}
    document.addEventListener('visibilitychange',resume)
    return()=>{stopped=true;window.clearInterval(timer);document.removeEventListener('visibilitychange',resume)}
  },[records,checkIn,today,openTasks,habits])

  useEffect(()=>{if(checkIn)onNotice(checkIn.value?.planPrompt?'OMNI is ready to plan tomorrow. Open the OMNI workspace.':`OMNI check-in: Did you complete “${checkIn.title}”? Open the OMNI workspace to respond.`)},[checkIn?.id])
  async function notifyCheckIn(title:string,body:string){
    const pref=records.find(r=>r.kind==='setting'&&r.title==='jarvis-preferences')?.value||{}
    if(!pref.notificationsEnabled||document.visibilityState==='visible'||typeof Notification==='undefined'||Notification.permission!=='granted')return
    try{
      if('serviceWorker'in navigator){const registration=await navigator.serviceWorker.ready;await registration.showNotification('OMNILIFE · OMNI',{body,tag:'omnilife-jarvis-checkin',data:{type:'OPEN_OMNI',title}})}
      else new Notification(title,{body,tag:'omnilife-jarvis-checkin'})
    }catch{onNotice('OMNI check-in is ready in the app. Notification delivery was unavailable.')}
  }
  async function enableNotifications(){
    if(typeof Notification==='undefined'){setNotificationPermission('unsupported');return}
    try{const permission=await Notification.requestPermission();setNotificationPermission(permission);await savePreference('notificationsEnabled',permission==='granted');onNotice(permission==='granted'?'OMNI notifications enabled.':'Notification permission was not granted.')}
    catch{setNotificationPermission('denied');onNotice('Could not request notification permission in this browser.')}
  }
  function queueVoiceListen(delay=650){
    if(!voiceSessionRef.current)return
    if(restartTimer.current)window.clearTimeout(restartTimer.current)
    restartTimer.current=window.setTimeout(()=>{if(voiceSessionRef.current&&!speakingRef.current)listen()},delay)
  }
  function say(text:string){
    if(!('speechSynthesis'in window)){setVoiceError('Speech playback is not supported in this browser.');queueVoiceListen(300);return}
    window.speechSynthesis.cancel()
    const utterance=new SpeechSynthesisUtterance(text)
    utterance.rate=voiceRate;utterance.pitch=1;utterance.lang=voiceLanguage
    const selectedVoice=availableVoices.find(v=>v.voiceURI===voiceURI)||availableVoices.find(v=>v.lang.toLowerCase()===voiceLanguage.toLowerCase())
    if(selectedVoice)utterance.voice=selectedVoice
    utterance.onstart=()=>{speakingRef.current=true;setSpeaking(true)}
    utterance.onend=()=>{speakingRef.current=false;setSpeaking(false);queueVoiceListen(450)}
    utterance.onerror=()=>{speakingRef.current=false;setSpeaking(false);queueVoiceListen(450)}
    window.speechSynthesis.speak(utterance)
  }
  function listen(){
    if(speakingRef.current)return
    const w=window as any
    const Speech=w.SpeechRecognition||w.webkitSpeechRecognition
    if(!Speech){setVoiceError('Voice input is unavailable here. Use the text command box; voice playback may still work.');if(voiceSessionRef.current)stopVoice();return}
    try{
      recognition.current?.abort()
      const instance=new Speech() as SpeechRecognitionLike
      instance.lang=voiceLanguage;instance.interimResults=false;instance.continuous=false
      instance.onresult=(event:any)=>{const transcript=String(event.results?.[0]?.[0]?.transcript||'').trim();if(transcript){setInput(transcript);setAiConsent(false);void handle(transcript)}}
      instance.onerror=(event:any)=>{setListening(false);setVoiceError(event.error==='not-allowed'?'Microphone permission was denied. Allow microphone access in browser site settings, then try again.':'Voice input stopped: '+(event.error||'unknown error'));if(event.error==='not-allowed')stopVoice()}
      instance.onend=()=>{setListening(false);if(voiceSessionRef.current&&!speakingRef.current)queueVoiceListen(900)}
      recognition.current=instance;setVoiceError('');setListening(true);instance.start()
    }catch{setListening(false);setVoiceError('Could not start the microphone. Check browser permission and try again.');if(voiceSessionRef.current)stopVoice()}
  }
  function startVoiceSession(){
    if(voiceSessionRef.current)return
    voiceSessionRef.current=true;setVoiceSession(true);setVoiceError('')
    if(sessionTimer.current)window.clearTimeout(sessionTimer.current)
    sessionTimer.current=window.setTimeout(()=>{stopVoice();onNotice('OMNI voice session ended automatically after five minutes.')},5*60*1000)
    listen()
  }
  function stopVoice(){
    voiceSessionRef.current=false;setVoiceSession(false)
    if(restartTimer.current)window.clearTimeout(restartTimer.current)
    if(sessionTimer.current)window.clearTimeout(sessionTimer.current)
    recognition.current?.abort();recognition.current=null;setListening(false)
    if('speechSynthesis'in window)window.speechSynthesis.cancel()
    speakingRef.current=false;setSpeaking(false)
  }
  async function persistMessage(role:'jarvis'|'you',text:string){
    setMessages(old=>[...old,{role,text}].slice(-30))
    await addRecord({kind:'setting',title:'jarvis-message',date:today,value:{role,text,createdAt:new Date().toISOString()}})
  }
  function parseTaskItem(raw:string):DraftTask{
    return parseTaskIntent(raw,today,tomorrow()) || {title:'',date:tomorrow(),priority:'Medium'}
  }
  function parseTasks(text:string):DraftTask[]{
    return text.split(/[,;\n]|\band then\b|\bthen\b|\balso\b/i).map(s=>clean(s).replace(/^and\s+/i,'')).filter(Boolean).map(parseTaskItem).filter(x=>x.title.length>1).slice(0,12)
  }
  async function handle(raw:string){
    const text=clean(raw);if(!text)return
    await persistMessage('you',text)
    const lower=text.toLowerCase()
    if(/^(?:search|find|look up|where did i log|show me my (?:records|entries|logs))\b/i.test(text)){
      const query=text.replace(/^(?:search|find|look up|where did i log|show me my (?:records|entries|logs))\s*/i,'').replace(/^(?:my )?(?:records|entries|logs)\s*/i,'').trim()
      const matches=searchOmniRecords(records,query)
      const response=describeOmniSearchResults(matches)
      if(matches.length===1){const destination=pageForOmniRecord(matches[0]);if(destination)onNavigate(destination)}
      await persistMessage('jarvis',response);say(response);return
    }
    if(/^(?:how do i|how can i|where can i|explain|help|what can you do)\b/i.test(text)){
      const response=getOmniHelp(text,currentPage)+' '+describeOmniCapabilities(text,currentPage)
      await persistMessage('jarvis',response);say(response);return
    }
    if(/daily briefing|brief me|morning briefing|evening briefing/i.test(lower)){
      await persistMessage('jarvis',briefingText);say(briefingText);return
    }
    if(/^(?:finance summary|monthly finance summary|how much did i spend|what did i spend|how much did i earn|what is my income|income this month|expenses this month|what are my loans|loan summary|how much do i owe|budget status|how are my budgets|show my account balances)/i.test(lower)){
      const accounts=records.filter(r=>r.kind==='account')
      const transactions=records.filter(r=>r.kind==='transaction')
      const investments=records.filter(r=>r.kind==='investment')
      const loans=records.filter(r=>r.kind==='loan')
      const budgets=records.filter(r=>r.kind==='budget'&&String(r.date||'').slice(0,7)===today.slice(0,7))
      const summary=summarizeFinance(accounts,transactions,investments,loans,today.slice(0,7))
      const money=(minor:number)=>'₹'+(minor/100).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})
      const outstanding=loans.reduce((total,loan)=>total+toMinor(loan.outstanding,loan.outstandingMinor),0)
      const emi=loans.reduce((total,loan)=>total+toMinor(loan.emi,loan.emiMinor),0)
      const accountLines=accounts.map(account=>account.title+': '+money(summary.accountBalances.get(account.id)||0))
      const budgetLines=budgets.map(budget=>{
        const used=budgetUsageMinor(budget,transactions),limit=toMinor(budget.limit,budget.limitMinor)
        return String(budget.category||budget.title)+': '+money(used)+' of '+money(limit)
      })
      const response='Local finance summary for '+today.slice(0,7)+'. Income: '+money(summary.monthIncomeMinor)+'. Expenses including transfer fees: '+money(summary.monthExpensesMinor)+'. Net cash flow: '+money(summary.monthIncomeMinor-summary.monthExpensesMinor)+'. Estimated net worth: '+money(summary.netWorthMinor)+'. Outstanding loans: '+money(outstanding)+' across '+loans.length+' loan(s); listed monthly EMI total: '+money(emi)+'. '+(accountLines.length?'Account balances: '+accountLines.join('; ')+'. ':'No accounts saved yet. ')+(budgetLines.length?'Current budgets: '+budgetLines.join('; ')+'.':'No budgets defined for this month.')+' Figures use only records saved on this device; they are not live bank balances.'
      await persistMessage('jarvis',response);say(response);return
    }

    if(/^(?:what is|how is|check|tell me).*?(?:recovery|construction|readiness|training stress)/i.test(lower)||/^(?:recovery status|construction status|readiness status)$/i.test(lower)){
      const sessions=records.filter(r=>r.kind==='setting'&&r.title==='training-session')
      const foods=records.filter(r=>r.kind==='foodEntry'&&r.date===today)
      const supplements=records.filter(r=>r.kind==='setting'&&String(r.title||'').startsWith('supplement-log-')&&r.date===today&&r.value?.completed)
      const profile=records.find(r=>r.kind==='setting'&&r.title==='fitness-profile')?.value||{}
      const wellness=records.filter(r=>r.kind==='setting'&&r.title==='recovery-checkin'&&r.date===today).sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)))[0]?.value
      const snapshot=calculateRecoverySnapshot(sessions as any[],foods as any[],supplements as any[],Number(profile.weight||0),new Date(),wellness)
      const response=`Your estimated readiness is ${snapshot.readiness} out of 100, with acute training stress ${snapshot.acuteStress} and recovery trend ${snapshot.recoveryProgress} percent. Logged nutrition today: protein ${snapshot.protein} grams, carbohydrates ${snapshot.carbs} grams and water ${snapshot.waterMl} millilitres. ${snapshot.mpsPhase}. These are training-load estimates, not measured biomarkers.`
      await persistMessage('jarvis',response);say(response);return
    }
    if(/^(?:what supplements|supplements logged|what have i taken)/i.test(lower)){
      const taken=records.filter(r=>r.kind==='setting'&&(String(r.title||'').startsWith('supplement-log-')||String(r.title||'').startsWith('supplement-dose-'))&&r.date===today&&r.value?.completed)
      const names=[...new Set(taken.map(x=>String(x.value?.name||'supplement')))]
      const response=taken.length?'Today you logged '+taken.length+' dose event(s): '+names.join(', ')+'.':'No supplements are logged today yet.'
      await persistMessage('jarvis',response);say(response);return
    }
    const aliasCapture=parseAliasIntent(records,text)
    if(aliasCapture.status==='ready'){
      setAliasDraft(aliasCapture.draft)
      const domainLabel=aliasCapture.draft.domain==='finance-account'?'Finance account':'Nutrition food'
      const response='I can remember "'+aliasCapture.draft.alias+'" as a '+domainLabel.toLowerCase()+' alias for "'+aliasCapture.draft.targetName+'". This mapping stays on this device. Review and approve it below; nothing is saved yet.'
      await persistMessage('jarvis',response);say(response);return
    }
    if(aliasCapture.status==='missing-target'){
      const response='I could not match "'+aliasCapture.alias+'" to one saved account or active Nutrition food item. Use the exact saved item name or add it first. Nothing was saved.'
      await persistMessage('jarvis',response);say(response);return
    }
    if(aliasCapture.status==='ambiguous'){
      const response='I found more than one saved item named for that target: '+aliasCapture.matches.join('; ')+'. Please use a more specific exact name. Nothing was saved.'
      await persistMessage('jarvis',response);say(response);return
    }
    if(aliasCapture.status==='already-exists'){
      const response='That alias already points to "'+aliasCapture.targetName+'" in that module.'
      await persistMessage('jarvis',response);say(response);return
    }
    if(aliasCapture.status==='conflict'){
      const response='The alias "'+aliasCapture.alias+'" already points to "'+aliasCapture.existingTarget+'" in that module. Remove the existing alias in Approved aliases before assigning it elsewhere. I did not change it.'
      await persistMessage('jarvis',response);say(response);return
    }
    const loanCapture=parseLoanIntent(records,text)
    if(loanCapture.status==='ready'){
      setLoanDraft(loanCapture.draft)
      const draft=loanCapture.draft
      const money=(value:number)=>'₹'+value.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})
      const response='I prepared a '+draft.title.toLowerCase()+' record. Original principal '+money(draft.principal)+', outstanding '+money(draft.outstanding)+', annual interest '+draft.interest+'%, EMI '+money(draft.emi)+'. '+(draft.lender?'Lender: '+draft.lender+'. ':'Lender not specified. ')+(draft.defaultedFrequency?'Payment frequency not stated; using Monthly. ':'Payment frequency: '+draft.frequency+'. ')+'Review and explicitly confirm before I save this local liability record.'
      await persistMessage('jarvis',response);say(response);return
    }
    if(loanCapture.status==='missing'){
      const response='I recognized a loan creation request, but I need: '+loanCapture.missing.join(', ')+'. Please provide those explicit terms; I will not estimate or invent them. Nothing has been saved.'
      await persistMessage('jarvis',response);say(response);return
    }
    if(loanCapture.status==='invalid'){
      const response='I cannot prepare this loan record: '+loanCapture.reason+' Nothing has been saved.'
      await persistMessage('jarvis',response);say(response);return
    }
    const budgetCapture=parseBudgetIntent(records,text,today)
    if(budgetCapture.status==='ready'){
      setBudgetDraft(budgetCapture.draft)
      const draft=budgetCapture.draft
      const when=draft.defaultedMonth?' for the current month ('+draft.month+')':' for '+draft.month
      const response='I prepared a monthly '+draft.category.toLowerCase()+' budget of ₹'+draft.limit.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})+when+'. Review and explicitly confirm before I save it in local Finance.'
      await persistMessage('jarvis',response);say(response);return
    }
    if(budgetCapture.status==='already-exists'){
      const response='A '+budgetCapture.category+' budget already exists for '+budgetCapture.month+'. I did not create a duplicate. Open Finance to review the existing budget.'
      onNavigate('finance');await persistMessage('jarvis',response);say(response);return
    }
    if(budgetCapture.status==='missing'){
      const response='I recognized a budget request, but I need: '+budgetCapture.missing.join(', ')+'. Please provide those details; nothing has been saved.'
      await persistMessage('jarvis',response);say(response);return
    }
    const financeCapture=parseFinanceIntent(records,text,today)
    if(financeCapture.status==='ready'){
      setFinanceDraft(financeCapture.draft)
      const draft=financeCapture.draft
      const response='I prepared '+(draft.transactionType==='Transfer'?'a ':'an ')+draft.transactionType.toLowerCase()+' proposal for '+draft.title+' · '+new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(draft.amount)+'. '+(draft.transactionType==='Transfer'?'From '+draft.accountName+' to '+draft.toAccountName+'.':'Account: '+draft.accountName+'.')+(draft.paymentMethod?' Payment method: '+draft.paymentMethod+'.':'')+' Category: '+draft.category+'. Date: '+draft.date+'. Review the details and explicitly confirm before I write the local Finance record.'
      await persistMessage('jarvis',response);say(response);return
    }
    if(financeCapture.status==='missing'){
      const choices=financeCapture.choices?.length?' Possible account matches: '+financeCapture.choices.join(', ')+'.':''
      const response='I recognized a possible '+financeCapture.transactionType.toLowerCase()+' transaction, but I need: '+financeCapture.missing.join(', ')+'. Please provide those details; nothing has been saved.'+choices
      await persistMessage('jarvis',response);say(response);return
    }
    if(/^(?:please\s+)?(?:log|record)\s+(?:a\s+)?(?:workout|exercise|training)\b/i.test(lower)){
      const rawDetails=text.replace(/^(?:please\s+)?(?:log|record)\s+(?:a\s+)?(?:workout|exercise|training)\s*/i,'')
      const sets=Number(rawDetails.match(/(\d+)\s*sets?/i)?.[1]||0),reps=Number(rawDetails.match(/(\d+)\s*reps?/i)?.[1]||0),weight=Number(rawDetails.match(/([\d.]+)\s*kg/i)?.[1]||0),rpe=Number(rawDetails.match(/rpe\s*(\d+)/i)?.[1]||7)
      const durationMatch=rawDetails.match(/(\d+)\s*(?:minutes?|mins?|hours?|hrs?)/i)
      const durationMinutes=durationMatch?Number(durationMatch[1])*(/hours?|hrs?/i.test(durationMatch[0])?60:1):30
      let exercise=rawDetails.replace(/\b\d+\s*sets?\b/ig,'').replace(/\b\d+\s*reps?\b/ig,'').replace(/\b[\d.]+\s*kg\b/ig,'').replace(/\brpe\s*\d+\b/ig,'').replace(/\b\d+\s*(?:minutes?|mins?|hours?|hrs?)\b/ig,'').replace(/[,;:]/g,' ').trim()
      exercise=clean(exercise)||'Workout session'
      const type=/run|walk|cycle|swim|row|elliptical|jog/i.test(exercise)?'Cardio':'Resistance'
      const groups=/squat|leg press|lunge/i.test(exercise)?['Quads','Glutes']: /bench|push.?up|chest press/i.test(exercise)?['Chest','Triceps']: /deadlift|row|pull.?up/i.test(exercise)?['Back','Posterior chain']:[]
      setNutritionDraft({kind:'workout',exercise,trainingType:type,muscleGroups:groups,sets,reps,weightKg:weight,rpe:Math.max(1,Math.min(10,rpe)),durationMinutes:Math.max(1,Math.min(1440,durationMinutes))})
      const response='I prepared a workout log for '+exercise+'. Review the detected sets, reps, load, effort and duration, then approve to save it locally.'
      await persistMessage('jarvis',response);say(response);return
    }
    if(/^(?:i\s+(?:ate|had|consumed)|ate|had|consumed)\s+|^(?:log|record|add)\s+\d/i.test(text)){
      const result=resolveFoodCapture(records,text)
      if(result.status==='ready'){
        const saved=await executeFoodCapture(result,today)
        if(!saved.ok){
          const response='I could not log '+result.food.title+': '+saved.message
          await persistMessage('jarvis',response);say(response);onNotice(saved.message);return
        }
        const recordId=saved.undoToken
        if(!recordId){
          const response='The food record was saved, but an undo receipt was not returned. Open Nutrition to verify the entry.'
          await persistMessage('jarvis',response);say(response);onNotice(response);await onRefresh();return
        }
        setNutritionDraft(null)
        setFoodUndoReceipt({recordId,name:result.food.title,quantity:result.quantity,calories:result.macros.calories,protein:result.macros.protein,loggedAt:new Date().toISOString()})
        await onRefresh()
        const sourceDescription=(result.food.source==='usda-reference'?'the standard medium-banana reference (118 g)':'your saved catalogue values')
        const response='Logged '+result.quantity+' '+(result.quantity===1?'piece':'pieces')+' of '+result.food.title+' in Nutrition using '+sourceDescription+' ('+result.macros.calories+' kcal, '+result.macros.protein+' g protein). You can undo this entry from the confirmation card for five minutes.'
        await persistMessage('jarvis',response);say(response);onNotice('Logged '+result.food.title+' in Nutrition.')
        return
      }
      if(result.status==='ambiguous'){const response='I found multiple matches: '+result.matches.join(', ')+'. Please specify which saved food you mean.';await persistMessage('jarvis',response);say(response);return}
      if(result.status==='quantity-ambiguous'){const response='I found '+result.foodName+' in your saved food catalogue. How many did you eat?';await persistMessage('jarvis',response);say(response);return}
      if(result.status==='nutrition-incomplete'){const response='Your saved '+result.foodName+' entry is missing reliable nutrition fields: '+result.missing.join(', ')+'. Complete those fields in Nutrition before logging; I will not fill them with guessed values.';await persistMessage('jarvis',response);say(response);return}
      if(result.status==='serving-ambiguous'){const response='The saved serving for '+result.foodName+' is '+result.serving+'. I cannot safely convert that to pieces. Update the serving basis or specify a matching serving.';await persistMessage('jarvis',response);say(response);return}
      if(!/^(?:i\\s+)?had\\s+/i.test(text)){const response='I could not find a matching saved food entry. Add or verify it in Nutrition first; I will not invent calories or macros.';await persistMessage('jarvis',response);say(response);return}
    }
    if(/^(?:please\s+)?(?:log|record|take)\s+(?:my\s+)?(?:supplement\s+)?/i.test(lower)){
      const query=lower.replace(/^(?:please\s+)?(?:log|record|take)\s+(?:my\s+)?(?:supplement\s+)?/i,'').trim()
      const definitions=records.filter(r=>r.kind==='setting'&&r.title==='supplement-definition'&&r.value?.active!==false)
      const found=definitions.find(r=>query.includes(String(r.value?.name||'').toLowerCase())||String(r.value?.name||'').toLowerCase().split(/\s+/).some((w:string)=>w.length>3&&query.includes(w)))
      if(found){
        const doseMatch=query.match(/([\d.]+)\s*(g|mg|mcg|tablet|capsule|scoop)/i)
        setNutritionDraft({kind:'supplement',supplementId:found.id,name:String(found.value.name),dose:doseMatch?Number(doseMatch[1]):Number(found.value.dose||1),unit:doseMatch?doseMatch[2]:String(found.value.unit||'serving')})
        const response='I found '+found.value.name+' in your local supplement library. Review the dose and approve the log; zero calories will not block it.'
        await persistMessage('jarvis',response);say(response);return
      }
      if(query){onNavigate('nutrition');const response='I could not find that supplement in your local library. Open Nutrition, add it under Supplements, then say “log '+query+'”.';await persistMessage('jarvis',response);say(response);return}
    }
    if(/\b(?:i\s+)?(?:studied|read|worked|exercised|trained|walked|ran|slept|practised|practiced)\b/i.test(text)){
      const parsed=parseJournalIntent(text,today)
      if(parsed){setJournalDraft(parsed);const response='I prepared a journal entry for '+parsed.title+' ('+parsed.durationMinutes+' minutes, '+parsed.category+'). Review and approve it to save. I will not invent a start or end time.';await persistMessage('jarvis',response);say(response);return}
    }
    if(awaitingPlanDetails.current){
      const list=parseTasks(text)
      if(list.length){awaitingPlanDetails.current=false;setDraft(list);setDraftSource('voice planning follow-up');const response='I captured '+list.length+' item(s) for tomorrow. Review the proposed tasks and approve when ready.';await persistMessage('jarvis',response);say(response);return}
      const response='I did not hear any clear items. Please say the activities, tasks and habits you want to include, separated by commas.';await persistMessage('jarvis',response);say(response);return
    }
    const navMatch=lower.match(/^(?:please\s+)?(?:open|go to|show me|switch to|take me to)\s+(?:my\s+|the\s+)?(.+?)$/i)
    if(navMatch){
      const destination=navMatch[1].replace(/\s+/g,' ').trim()
      const routes:Record<string,AppPage>={home:'home',dashboard:'home',finance:'finance',money:'finance',calendar:'calendar',plan:'calendar',schedule:'calendar',tasks:'tasks','task list':'tasks',ideas:'ideas','idea vault':'ideas',nutrition:'nutrition',food:'nutrition',journal:'journal',insights:'insights',reports:'insights',settings:'settings',more:'more',habits:'habits',templates:'templates',inbox:'inbox','weekly review':'weekly',weekly:'weekly',jarvis:'jarvis','command centre':'jarvis'}
      const destinationPage=routes[destination]
      if(destinationPage){onNavigate(destinationPage);const response='Opening '+destination+'.';await persistMessage('jarvis',response);say(response);return}
    }
    if(/plan tomorrow|tomorrow plan|prepare tomorrow|tomorrow's plan|what.*tomorrow/i.test(lower)){
      const list=parseTasks(text.replace(/plan tomorrow|tomorrow plan|prepare tomorrow|tomorrow's plan/ig,''))
      setDraft(list);setDraftSource('local planning');awaitingPlanDetails.current=list.length===0
      const habitNames=habits.map(h=>String(h.value?.name||'')).filter(Boolean)
      const commitmentSummary=[tomorrowTasks.length?`${tomorrowTasks.length} existing task(s): ${tomorrowTasks.slice(0,5).map(t=>t.title).join(', ')}`:'no existing tasks',tomorrowEvents.length?`${tomorrowEvents.length} calendar event(s): ${tomorrowEvents.slice(0,5).map(e=>e.title+(e.start?' at '+e.start:'')).join(', ')}`:'no calendar events',overdueCount?`${overdueCount} overdue task(s) need review`: 'no overdue tasks'].join('; ')
      const response=list.length?`I drafted ${list.length} item(s) for tomorrow. Review them below; nothing is saved until you approve. Existing commitments: ${commitmentSummary}. Your tracked habits: ${habitNames.length?habitNames.join(', '):'none yet'}.`:`Let's build tomorrow's plan. Existing commitments: ${commitmentSummary}. Tell me the work tasks, appointments, activities, workouts and habits to add. I will check timed overlaps and prepare a draft for your approval. Tracked habits: ${habitNames.length?habitNames.join(', '):'none yet'}.`
      await persistMessage('jarvis',response);say(response);return
    }
    if(/^(add|create) task\b/i.test(lower)){
      const segments=text.split(/\bthen\b/i).map(clean).filter(Boolean)
      const tasks=segments.map(segment=>parseTaskItem(segment.replace(/^(and )?(add|create) task\s*/i,''))).filter(item=>item.title.length>1).slice(0,12)
      if(tasks.length){setDraft(tasks);setDraftSource('local command chain');const response='I prepared '+tasks.length+' task proposal(s) from your command. Review the batch and approve before I save anything.';await persistMessage('jarvis',response);say(response);return}
    }
    if(/^remember( that)?\s+/i.test(text)){
      const memory=clean(text.replace(/^remember( that)?\s+/i,''))
      if(memory){setMemoryDraft(memory);const response='I can save that as a local OMNI memory. Review it and approve below; it will stay on this device.';await persistMessage('jarvis',response);say(response);return}
    }
    if(/what do you remember|search (my )?memory|find (my )?memory/i.test(lower)){
      const terms=lower.replace(/what do you remember( about)?|search (my )?memory|find (my )?memory/ig,'').trim().split(/\s+/).filter(x=>x.length>2)
      const matches=memoryItems.filter(m=>!terms.length||terms.some(t=>String(m.value?.text||'').toLowerCase().includes(t)))
      const response=matches.length?`I found ${matches.length} local memory item(s): ${matches.slice(0,5).map(m=>String(m.value?.text||'')).join('; ')}.`:'I could not find a matching saved memory.'
      await persistMessage('jarvis',response);say(response);return
    }
    if(/what.*(tasks|plan|schedule).*(today)|today.*(tasks|plan|schedule)/i.test(lower)){
      const list=openTasks.filter(t=>t.date===today)
      const response=list.length?`You have ${list.length} open task(s) for today: ${list.slice(0,5).map(t=>t.title).join('; ')}.`:'I do not see any open tasks dated today.'
      await persistMessage('jarvis',response);say(response);return
    }
    if(/what.*tomorrow|tomorrow.*(tasks|schedule)/i.test(lower)){
      const response=`Tomorrow: ${tomorrowTasks.length} open task(s) and ${tomorrowEvents.length} calendar event(s). ${tomorrowTasks.length? 'Tasks: '+tomorrowTasks.slice(0,6).map(t=>t.title).join('; ')+'. ':''}${tomorrowEvents.length?'Events: '+tomorrowEvents.slice(0,6).map(e=>e.title+(e.start?' at '+e.start:'')).join('; ')+'. ':''}${overdueCount?`You also have ${overdueCount} overdue task(s) to review. `:''}Say “plan tomorrow” to prepare a draft.`
      await persistMessage('jarvis',response);say(response);return
    }
    if(/help|what can you do/i.test(lower)){
      const response='I can open Finance, Tasks, Plan, Nutrition, Journal, Insights and other workspaces by voice. I can open workspaces, prepare tomorrow’s plan, log supplements and workouts after your approval, and report estimated recovery/readiness from your local logs.'
      await persistMessage('jarvis',response);say(response);return
    }
    const response='I could not match that exact sentence to a verified local action. '+describeOmniCapabilities(text,currentPage)+' You can also choose Ask Gemini for deeper reasoning; it will not change records by itself.'
    await persistMessage('jarvis',response);say(response)
  }
  async function send(){const text=input;setInput('');await handle(text)}
  async function askGemini(){
    const text=input.trim();if(!text||aiBusy)return
    if(!aiConsent){setVoiceError('Approve the one-message Gemini disclosure before sending.');return}
    const config=records.find(r=>r.kind==='setting'&&r.title==='nutrition-ai-key')?.value||{}
    const key=String(config.key||'').trim()
    if(!key){setVoiceError('No local Gemini key found. Add it in Settings → AI provider and integrations.');setAiConsent(false);return}
    const model=String(config.model||'gemini-2.5-flash')
    setInput('');setAiBusy(true);setVoiceError('')
    await persistMessage('you',text)
    try{
      const approvedContext:any={}
      if(includeMemory)approvedContext.memories=memoryItems.slice(0,5).map(m=>String(m.value?.text||'')).filter(Boolean)
      if(includeProductivity)approvedContext.productivity={openTasks:openTasks.length,overdueTasks:overdueCount,tasksDueToday:dueTodayCount,eventsToday:eventTodayCount,pendingHabits:pendingHabitCount}
      if(includeFinance){const month=today.slice(0,7);const tx=records.filter(r=>r.kind==='transaction'&&String(r.date||'').slice(0,7)===month);approvedContext.financeAggregate={month,income:tx.filter(r=>r.transactionType==='Income').reduce((s,r)=>s+Number(r.amount||0),0),expenses:tx.filter(r=>r.transactionType==='Expense').reduce((s,r)=>s+Number(r.amount||0),0),currency:'INR'}}
      if(includeNutrition){const meals=records.filter(r=>r.kind==='foodEntry'&&r.date===today);approvedContext.nutritionAggregate={date:today,loggedMeals:meals.length,calories:meals.reduce((s,r)=>s+Number(r.calories||0),0),proteinGrams:meals.reduce((s,r)=>s+Number(r.protein||0),0),carbsGrams:meals.reduce((s,r)=>s+Number(r.carbs||0),0),fatGrams:meals.reduce((s,r)=>s+Number(r.fat||0),0)}}
      const localLookupEnabled=allowLocalLookup&&approvedLookupCategories.length>0
      const prompt=buildOmniGeminiPrompt({today,specialist:agentMode,context:approvedContext,userMessage:text,recentConversation:includeConversation?messages.slice(-8):undefined})+(localLookupEnabled?'\\n\\nREAD-ONLY TOOL PERMISSION: You may call search_local_records only for these user-approved categories: '+approvedLookupCategories.join(', ')+'. The tool returns up to five redacted local summaries. Use results as evidence, cite the category in plain language, and never claim to have changed any record.':'\\n\\nNo local record search tool is available for this request. Do not claim to have searched local records.')
      const apiUrl='https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent'
      const contents:any[]=[{role:'user',parts:[{text:prompt}]}]
      const requestGemini=async(withTools:boolean)=>{
        const response=await fetch(apiUrl,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents,...(withTools?{tools:[omniLocalToolDeclaration(approvedLookupCategories)]}:{}),generationConfig:{temperature:0.3,maxOutputTokens:1400}})})
        const payload=await response.json()
        if(!response.ok)throw new Error(payload.error?.message||'Gemini request failed.')
        return payload
      }
      let payload=await requestGemini(localLookupEnabled)
      let raw=''
      let usedLocalLookup=false
      for(let turn=0;turn<3;turn++){
        const modelContent=payload.candidates?.[0]?.content
        const parts=Array.isArray(modelContent?.parts)?modelContent.parts:[]
        const calls=parts.filter((part:any)=>part?.functionCall?.name)
        if(!calls.length){raw=parts.map((part:any)=>part.text||'').join('\\n').trim();break}
        if(!localLookupEnabled)throw new Error('Gemini requested local access, but no local lookup permission was granted. Nothing was shared.')
        contents.push(modelContent)
        const functionResponses=calls.map((part:any,index:number)=>{
          const call=part.functionCall
          const result=turn<2&&index<4?executeOmniLocalTool(String(call.name||''),call.args,records,approvedLookupCategories):{ok:false,error:'The read-only lookup limit for this request has been reached.'}
          if(result.ok)usedLocalLookup=true
          return {functionResponse:{name:String(call.name||''),response:result}}
        })
        contents.push({role:'user',parts:functionResponses})
        payload=await requestGemini(turn<1)
      }
      if(!raw)throw new Error('Gemini did not return a final text response after the allowed local lookups.')
      const parsed=parseOmniGeminiResponse(raw)
      const answer=parsed.reply+(usedLocalLookup?' I used only the local categories you approved for this request.':'')
      const proposed=parsed.proposedTasks.map((item:any)=>({title:String(item?.title||'').trim(),date:/^\\d{4}-\\d{2}-\\d{2}$/.test(String(item?.date||''))?String(item.date):String(item?.date||'').toLowerCase()==='today'?today:tomorrow(),priority:['Low','Medium','High','Urgent'].includes(item?.priority)?item.priority:'Medium',time:/^\\d{2}:\\d{2}$/.test(String(item?.time||''))?String(item.time):undefined,durationMinutes:Number.isFinite(Number(item?.durationMinutes))?Math.min(480,Math.max(15,Number(item.durationMinutes))):undefined})).filter((item:DraftTask)=>item.title.length>1).slice(0,12)
      await persistMessage('jarvis',proposed.length?answer+' I prepared a task proposal below. Nothing will be saved until you approve it.':answer);say(answer)
    }catch(error){const message=error instanceof Error?error.message:'Gemini request failed.';setVoiceError(message);await persistMessage('jarvis','I could not reach Gemini: '+message)}
    finally{setAiBusy(false);setAiConsent(false)}
  }
  async function approveMemory(){
    const text=clean(memoryDraft);if(!text)return
    const approvedAt=new Date().toISOString()
    try{
      await db.transaction('rw',db.records,async()=>{
        if(memoryEditId){
          const existing=await db.records.get(memoryEditId)
          if(!existing||existing.kind!=='setting'||existing.title!=='jarvis-memory-item')throw new Error('That saved memory no longer exists. Refresh the memory list before editing.')
          await updateRecord(existing.id,{value:{...existing.value,text,source:'user-approved-edited',approvedAt}})
          await addRecord({kind:'setting',title:'jarvis-action-audit',date:today,value:{operation:'preference_memory_update',recordId:existing.id,sourceText:text,approvedAt,confirmed:true}})
        }else{
          const saved=await addRecord({kind:'setting',title:'jarvis-memory-item',date:today,value:{text,category:'personal',source:'user-approved',approvedAt}})
          await addRecord({kind:'setting',title:'jarvis-action-audit',date:today,value:{operation:'preference_memory_create',recordId:saved.id,sourceText:text,approvedAt,confirmed:true}})
        }
      })
    }catch(error){
      onNotice(error instanceof Error?error.message:'The local memory could not be saved.')
      return
    }
    setMemoryDraft('');setMemoryInput('');setMemoryEditId('')
    await onRefresh();onNotice(memoryEditId?'Local OMNI memory updated.':'OMNI saved a local memory on this device.')
  }
  async function editMemory(item:RecordBase){
    setMemoryEditId(item.id)
    setMemoryDraft(String(item.value?.text||''))
  }
  async function deleteMemory(item:RecordBase){
    if(!window.confirm('Delete this local OMNI memory?'))return
    let removed=false
    await db.transaction('rw',db.records,async()=>{
      const current=await db.records.get(item.id)
      if(!current||current.kind!=='setting'||current.title!=='jarvis-memory-item')return
      await removeRecord(current.id)
      await addRecord({kind:'setting',title:'jarvis-action-audit',date:today,value:{operation:'preference_memory_delete',recordId:current.id,sourceText:String(current.value?.text||''),deletedAt:new Date().toISOString(),confirmed:true}})
      removed=true
    })
    if(removed){
      if(memoryEditId===item.id){setMemoryDraft('');setMemoryEditId('')}
      await onRefresh();onNotice('Local OMNI memory deleted.')
    }
  }
  async function approveAliasAction(){
    if(!aliasDraft)return
    const result=await executeAliasAction(aliasDraft,true)
    if(!result.ok){
      onNotice(result.message)
      if(result.message.includes('already exists'))setAliasDraft(null)
      return
    }
    const saved=aliasDraft
    setAliasDraft(null)
    await onRefresh()
    const domainLabel=saved.domain==='finance-account'?'Finance':'Nutrition'
    const response='Confirmed. OMNI will recognize "'+saved.alias+'" as "'+saved.targetName+'" in '+domainLabel+'. You can remove this mapping in Approved aliases.'
    await persistMessage('jarvis',response);say(response);onNotice('Approved alias saved locally.')
  }
  async function deleteAlias(item:RecordBase){
    const alias=String(item.value?.alias||'')
    if(!window.confirm('Remove the approved alias "'+alias+'"? The saved account or food record will not be changed.'))return
    let removed=false
    await db.transaction('rw',db.records,async()=>{
      const current=await db.records.get(item.id)
      if(!current||current.kind!=='setting'||current.title!=='omni-alias')return
      await removeRecord(current.id)
      await addRecord({kind:'setting',title:'jarvis-action-audit',value:{
        operation:'preference_alias_delete',recordId:current.id,
        alias:String(current.value?.alias||''),domain:String(current.value?.domain||''),
        targetId:String(current.value?.targetId||''),deletedAt:new Date().toISOString(),
        confirmed:true,source:'user-requested'
      }})
      removed=true
    })
    if(removed){await onRefresh();onNotice('Approved alias removed. The original record is unchanged.')}
  }
  async function approveLoanAction(){
    if(!loanDraft)return
    const result=await executeLoanAction(loanDraft,true)
    if(!result.ok){
      onNotice(result.message)
      if(result.message.includes('No duplicate was created'))setLoanDraft(null)
      return
    }
    const saved=loanDraft
    setLoanDraft(null)
    await onRefresh()
    const amount='₹'+saved.outstanding.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})
    const response='Confirmed. I saved '+saved.title+' with '+amount+' outstanding in local Finance. This is a liability record only; no loan was applied for, disbursed or repaid.'
    await persistMessage('jarvis',response);say(response);onNotice(response)
  }
  async function approveBudgetAction(){
    if(!budgetDraft)return
    const result=await executeBudgetAction(budgetDraft,true)
    if(!result.ok){
      onNotice(result.message)
      if(result.message.includes('already exists')||result.message.includes('already saved'))setBudgetDraft(null)
      return
    }
    const saved=budgetDraft
    setBudgetDraft(null)
    await onRefresh()
    const amount='₹'+saved.limit.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})
    const response='Confirmed. I saved a '+saved.category+' monthly budget of '+amount+' for '+saved.month+' in local Finance. This is a tracking limit; it does not move or reserve money.'
    await persistMessage('jarvis',response);say(response);onNotice(response)
  }
  async function approveFinanceAction(){
    if(!financeDraft)return
    const result=await executeFinanceAction(financeDraft,true)
    if(!result.ok){
      onNotice(result.message)
      if(result.message.includes('No duplicate was created'))setFinanceDraft(null)
      return
    }
    const savedDraft=financeDraft
    setFinanceDraft(null)
    await onRefresh()
    const amount='₹'+savedDraft.amount.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})
    const response='Confirmed. I recorded the '+savedDraft.transactionType.toLowerCase()+' of '+amount+' in local Finance. '+(savedDraft.transactionType==='Transfer'?'This updates your OMNILIFE account ledger only; it does not move money between real bank accounts.':'No bank payment or deposit was initiated.')
    await persistMessage('jarvis',response);say(response);onNotice(response)
  }
  async function undoFoodLog(){
    if(!foodUndoReceipt)return
    const receipt=foodUndoReceipt
    const result=await undoFoodCapture(receipt.recordId,true)
    if(!result.ok){onNotice(result.message);return}
    setFoodUndoReceipt(null)
    await onRefresh()
    const response='Undone. I removed the recent '+receipt.name+' food entry from Nutrition. The saved food catalogue was not changed.'
    await persistMessage('jarvis',response);say(response);onNotice('Food log entry undone.')
  }
  async function approveNutritionAction(){
    if(!nutritionDraft)return
    let recordId=''
    let auditId=''
    let duplicate=false
    const approvedAt=new Date().toISOString()
    try{
      await db.transaction('rw',db.records,async()=>{
        if(nutritionDraft.kind==='supplement'){
          const recent=await db.records.where('kind').equals('setting').filter(r=>
            String(r.title||'').startsWith('supplement-dose-')&&
            r.value?.supplementId===nutritionDraft.supplementId&&
            Date.now()-new Date(r.value?.loggedAt||r.createdAt).getTime()<60000
          ).first()
          if(recent){duplicate=true;return}
          const now=new Date()
          const definition=await db.records.get(nutritionDraft.supplementId)
          const nutrition=definition?.value||{}
          const energy=deriveNutritionEnergy({calories:nutrition.calories,protein:nutrition.protein,carbs:nutrition.carbs,fat:nutrition.fat})
          const title=`supplement-dose-${today}-${nutritionDraft.supplementId}-${now.getTime()}`
          const saved=await addRecord({kind:'setting',title,date:today,value:{
            supplementId:nutritionDraft.supplementId,name:nutritionDraft.name,
            dose:nutritionDraft.dose,unit:nutritionDraft.unit,completed:true,
            calories:energy.calories,energySource:energy.source,
            protein:nutrition.protein??null,carbs:nutrition.carbs??null,fat:nutrition.fat??null,
            loggedAt:now.toISOString(),
            timeOfDay:`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`,
            source:'jarvis-approved'
          }})
          recordId=saved.id
          if(energy.calories!==null)await addRecord({kind:'foodEntry',title:nutritionDraft.name,foodId:nutritionDraft.supplementId,sourceFoodId:nutritionDraft.supplementId,meal:'Supplement',quantity:1,unit:nutritionDraft.unit,date:today,calories:energy.calories,energySource:energy.source,protein:knownNutritionValue(nutrition.protein),carbs:knownNutritionValue(nutrition.carbs),fat:knownNutritionValue(nutrition.fat),foodType:'supplement',supplementId:nutritionDraft.supplementId,nutritionIncomplete:nutrition.protein==null||nutrition.carbs==null||nutrition.fat==null,nutritionSource:energy.source==='label'?'supplement-label':'macro-derived'})
        }else if(nutritionDraft.kind==='workout'){
          const saved=await addRecord({kind:'setting',title:'training-session',date:today,value:{
            trainingType:nutritionDraft.trainingType,exercise:nutritionDraft.exercise,
            muscleGroups:nutritionDraft.muscleGroups,sets:nutritionDraft.sets,reps:nutritionDraft.reps,
            weightKg:nutritionDraft.weightKg,rpe:nutritionDraft.rpe,
            durationMinutes:nutritionDraft.durationMinutes,
            intensity:nutritionDraft.rpe>=9?'Very hard':nutritionDraft.rpe>=7?'Hard':'Moderate',
            loggedAt:approvedAt,source:'omni-approved'
          }})
          recordId=saved.id
        }else{
          const note='Captured by OMNI from: '+nutritionDraft.sourceText
          const recent=await db.records.where('kind').equals('foodEntry').filter(r=>
            r.foodId===nutritionDraft.foodId&&r.notes===note&&
            Date.now()-new Date(r.createdAt).getTime()<60000
          ).first()
          if(recent){duplicate=true;return}
          const saved=await addRecord({
            kind:'foodEntry',title:nutritionDraft.name,date:today,meal:'Other',
            quantity:nutritionDraft.quantity,unit:nutritionDraft.unit,foodId:nutritionDraft.foodId,
            calories:nutritionDraft.calories,protein:nutritionDraft.protein,
            carbs:nutritionDraft.carbs,fat:nutritionDraft.fat,
            fiber:nutritionDraft.fiber,sugar:nutritionDraft.sugar,
            notes:note,source:'omni-approved-natural-language'
          })
          recordId=saved.id
        }
        const audit=await addRecord({kind:'setting',title:'jarvis-action-audit',date:today,value:{
          operation:'nutrition_training_log',actionType:nutritionDraft.kind,recordId,
          ...(nutritionDraft.kind==='food'?{sourceText:nutritionDraft.sourceText}:{}),
          approvedAt
        }})
        auditId=audit.id
      })
      if(duplicate){
        onNotice(nutritionDraft.kind==='supplement'?'A dose for this supplement was just logged.':'This food sentence was already logged recently.')
        setNutritionDraft(null)
        return
      }
      const savedRecord=await db.records.get(recordId)
      const auditRecord=await db.records.get(auditId)
      const expectedKind=nutritionDraft.kind==='food'?'foodEntry':'setting'
      if(!savedRecord||savedRecord.kind!==expectedKind||!auditRecord||
        auditRecord.value?.recordId!==recordId||
        auditRecord.value?.operation!=='nutrition_training_log'){
        throw new Error('The saved record and action receipt could not both be verified.')
      }
    }catch(error){
      const detail=error instanceof Error?error.message:'Unknown storage error'
      onNotice('OMNI could not verify this save. Your proposal is still available; check the Nutrition log before retrying. '+detail)
      return
    }
    const name=nutritionDraft.kind==='supplement'?nutritionDraft.name:nutritionDraft.kind==='workout'?nutritionDraft.exercise:nutritionDraft.name
    const kind=nutritionDraft.kind
    setNutritionDraft(null)
    await onRefresh()
    const response='Approved. I saved '+name+' to your local '+(kind==='supplement'?'supplement log.':kind==='workout'?'training log.':'nutrition log.')
    await persistMessage('jarvis',response);say(response);onNotice(response)
  }
  async function approveJournalAction(){
    if(!journalDraft)return
    const saved=await addRecord({kind:'journal',title:journalDraft.title,date:journalDraft.date,actual:journalDraft.actual,category:journalDraft.category,durationMinutes:journalDraft.durationMinutes,status:'Completed as logged',notes:'Captured by OMNI from: '+journalDraft.actual,source:'omni-approved-natural-language'})
    await addRecord({kind:'setting',title:'jarvis-action-audit',date:today,value:{operation:'journal_entry_create',recordId:saved.id,sourceText:journalDraft.actual,approvedAt:new Date().toISOString()}})
    setJournalDraft(null);await onRefresh()
    const response='Approved. I saved '+journalDraft.title+' to Hourly Journal with '+journalDraft.durationMinutes+' minutes recorded.'
    await persistMessage('jarvis',response);say(response);onNotice(response)
  }
  async function approvePlan(){
    if(!draft.length||scheduleConflicts.length)return
    const created:string[]=[]
    const approvedAt=new Date().toISOString()
    let audit:RecordBase|null=null
    await db.transaction('rw',db.records,async()=>{
      for(const item of draft){const saved=await addRecord({kind:'task',title:item.title,date:item.date,time:item.time,durationMinutes:item.durationMinutes,status:'Not started',priority:item.priority,category:'Personal',source:'jarvis-approved-plan'});created.push(saved.id)}
      audit=await addRecord({kind:'setting',title:'jarvis-action-audit',date:today,value:{operation:'create_tasks',taskIds:created,titles:draft.map(x=>x.title),schedule:draft.map(x=>({title:x.title,date:x.date,time:x.time,durationMinutes:x.durationMinutes})),source:draftSource,approvedAt}})
    })
    if(audit)setLastActionAudit(audit);setDraft([]);await onRefresh()
    const response=`Approved. I created ${created.length} task(s) in your local task list. You can review or undo this batch below.`
    await persistMessage('jarvis',response);say(response);onNotice('OMNI saved your approved task proposal.')
  }
  async function undoLastAction(){
    const ids=lastActionAudit?.value?.taskIds
    if(!Array.isArray(ids)||!ids.length)return
    const candidates=records.filter(r=>ids.includes(r.id)&&r.kind==='task')
    const safe=candidates.filter(r=>(r.status||'Not started')==='Not started'&&r.updatedAt===r.createdAt)
    if(!safe.length){onNotice('Nothing can be safely undone: the proposed tasks have changed or are no longer present.');return}
    if(!window.confirm(`Undo the last OMNI batch by removing ${safe.length} unchanged task(s)?`))return
    await db.transaction('rw',db.records,async()=>{
      for(const item of safe)await removeRecord(item.id)
      await addRecord({kind:'setting',title:'jarvis-action-audit',date:today,value:{operation:'undo_create_tasks',taskIds:safe.map(x=>x.id),undoneAt:new Date().toISOString(),source:'user-approved-undo'}})
    })
    setLastActionAudit(null);await onRefresh();onNotice(`Undid ${safe.length} unchanged OMNI-created task(s).`)
  }
  async function answerCheckIn(answer:string){
    if(!checkIn)return
    if(checkIn.value?.planPrompt){setCheckIn(null);setInput('Plan tomorrow');await handle('Plan tomorrow');return}
    const isHabit=checkIn.kind==='setting'&&checkIn.value?.habitId
    if(answer==='Done'){
      if(isHabit){await addRecord({kind:'setting',title:`habit-log-${checkIn.id}-${today}`,date:today,value:{habitId:checkIn.id,date:today,completed:true,source:'jarvis-checkin'}})}
      else await updateRecord(checkIn.id,{status:'Completed',completedAt:new Date().toISOString()})
    }else if(answer==='Partly done'){
      await addRecord({kind:'setting',title:'jarvis-progress-note',date:today,value:{itemId:checkIn.id,note:'Partly completed',at:new Date().toISOString()}})
    }else if(answer==='Not done'){
      await addRecord({kind:'setting',title:'jarvis-progress-note',date:today,value:{itemId:checkIn.id,note:'Not completed; left open',at:new Date().toISOString()}})
    }
    await persistMessage('you',`Check-in response: ${answer} — ${checkIn.title}`)
    const response=answer==='Done'?'Good work. I have recorded that completion.':answer==='Partly done'?'Progress noted. You can finish it later.':'Understood. I left it open; we can reschedule it during your review.'
    await persistMessage('jarvis',response);say(response);setCheckIn(null);await onRefresh()
  }
  async function dismissCheckIn(){setCheckIn(null);await addRecord({kind:'setting',title:'jarvis-checkin-snooze',date:today,value:{until:new Date(Date.now()+45*60000).toISOString()}});await onRefresh();onNotice('OMNI check-in snoozed.')}
  async function savePreference(key:string,value:any){
    const old=records.find(r=>r.kind==='setting'&&r.title==='jarvis-preferences')
    const next={proactiveEnabled:true,windowStart:9,windowEnd:21,minIntervalMinutes:75,randomRangeMinutes:75,maxCheckinsPerDay:6,...old?.value,[key]:value}
    if(old)await updateRecord(old.id,{value:next});else await addRecord({kind:'setting',title:'jarvis-preferences',value:next})
    await onRefresh()
  }

  return <div className={'omni-assistant'+(accessibilityLargeText?' omni-large-text':'')+(accessibilityHighContrast?' omni-high-contrast':'')}>
    <a className="omni-skip-link" href="#omni-command-input">Skip to OMNI message box</a>
    <section style={localStyle}>
      <div style={{display:'flex',justifyContent:'space-between',gap:12,alignItems:'center',flexWrap:'wrap'}}>
        <div><div className="eyebrow cyan">OMNILIFE OMNI · PERSONAL INTELLIGENCE</div><h2 style={{margin:'5px 0'}}>OMNI <span style={{color:'#38bdf8'}}>ONLINE</span></h2><p className="muted-note" style={{margin:0}}>Voice-first command centre · local records · approval before changes</p></div>
        <div style={{display:'flex',gap:8,alignItems:'center'}}><span className="status"><span/>LOCAL</span><Bot size={30} color="#38bdf8"/></div>
      </div>
      <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:16}}>
        <button className={listening?'primary-btn':'secondary-btn'} onClick={listening?stopVoice:listen} disabled={voiceSession} aria-label={listening?'Stop listening':'Start voice input'} aria-pressed={listening}><Mic size={16}/>{listening?'Listening…':'Talk to OMNI'}</button>
        <button className={voiceSession?'primary-btn':'secondary-btn'} onClick={voiceSession?stopVoice:startVoiceSession} aria-label={voiceSession?'End voice session':'Start voice session'} aria-pressed={voiceSession}><Mic size={16}/>{voiceSession?'End voice session':'Start voice session'}</button>
        <button className="secondary-btn" onClick={()=>say('OMNI is ready. What would you like to accomplish?')} aria-label="Speak an OMNI greeting"><Volume2 size={16}/> Speak</button>
        <button className="secondary-btn" onClick={stopVoice} aria-label="Stop speech and voice input"><VolumeX size={16}/> Stop audio</button>
      </div>
      <div style={{display:'flex',gap:7,flexWrap:'wrap',marginTop:10}}><button className="secondary-btn" onClick={()=>onNavigate('tasks')}>Tasks</button><button className="secondary-btn" onClick={()=>onNavigate('calendar')}>Plan</button><button className="secondary-btn" onClick={()=>onNavigate('finance')}>Finance</button><button className="secondary-btn" onClick={()=>onNavigate('nutrition')}>Nutrition</button><button className="secondary-btn" onClick={()=>onNavigate('insights')}>Insights</button><button className="secondary-btn" onClick={()=>onNavigate('home')}>Home</button></div>
      {(listening||speaking||voiceSession)&&<p className="muted-note" aria-live="polite">{voiceSession?'● Voice session active — OMNI listens after each reply and stops after five minutes.':listening?'● Listening — speak now':'◖ Speaking — tap Stop audio to interrupt'}</p>}
      {voiceError&&<p role="alert" aria-live="assertive" className="muted-note">{voiceError}</p>}
    </section>
    <section className="panel">
      <div className="panel-title"><div><h3>Conversation</h3><p>Use voice or type naturally. Commands run locally unless you explicitly configure an AI request.</p></div></div>
      <div id="omni-conversation-log" role="log" aria-label="OMNI conversation history" aria-live="polite" aria-relevant="additions text" style={{display:'grid',gap:9,maxHeight:300,overflowY:'auto',padding:'4px 0'}}>
        {messages.map((m,i)=><div key={i} style={{justifySelf:m.role==='you'?'end':'start',maxWidth:'90%',padding:'10px 13px',borderRadius:14,background:m.role==='you'?'rgba(56,189,248,.13)':'var(--surface,#0b1220)',border:'1px solid var(--line,#263244)'}}><small style={{display:'block',color:'#38bdf8',marginBottom:3}}>{m.role==='you'?'YOU':'OMNI'}</small>{m.text}</div>)}
      </div>
      {aiBusy&&<p role="status" aria-live="polite" className="muted-note">OMNI is processing your Gemini request. No records will change without your approval.</p>}
      <div style={{display:'flex',gap:8,marginTop:14,flexWrap:'wrap'}}><input id="omni-command-input" ref={messageInputRef} aria-label="Message OMNI" aria-describedby="omni-command-help" value={input} onChange={e=>{setInput(e.target.value);setAiConsent(false)}} onKeyDown={e=>{if(e.key==='Enter')void send()}} placeholder="Say or type: plan tomorrow…" style={{flex:1,minWidth:0}}/><button className="primary-btn" onClick={()=>void send()} disabled={!input.trim()||aiBusy} aria-label="Send local command"><Send size={16}/> Local</button><button className="secondary-btn" onClick={()=>void askGemini()} disabled={!input.trim()||aiBusy} aria-label="Send this message to Gemini for reasoning"><Sparkles size={16}/>{aiBusy?'Thinking…':'Ask Gemini'}</button></div>
      <p id="omni-command-help" className="muted-note">Press Enter to send a local command. Tab and Shift+Tab move through controls; Enter or Space activates them.</p>
      <div role="group" style={{display:'flex',gap:7,flexWrap:'wrap',marginTop:10}} aria-label="Suggested OMNI commands"><span className="muted-note">Try a command:</span>{rankOmniCapabilities(input,currentPage,4).map(capability=><button key={capability.id} type="button" className="secondary-btn" aria-label={'Use example: '+capability.example} onClick={()=>{setInput(capability.example);setAiConsent(false)}}>{capability.label}</button>)}</div>
      <div className="setting-row"><div><b>OMNI specialist</b><small>Choose the lens for this reply.</small></div><select value={agentMode} onChange={e=>{setAgentMode(e.target.value);setAiConsent(false)}}><option>General</option><option>Productivity</option><option>Finance</option><option>Nutrition</option><option>Learning</option><option>Strategy</option></select></div>
      <div className="panel-title" style={{marginTop:12}}><div><h3>Optional local context</h3><p>All categories are off by default. Select only what you want OMNI to use for this one Gemini request.</p></div></div>

      <label style={{display:'flex',gap:8,alignItems:'flex-start',marginTop:8,fontSize:12,color:'var(--muted,#94a3b8)'}}><input type="checkbox" checked={includeMemory} onChange={e=>{setIncludeMemory(e.target.checked);setAiConsent(false)}}/>Include up to five saved local memories.</label>
      <label style={{display:'flex',gap:8,alignItems:'flex-start',marginTop:8,fontSize:12,color:'var(--muted,#94a3b8)'}}><input type="checkbox" checked={includeProductivity} onChange={e=>{setIncludeProductivity(e.target.checked);setAiConsent(false)}}/>Include productivity counts. Matching task/event details are shared only when the separate read-only local-search permission is enabled.</label>
      <label style={{display:'flex',gap:8,alignItems:'flex-start',marginTop:8,fontSize:12,color:'var(--muted,#94a3b8)'}}><input type="checkbox" checked={includeFinance} onChange={e=>{setIncludeFinance(e.target.checked);setAiConsent(false)}}/>Include current-month income and expense totals. Matching transaction summaries are shared only when the separate read-only local-search permission is enabled; account names and identifiers remain excluded.</label>
      <label style={{display:'flex',gap:8,alignItems:'flex-start',marginTop:8,fontSize:12,color:'var(--muted,#94a3b8)'}}><input type="checkbox" checked={includeNutrition} onChange={e=>{setIncludeNutrition(e.target.checked);setAiConsent(false)}}/>Include today's logged meal totals. Matching food entries are shared only when the separate read-only local-search permission is enabled.</label>
      <label style={{display:'flex',gap:8,alignItems:'flex-start',marginTop:12,fontSize:12,color:'var(--muted,#94a3b8)'}}><input type="checkbox" checked={allowLocalLookup} onChange={e=>{setAllowLocalLookup(e.target.checked);setAiConsent(false)}}/>Allow OMNI to search matching local records for this Gemini request. It can read only categories selected above, and only when I also approve sending this request.</label>
      {allowLocalLookup&&<p className="muted-note">Read-only agent tools: {approvedLookupCategories.length?approvedLookupCategories.join(', '):'Choose at least one approved category above'}. Up to five redacted results per lookup. No account IDs, private notes, API keys, settings, writes or payments are available to the model.</p>}
      <label style={{display:'flex',gap:8,alignItems:'flex-start',marginTop:8,fontSize:12,color:'var(--muted,#94a3b8)'}}><input type="checkbox" checked={includeConversation} onChange={e=>{setIncludeConversation(e.target.checked);setAiConsent(false)}}/>Include the last eight OMNI conversation messages. These may contain personal details.</label>
      {includeConversation&&<p className="muted-note">Preview: up to {Math.min(8,messages.length)} recent messages will accompany your request. Conversation history stays local unless you approve this option for Gemini.</p>}
      {includeProductivity&&<p className="muted-note">Preview: {openTasks.length} open tasks · {overdueCount} overdue · {dueTodayCount} due today · {eventTodayCount} events · {pendingHabitCount} pending habits.</p>}
      {includeFinance&&<p className="muted-note">Preview: current-month aggregate income ₹{monthIncome.toLocaleString('en-IN')} · expenses ₹{monthExpenses.toLocaleString('en-IN')}.</p>}
      {includeNutrition&&<p className="muted-note">Preview: today's {todayMeals.length} logged meals · {todayCalories} kcal · {todayProtein} g protein.</p>}
      <label style={{display:'flex',gap:8,alignItems:'flex-start',marginTop:12,fontSize:12,color:'var(--muted,#94a3b8)'}}><input type="checkbox" checked={aiConsent} onChange={e=>setAiConsent(e.target.checked)}/>I approve sending my message and the selected context categories above to Gemini for this request.</label>
      <p className="muted-note" style={{marginTop:6}}>Gemini key: {records.some(r=>r.kind==='setting'&&r.title==='nutrition-ai-key'&&String(r.value?.key||'').trim())?'configured locally':'not configured'} · AI requests are sent only when you tap Ask Gemini with this approval enabled.</p>
    </section>
    {aliasDraft&&<section className="panel" style={{borderColor:'#f59e0b'}}>
      <div className="panel-title"><div><div className="eyebrow" style={{color:'#fbbf24'}}>PREFERENCES · CONFIRMATION REQUIRED</div><h3>Proposed alias</h3><p>No preference has been saved yet.</p></div></div>
      <div className="compact-row"><div className="row-grow"><b>"{aliasDraft.alias}"</b><small>Maps to {aliasDraft.targetName}</small><small>Module · {aliasDraft.domain==='finance-account'?'Finance account':'Nutrition food'}</small><small>Source: {aliasDraft.sourceText}</small></div></div>
      <p className="muted-note">This alias is stored only on this device. It does not rename, edit or share the underlying record.</p>
      <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:10}}><button className="primary-btn" onClick={()=>void approveAliasAction()}><ShieldCheck size={15}/> Approve and remember</button><button className="secondary-btn" onClick={()=>setAliasDraft(null)}>Discard</button></div>
    </section>}
    {loanDraft&&<section className="panel" style={{borderColor:'#f59e0b'}}>
      <div className="panel-title"><div><div className="eyebrow" style={{color:'#fbbf24'}}>FINANCE · CONFIRMATION REQUIRED</div><h3>Proposed loan / liability</h3><p>No loan record has been written yet.</p></div></div>
      <div className="compact-row"><div className="row-grow"><b>{loanDraft.title}</b><small>Original principal · ₹{loanDraft.principal.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})}</small><small>Outstanding · ₹{loanDraft.outstanding.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})}</small><small>Annual interest · {loanDraft.interest}% · EMI · ₹{loanDraft.emi.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})}</small><small>Lender · {loanDraft.lender||'Not specified'} · Frequency · {loanDraft.frequency}{loanDraft.defaultedFrequency?' (defaulted)':''}</small><small>Source: {loanDraft.sourceText}</small></div></div>
      <p className="muted-note">This records a liability in OMNILIFE only. It does not apply for credit, contact a lender, move money or make repayments.</p>
      <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:10}}><button className="primary-btn" onClick={()=>void approveLoanAction()}><ShieldCheck size={15}/> Confirm and save</button><button className="secondary-btn" onClick={()=>setLoanDraft(null)}>Discard</button></div>
    </section>}
    {budgetDraft&&<section className="panel" style={{borderColor:'#f59e0b'}}>
      <div className="panel-title"><div><div className="eyebrow" style={{color:'#fbbf24'}}>FINANCE · CONFIRMATION REQUIRED</div><h3>Proposed monthly budget</h3><p>No budget record has been written yet.</p></div></div>
      <div className="compact-row"><div className="row-grow"><b>{budgetDraft.category} · ₹{budgetDraft.limit.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})}</b><small>Monthly limit · {budgetDraft.month}</small><small>{budgetDraft.defaultedMonth?'Month was not stated; using the current month.':'Month supplied in your command.'}</small><small>Source: {budgetDraft.sourceText}</small></div></div>
      <p className="muted-note">This sets a tracking limit in OMNILIFE only. It does not move, reserve or spend money.</p>
      <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:10}}><button className="primary-btn" onClick={()=>void approveBudgetAction()}><ShieldCheck size={15}/> Confirm and save</button><button className="secondary-btn" onClick={()=>setBudgetDraft(null)}>Discard</button></div>
    </section>}
    {financeDraft&&<section className="panel" style={{borderColor:'#f59e0b'}}>
      <div className="panel-title"><div><div className="eyebrow" style={{color:'#fbbf24'}}>FINANCE · CONFIRMATION REQUIRED</div><h3>Proposed {financeDraft.transactionType.toLowerCase()}</h3><p>No Finance record has been written yet.</p></div></div>
      <div className="compact-row"><div className="row-grow"><b>{financeDraft.title} · ₹{financeDraft.amount.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})}</b><small>{financeDraft.transactionType} · {financeDraft.date} · {financeDraft.category}</small>
      {financeDraft.paymentMethod&&<small>Payment method: {financeDraft.paymentMethod}</small>}<small>{financeDraft.transactionType==='Transfer'?'From: '+financeDraft.accountName+' → To: '+financeDraft.toAccountName:'Account: '+financeDraft.accountName}</small><small>Source: {financeDraft.sourceText}</small></div></div>
      {financeDraft.transactionType==='Transfer'&&<p className="muted-note">This is an internal OMNILIFE ledger entry only. It does not initiate a bank transfer or payment.</p>}
      {financeDraft.category==='Other'&&<p className="muted-note">No explicit category was recognized; the proposal uses the app’s existing “Other” category.</p>}
      <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:10}}><button className="primary-btn" onClick={()=>void approveFinanceAction()}><ShieldCheck size={15}/> Confirm and save</button><button className="secondary-btn" onClick={()=>setFinanceDraft(null)}>Discard</button></div>
    </section>}
    {journalDraft&&<section className="panel"><div className="panel-title"><div><h3>Proposed journal entry</h3><p>Review the captured activity. No start or end time has been assumed.</p></div></div><div className="compact-row"><div className="row-grow"><b>{journalDraft.title}</b><small>{journalDraft.date} · {journalDraft.category} · {journalDraft.durationMinutes} minutes</small><small>{journalDraft.actual}</small></div></div><div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:10}}><button className="primary-btn" onClick={()=>void approveJournalAction()}><ShieldCheck size={15}/> Approve and save</button><button className="secondary-btn" onClick={()=>setJournalDraft(null)}>Discard</button></div></section>}
    {foodUndoReceipt&&<section className="panel" style={{borderColor:'#22c55e'}}>
      <div className="panel-title"><div><div className="eyebrow" style={{color:'#22c55e'}}>NUTRITION · SAVED</div><h3>Food logged successfully</h3><p>This entry is in your local Nutrition diary.</p></div></div>
      <div className="compact-row"><div className="row-grow"><b>{foodUndoReceipt.quantity} {foodUndoReceipt.quantity===1?'piece':'pieces'} · {foodUndoReceipt.name}</b><small>{foodUndoReceipt.calories} kcal · {foodUndoReceipt.protein} g protein · Saved {new Date(foodUndoReceipt.loggedAt).toLocaleTimeString()}</small><small>Undo is available for five minutes. The saved food catalogue will not be changed.</small></div></div>
      <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:10}}><button className="secondary-btn" onClick={()=>onNavigate('nutrition')}>Open Nutrition</button><button className="secondary-btn" onClick={()=>void undoFoodLog()}>Undo food log</button><button className="icon-btn" aria-label="Dismiss food confirmation" onClick={()=>setFoodUndoReceipt(null)}>×</button></div>
    </section>}
    {nutritionDraft&&<section className="panel"><div className="panel-title"><div><h3>Proposed nutrition / training log</h3><p>Review this local action. Nothing is written until approval.</p></div></div>{nutritionDraft.kind==='supplement'?<div className="compact-row"><div className="row-grow"><b>{nutritionDraft.name}</b><small>{nutritionDraft.dose} {nutritionDraft.unit} · 0 kcal · supplement record</small></div></div>:nutritionDraft.kind==='workout'?<div className="compact-row"><div className="row-grow"><b>{nutritionDraft.exercise}</b><small>{nutritionDraft.trainingType} · {nutritionDraft.sets} sets × {nutritionDraft.reps} reps · {nutritionDraft.weightKg} kg · RPE {nutritionDraft.rpe} · {nutritionDraft.durationMinutes} min</small><small>Muscle groups: {nutritionDraft.muscleGroups.join(', ')||'Not inferred'}</small></div></div>:<div className="compact-row"><div className="row-grow"><b>{nutritionDraft.quantity} {nutritionDraft.unit} · {nutritionDraft.name}</b><small>{nutritionDraft.calories} kcal · {nutritionDraft.protein}g protein · {nutritionDraft.carbs}g carbs · {nutritionDraft.fat}g fat</small><small>Source: {nutritionDraft.sourceText}</small></div></div>}<div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:10}}><button className="primary-btn" onClick={()=>void approveNutritionAction()}><ShieldCheck size={15}/> Approve and save</button><button className="secondary-btn" onClick={()=>setNutritionDraft(null)}>Discard</button></div></section>}{draft.length>0&&<section className="panel"><div className="panel-title"><div><h3>Proposed tasks</h3><p>Source: {draftSource}. Review every item; nothing is saved until you approve.</p></div></div>{draft.map((d,i)=><div key={i} className="compact-row" style={{alignItems:'center',flexWrap:'wrap'}}><span className="tag">{d.priority}</span><div className="row-grow" style={{minWidth:150}}><b>{d.title}</b><small>{d.date} {d.time||'Unscheduled'} {d.time?'· '+(d.durationMinutes||60)+' min':''}</small></div><input aria-label={'Date for '+d.title} type="date" value={d.date} onChange={e=>setDraft(old=>old.map((item,n)=>n===i?{...item,date:e.target.value}:item))}/><input aria-label={'Time for '+d.title} type="time" value={d.time||''} onChange={e=>setDraft(old=>old.map((item,n)=>n===i?{...item,time:e.target.value||undefined,durationMinutes:e.target.value?(item.durationMinutes||60):undefined}:item))}/>{d.time&&<input aria-label={'Duration for '+d.title} type="number" min="15" max="480" value={d.durationMinutes||60} onChange={e=>setDraft(old=>old.map((item,n)=>n===i?{...item,durationMinutes:Math.min(480,Math.max(15,Number(e.target.value)||60))}:item))}/>}<button className="icon-btn" onClick={()=>setDraft(old=>old.filter((_,n)=>n!==i))} aria-label="Remove proposed task">×</button></div>)}{scheduleConflicts.length>0&&<p className="muted-note" role="alert">Schedule conflicts detected. Adjust the time blocks before approval: {scheduleConflicts.join('; ')}</p>}<div style={{display:'flex',gap:8,marginTop:12}}><button className="primary-btn" onClick={()=>void approvePlan()} disabled={scheduleConflicts.length>0}><ShieldCheck size={16}/> Approve and save plan</button><button className="secondary-btn" onClick={()=>setDraft([])}>Discard</button></div></section>}
    {!briefingDismissed&&<section className="panel" style={{borderColor:'#38bdf8'}}><div className="eyebrow cyan">DAILY INTELLIGENCE</div><h3 style={{margin:'6px 0'}}>Today's briefing</h3><p className="muted-note">{briefingText}</p><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button className="secondary-btn" onClick={()=>say(briefingText)}><Volume2 size={15}/> Speak briefing</button><button className="secondary-btn" onClick={()=>onNavigate('nutrition')}>Open Nutrition & Recovery</button><button className="secondary-btn" onClick={async()=>{await addRecord({kind:'setting',title:`jarvis-briefing-dismissed-${today}`,date:today,value:{dismissedAt:new Date().toISOString()}});await onRefresh()}}>Dismiss for today</button></div></section>}
    <section className="panel"><div className="panel-title"><div><h3>Local OMNI memory</h3><p>Review and manage preferences saved on this device. Nothing is stored until you approve it.</p></div></div><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><input aria-label="New local memory" value={memoryInput} onChange={e=>setMemoryInput(e.target.value)} placeholder="Remember that…" style={{flex:1,minWidth:0}}/><button className="secondary-btn" disabled={!memoryInput.trim()} onClick={()=>{setMemoryEditId('');setMemoryDraft(clean(memoryInput))}}>Review memory</button></div>{memoryDraft&&<div style={{marginTop:12,padding:12,border:'1px solid var(--line,#263244)',borderRadius:12}}><b>{memoryEditId?'Review memory changes':'Proposed memory'}</b><p>{memoryDraft}</p><div style={{display:'flex',gap:8}}><button className="primary-btn" onClick={()=>void approveMemory()}>{memoryEditId?'Save changes':'Approve and remember'}</button><button className="secondary-btn" onClick={()=>{setMemoryDraft('');setMemoryEditId('')}}>Discard</button></div></div>}<div style={{display:'grid',gap:8,marginTop:12}}>{memoryItems.map(item=><div key={item.id} className="compact-row"><div className="row-grow"><b>{String(item.value?.text||'')}</b><small>Saved {new Date(item.value?.approvedAt||item.createdAt).toLocaleDateString()}</small></div><button className="secondary-btn" onClick={()=>void editMemory(item)}>Edit</button><button className="icon-btn" aria-label="Delete memory" onClick={()=>void deleteMemory(item)}>×</button></div>)}{!memoryItems.length&&<p className="muted-note">No saved memories yet. Add one above or say “Remember that…”.</p>}</div></section>
    <section className="panel"><div className="panel-title"><div><h3>Approved aliases</h3><p>Local shortcuts OMNI is allowed to use. Remove a mapping any time without changing its saved account or food record.</p></div></div><div style={{display:'grid',gap:8}}>{approvedAliases.map(item=><div key={item.id} className="compact-row"><div className="row-grow"><b>"{String(item.value?.alias||'')}" → {String(item.value?.targetName||'')}</b><small>{item.value?.domain==='finance-account'?'Finance account':'Nutrition food'} · Approved {new Date(item.value?.approvedAt||item.createdAt).toLocaleDateString()}</small></div><button className="icon-btn" aria-label={'Remove alias '+String(item.value?.alias||'')} title="Remove alias" onClick={()=>void deleteAlias(item)}>×</button></div>)}{!approvedAliases.length&&<p className="muted-note">No approved aliases yet. Say “Remember ‘main account’ as an alias for ‘HDFC Savings’” to prepare one for approval.</p>}</div></section>
    <section className="panel"><div className="panel-title"><div><h3>OMNI action history</h3><p>Recent local actions and preference changes. This is a read-only audit view; opening a workspace does not repeat an action.</p></div></div><div style={{display:'grid',gap:9}}>{actionHistory.map(item=>{
      const operation=String(item.value?.operation||'local_action')
      const labels:Record<string,string>={
        finance_transaction_create:'Finance transaction saved',
        finance_budget_create:'Finance budget created',
        finance_loan_create:'Loan record created',
        nutrition_training_log:'Nutrition or training log saved',
        nutrition_food_log_create:'Food entry logged',
        nutrition_food_log_undo:'Food entry undone',
        journal_entry_create:'Journal entry created',
        create_tasks:'Task batch created',
        preference_alias_create:'Approved alias created',
        preference_alias_delete:'Approved alias removed',
        preference_memory_create:'Local memory saved',
        preference_memory_update:'Local memory edited',
        preference_memory_delete:'Local memory deleted'
      }
      const destination:AppPage|undefined=operation.startsWith('finance_')?'finance':operation==='nutrition_training_log'?'nutrition':operation==='journal_entry_create'?'journal':operation==='create_tasks'?'tasks':undefined
      const when=item.value?.approvedAt||item.value?.deletedAt||item.createdAt
      return <div key={item.id} className="compact-row" style={{alignItems:'flex-start'}}>
        <div className="row-grow"><b>{labels[operation]||operation.replace(/_/g,' ')}</b><small>{new Date(when).toLocaleString()} · {item.value?.confirmed===true?'Confirmed':'Local receipt'}</small>{item.value?.sourceText&&<small>Command: {String(item.value.sourceText).slice(0,180)}</small>}{item.value?.recordId&&<small>Record reference: {String(item.value.recordId)}</small>}</div>
        {destination&&<button className="secondary-btn" onClick={()=>onNavigate(destination)}>Open {destination==='finance'?'Finance':destination==='nutrition'?'Nutrition':destination==='journal'?'Journal':'Tasks'}</button>}
      </div>
    })}{!actionHistory.length&&<p className="muted-note">No OMNI action receipts yet. Approved local actions will appear here.</p>}</div></section>
    {lastActionAudit?.value?.operation==='create_tasks'&&Array.isArray(lastActionAudit.value.taskIds)&&<section className="panel"><div className="panel-title"><div><h3>OMNI action receipt</h3><p>Last approved task batch · {lastActionAudit.value.titles?.length||lastActionAudit.value.taskIds.length} task(s)</p></div></div><p className="muted-note">Created locally on {new Date(lastActionAudit.value.approvedAt||lastActionAudit.createdAt).toLocaleString()}. Undo is available only while the tasks remain unchanged and not started.</p><button className="secondary-btn" onClick={()=>void undoLastAction()}><ShieldCheck size={15}/> Undo last task batch</button></section>}
    {checkIn&&<section className="panel" style={{borderColor:'#38bdf8'}}><div className="eyebrow cyan">{checkIn.value?.planPrompt?'EVENING PLANNING':'ACCOUNTABILITY CHECK-IN'}</div>{checkIn.value?.planPrompt?<><h3 style={{marginBottom:6}}>Ready to prepare tomorrow?</h3><p className="muted-note">Let’s capture tomorrow’s tasks, activities, workouts and habits.</p><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button className="primary-btn" onClick={()=>{setCheckIn(null);setInput('Plan tomorrow');void handle('Plan tomorrow')}}>Start planning</button><button className="secondary-btn" onClick={()=>void dismissCheckIn()}>Remind me later</button></div></>:<><h3 style={{marginBottom:6}}>Did you complete “{checkIn.title}”?</h3><p className="muted-note">Your answer is recorded locally. OMNI will not assume completion.</p><div style={{display:'flex',gap:8,flexWrap:'wrap'}}>{['Done','Partly done','Not done'].map(x=><button key={x} className={x==='Done'?'primary-btn':'secondary-btn'} onClick={()=>void answerCheckIn(x)}><Check size={15}/>{x}</button>)}<button className="secondary-btn" onClick={()=>void dismissCheckIn()}>Snooze 45 min</button></div></>}</section>}
        <section className="panel omni-accessibility-panel">
      <div className="panel-title"><div><h3>Accessibility preferences</h3><p>These OMNI display preferences are saved locally on this device.</p></div></div>
      <div className="setting-row"><div><b>Larger text</b><small>Increase message, helper and control text inside OMNI.</small></div><input type="checkbox" role="switch" aria-label="Use larger text in OMNI" checked={accessibilityLargeText} onChange={e=>{setAccessibilityLargeText(e.target.checked);void savePreference('accessibilityLargeText',e.target.checked)}}/></div>
      <div className="setting-row"><div><b>High contrast</b><small>Increase contrast for messages, borders, labels and keyboard focus.</small></div><input type="checkbox" role="switch" aria-label="Use high contrast in OMNI" checked={accessibilityHighContrast} onChange={e=>{setAccessibilityHighContrast(e.target.checked);void savePreference('accessibilityHighContrast',e.target.checked)}}/></div>
      <p className="muted-note">Keyboard shortcut: <b>{omniOpenShortcutLabel}</b> opens OMNI and focuses the message box. Voice input starts only when you activate a voice button.</p>
    </section>
    <section className="panel"><div className="panel-title"><div><h3>Voice settings</h3><p>Speech language and playback preferences are stored locally. Device voice availability varies by browser.</p></div></div><div className="setting-row"><div><b>Voice language</b><small>Used for speech recognition and spoken replies.</small></div><select value={voiceLanguage} onChange={e=>{setVoiceLanguage(e.target.value);void savePreference('voiceLanguage',e.target.value)}}><option value="en-IN">English (India)</option><option value="te-IN">Telugu</option><option value="hi-IN">Hindi</option><option value="en-US">English (US)</option></select></div><div className="setting-row"><div><b>Spoken reply speed</b><small>{voiceRate.toFixed(1)}× playback rate</small></div><input type="range" min="0.7" max="1.5" step="0.1" value={voiceRate} onChange={e=>setVoiceRate(Number(e.target.value))} onMouseUp={()=>void savePreference('voiceRate',voiceRate)} onTouchEnd={()=>void savePreference('voiceRate',voiceRate)}/></div><div className="setting-row"><div><b>Device voice</b><small>{availableVoices.length} voices available</small></div><select value={voiceURI} onChange={e=>{setVoiceURI(e.target.value);void savePreference('voiceURI',e.target.value)}}><option value="">Automatic</option>{availableVoices.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name} · {v.lang}</option>)}</select></div><button className="secondary-btn" onClick={()=>say('Voice settings saved. OMNI is ready.')}><Volume2 size={15}/> Test voice</button></section>
    <section className="panel"><div className="panel-title"><div><h3>Android notifications</h3><p>Allow OMNI to notify you about check-ins while OMNILIFE remains open in the background. Closed-app delivery is not guaranteed.</p></div></div><div className="setting-row"><div><b>Permission status</b><small>{notificationPermission==='granted'?'Browser permission granted':notificationPermission==='denied'?'Permission denied in browser settings':notificationPermission==='unsupported'?'Notifications are not supported here':'Permission not requested'}</small></div><button className="secondary-btn" onClick={()=>void enableNotifications()} disabled={notificationPermission==='unsupported'}>{notificationPermission==='granted'?'Enable / refresh':'Enable notifications'}</button></div></section>
    <section className="panel"><div className="panel-title"><div><h3>Proactive check-ins</h3><p>Randomised prompts while this app is open and active. Browser background delivery is not guaranteed.</p></div></div>
      <div className="setting-row"><div><b>OMNI check-ins</b><small>Ask about open tasks and habits during the day.</small></div><input type="checkbox" checked={records.find(r=>r.kind==='setting'&&r.title==='jarvis-preferences')?.value?.proactiveEnabled!==false} onChange={e=>void savePreference('proactiveEnabled',e.target.checked)}/></div>
      <div className="setting-row"><div><b>Quiet window</b><small>Start and end hours (24-hour local time).</small></div><div style={{display:'flex',gap:6}}><input aria-label="Check-in start hour" type="number" min="0" max="23" defaultValue={records.find(r=>r.kind==='setting'&&r.title==='jarvis-preferences')?.value?.windowStart??9} onBlur={e=>void savePreference('windowStart',Math.min(23,Math.max(0,Number(e.target.value)||0)))}/><input aria-label="Check-in end hour" type="number" min="1" max="24" defaultValue={records.find(r=>r.kind==='setting'&&r.title==='jarvis-preferences')?.value?.windowEnd??21} onBlur={e=>void savePreference('windowEnd',Math.min(24,Math.max(1,Number(e.target.value)||21)))}/></div></div>
      <div className="setting-row"><div><b>Minimum interval (minutes)</b><small>Minimum time between random check-ins.</small></div><input aria-label="Minimum check-in interval" type="number" min="15" max="240" defaultValue={records.find(r=>r.kind==='setting'&&r.title==='jarvis-preferences')?.value?.minIntervalMinutes??75} onBlur={e=>void savePreference('minIntervalMinutes',Math.min(240,Math.max(15,Number(e.target.value)||75)))}/></div>
      <div className="setting-row"><div><b>Random range (minutes)</b><small>OMNI adds a random delay up to this value.</small></div><input aria-label="Random check-in range" type="number" min="0" max="240" defaultValue={records.find(r=>r.kind==='setting'&&r.title==='jarvis-preferences')?.value?.randomRangeMinutes??75} onBlur={e=>void savePreference('randomRangeMinutes',Math.min(240,Math.max(0,Number(e.target.value)||0)))}/></div>
      <div className="setting-row"><div><b>Daily check-in limit</b><small>Maximum task/habit prompts per day.</small></div><input aria-label="Maximum daily check-ins" type="number" min="1" max="15" defaultValue={records.find(r=>r.kind==='setting'&&r.title==='jarvis-preferences')?.value?.maxCheckinsPerDay??6} onBlur={e=>void savePreference('maxCheckinsPerDay',Math.min(15,Math.max(1,Number(e.target.value)||6)))}/></div>
      <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:10}}><button className="secondary-btn" onClick={async()=>{const d=new Date();d.setHours(24,0,0,0);await savePreference('pausedUntil',d.toISOString());onNotice('OMNI check-ins paused until tomorrow.')}}>Pause check-ins until tomorrow</button><button className="secondary-btn" onClick={()=>void savePreference('pausedUntil',null)}>Resume check-ins</button></div>
    </section>
    <p className="muted-note"><ShieldCheck size={14} style={{verticalAlign:'middle'}}/> All records stay in IndexedDB. Microphone starts only after you tap Talk. No always-on listening or wake word.</p>
  </div>
}

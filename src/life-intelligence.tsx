import { useMemo, useState } from 'react'
import { BrainCircuit, Sparkles, ShieldCheck, RefreshCw } from 'lucide-react'
import type { RecordBase } from './db'
import { addRecord } from './db'
import { summarizeFinance } from './domain-finance'
import { summarizeTasks } from './domain-tasks'

type Props={records:RecordBase[];onNotice:(message:string)=>void;onRefresh:()=>Promise<void>}
const panel:React.CSSProperties={background:'var(--panel,#111827)',border:'1px solid var(--line,#263244)',borderRadius:16,padding:16,marginBottom:14}
const n=(v:unknown)=>Number.isFinite(Number(v))?Number(v):0
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
const localSetting=(records:RecordBase[],title:string)=>records.find(r=>r.kind==='setting'&&r.title===title)
export default function LifeIntelligence({records,onNotice,onRefresh}:Props){
 const [consent,setConsent]=useState(false)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [aiText,setAiText]=useState('')
 const [showDetails,setShowDetails]=useState(false)
 const summary=useMemo(()=>{
  const day=today(),month=day.slice(0,7)
  const tx=records.filter(r=>r.kind==='transaction')
  const accounts=records.filter(r=>r.kind==='account')
  const investments=records.filter(r=>r.kind==='investment')
  const loans=records.filter(r=>r.kind==='loan')
  const finance=summarizeFinance(accounts,tx,investments,loans,month)
  const tasks=records.filter(r=>r.kind==='task')
  const taskStats=summarizeTasks(tasks,day)
  const meals=records.filter(r=>r.kind==='foodEntry'&&r.date===day)
  const nutrition=meals.reduce((a,r)=>({calories:a.calories+n(r.calories),protein:a.protein+n(r.protein),carbs:a.carbs+n(r.carbs),fat:a.fat+n(r.fat),incompleteEntries:a.incompleteEntries+(r.nutritionIncomplete===true||r.calories==null||r.protein==null||r.carbs==null||r.fat==null?1:0)}),{calories:0,protein:0,carbs:0,fat:0,incompleteEntries:0})
  const journal=records.filter(r=>r.kind==='journal'&&r.date===day)
  const measurements=records.filter(r=>r.kind==='setting'&&r.title==='fitness-measurement').sort((a,b)=>String(b.date).localeCompare(String(a.date)))
  const goal=localSetting(records,'fitness-goal')?.value
  const nutritionTargets=localSetting(records,'nutrition-targets')?.value||{}
  const reflections=records.filter(r=>r.kind==='setting'&&String(r.title||'').startsWith('daily-life-reflection-')).sort((a,b)=>String(b.date).localeCompare(String(a.date)))
  const income=tx.filter(r=>r.transactionType==='Income'&&String(r.date||'').slice(0,7)===month).reduce((s,r)=>s+n(r.amount),0)
  const expense=tx.filter(r=>r.transactionType==='Expense'&&String(r.date||'').slice(0,7)===month).reduce((s,r)=>s+n(r.amount),0)
  return{day,month,netWorth:finance.netWorthMinor/100,cash:finance.cashMinor/100,investmentValue:finance.investmentsMinor/100,liabilities:finance.liabilitiesMinor/100,income,expense,savingsRate:finance.savingsRate,taskTotal:taskStats.uniqueTasks,openTasks:taskStats.open,overdue:taskStats.overdue,due:taskStats.dueToday,completed:taskStats.completed,meals:meals.length,...nutrition,proteinTarget:Number(nutritionTargets.protein)>0?Number(nutritionTargets.protein):null,journalEntries:journal.length,latestWeight:measurements[0]?.value?.weight??null,goal:goal?.type?String(goal.type)+' · target '+String(goal.targetWeight||'')+' kg':'Not set',reflectionCount:reflections.length}
 },[records])
 const observations=useMemo(()=>{
  const items:string[]=[]
  if(summary.overdue>0)items.push(summary.overdue+' overdue task(s) need triage. Consider choosing one essential task and rescheduling the rest.')
  if(summary.due>0)items.push(summary.due+' task(s) have a deadline today; check capacity before adding more work.')
  if(summary.meals===0)items.push('No meals are logged today. Nutrition insights will be more useful when food entries are recorded.')
  if(summary.incompleteEntries>0)items.push(summary.incompleteEntries+' nutrition entry(ies) have partial data. Use label details or macro values before relying on the daily totals.')
  if(summary.meals>0&&summary.proteinTarget&&summary.protein<summary.proteinTarget)items.push('Recorded protein is '+Math.round(summary.protein)+' g against your configured '+summary.proteinTarget+' g target so far. The day may be incomplete; treat this as a progress check, not a diagnosis.')
  if(summary.income>0&&summary.expense>summary.income)items.push('Current-month recorded expenses exceed recorded income. Review categories and confirm that all income entries are present.')
  if(summary.openTasks>0)items.push(summary.openTasks+' task obligation(s) remain open. Consider closing, deferring or breaking down work before adding more.')
  if(summary.journalEntries===0)items.push('No time-journal entries are recorded today, so time-allocation insights are limited.')
  if(!items.length)items.push('Your current records do not show a clear warning. Keep logging consistently to build more useful trends.')
  return items
 },[summary])
 async function generate(){
  const aiConfig=localSetting(records,'nutrition-ai-key')?.value||{}
  const key=String(aiConfig.key||'').trim()
  const model=String(aiConfig.model||'gemini-2.5-flash')
  if(!key){setError('Add your Gemini API key in Nutrition → Food Intelligence Studio first.');return}
  if(!consent){setError('Approve sending the aggregated segment summary to Gemini first.');return}
  setBusy(true);setError('');setAiText('')
  try{
   const safeSummary={date:summary.day,finance:{netWorth:summary.netWorth,cash:summary.cash,investmentValue:summary.investmentValue,liabilities:summary.liabilities,monthIncome:summary.income,monthExpenses:summary.expense},productivity:{openTasks:summary.openTasks,overdueTasks:summary.overdue,dueToday:summary.due,completedTasks:summary.completed,totalTasks:summary.taskTotal,journalEntriesToday:summary.journalEntries},nutrition:{loggedMealsToday:summary.meals,calories:summary.calories,proteinGrams:summary.protein,carbsGrams:summary.carbs,fatGrams:summary.fat,incompleteEntries:summary.incompleteEntries},fitness:{latestRecordedWeightKg:summary.latestWeight,goal:summary.goal}}
   const prompt='You are OMNILIFE, a careful personal operating-system analyst. Review these aggregate metrics from the user\'s own local modules. Identify cross-domain relationships, distinguish facts from hypotheses, do not diagnose health conditions or recommend specific investments, and give at most 5 practical next actions. Mention missing/incomplete data. Do not invent trends from a single day. Return concise headings and bullets. Data: '+JSON.stringify(safeSummary)
   const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent?key='+encodeURIComponent(key),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.3}})})
   const payload=await response.json()
   if(!response.ok)throw new Error(payload.error?.message||'Gemini request failed.')
   const text=payload.candidates?.[0]?.content?.parts?.map((p:any)=>p.text||'').join('\n').trim()
   if(!text)throw new Error('Gemini returned an empty insight.')
   setAiText(text)
   await addRecord({kind:'setting',title:'ai-insight-'+summary.day,date:summary.day,value:{text,generatedAt:new Date().toISOString(),scope:'aggregated-cross-segment'}})
   onNotice('Cross-segment AI insight generated and saved locally.')
  }catch(e:any){setError(e.message||'Could not generate insights.')}finally{setBusy(false)}
 }
 const prior=localSetting(records,'ai-insight-'+summary.day)?.value?.text
 return <section style={panel}>
  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,flexWrap:'wrap'}}><div><div style={{display:'flex',alignItems:'center',gap:8,color:'#67d8ff',fontSize:11,letterSpacing:1.3,fontWeight:750}}><BrainCircuit size={16}/> OMNILIFE INTELLIGENCE</div><h3 style={{margin:'8px 0 4px'}}>Insights across your life</h3><p className="muted-note">Autonomous insight mode · sensitive actions require approval. Local analysis stays here; Gemini receives only approved aggregate figures.</p></div><Sparkles size={21}/></div>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))',gap:9,marginTop:12}}>
   <div className="nutrition-plus-stat"><b>₹{Math.round(summary.netWorth).toLocaleString('en-IN')}</b><small>Estimated net worth</small></div>
   <div className="nutrition-plus-stat"><b>{summary.overdue}</b><small>Overdue tasks</small></div>
   <div className="nutrition-plus-stat"><b>{Math.round(summary.calories)} kcal</b><small>Food logged today</small></div>
   <div className="nutrition-plus-stat"><b>{summary.journalEntries}</b><small>Journal entries today</small></div>
  </div>
  <div style={{marginTop:14}}><b>Local observations</b>{observations.map((item,i)=><p key={i} className="muted-note" style={{margin:'8px 0'}}>• {item}</p>)}</div>
  <button className="secondary-btn" onClick={()=>setShowDetails(v=>!v)}>{showDetails?'Hide':'Show'} data included in analysis</button>
  {showDetails&&<pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',fontSize:11,color:'#a9bdcf',background:'#0b1320',padding:10,borderRadius:9}}>{JSON.stringify({finance:{income:summary.income,expenses:summary.expense,investments:summary.investmentValue},tasks:{open:summary.openTasks,overdue:summary.overdue},nutrition:{calories:summary.calories,protein:summary.protein},fitness:{weight:summary.latestWeight,goal:summary.goal}},null,2)}</pre>}
  <label style={{display:'flex',alignItems:'flex-start',gap:8,fontSize:11,color:'#9fb0c4',marginTop:12}}><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>I approve sending these aggregated finance, productivity, nutrition and fitness figures to Google Gemini. Names, notes, journal answers and individual transactions are excluded.</span></label>
  <button className="primary-btn" style={{marginTop:10}} disabled={busy} onClick={()=>void generate()}>{busy?<><RefreshCw size={15}/> Analysing…</>:<><Sparkles size={15}/> Generate cross-segment AI insights</>}</button>
  {error&&<p className="error-note">{error}</p>}
  {(aiText||prior)&&<div style={{marginTop:14,border:'1px solid #29475f',borderRadius:12,padding:13}}><b><ShieldCheck size={14} style={{verticalAlign:'middle',marginRight:6}}/>AI analysis</b><p style={{whiteSpace:'pre-wrap',fontSize:12,lineHeight:1.7,color:'#c6d5e5'}}>{aiText||prior}</p></div>}
 </section>
}

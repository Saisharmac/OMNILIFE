import { useEffect, useMemo, useRef, useState } from 'react'
import { addRecord, updateRecord, type RecordBase } from './db'
import { Moon, Sun, X, Save, Sparkles } from 'lucide-react'
import { eventOccursOnDate, taskOccursOnDate } from './domain-calendar'
import { isTaskActive } from './domain-tasks'
import { toMinor } from './domain-finance'

type Props = { records: RecordBase[]; ready: boolean; onRefresh: () => Promise<void>; onNotice: (message: string) => void }
type Question = { id: string; prompt: string; hint?: string }
const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
const previousDay = (key: string) => { const d = new Date(key+'T12:00:00'); d.setDate(d.getDate()-1); return dateKey(d) }
const localSetting = (records: RecordBase[], title: string) => records.find(r => r.kind === 'setting' && r.title === title)
const panel: React.CSSProperties = { position:'fixed', inset:0, zIndex:60, background:'rgba(2,6,15,.82)', display:'grid', placeItems:'center', padding:14, backdropFilter:'blur(12px)' }
const card: React.CSSProperties = { width:'min(680px,100%)', maxHeight:'90vh', overflow:'auto', background:'#101a29', border:'1px solid #2b4058', borderRadius:20, padding:20, color:'#e8f0fa', boxShadow:'0 25px 90px #000b' }
const field: React.CSSProperties = { width:'100%', minHeight:76, resize:'vertical', background:'#0b1320', color:'#f8fafc', border:'1px solid #304158', borderRadius:10, padding:11, font:'inherit', fontSize:13 }
function chooseQuestions(records: RecordBase[], session: 'morning'|'evening', day: string): Question[] {
  const allocationRows=records.filter(r=>r.kind==='task'&&(r.planAllocation===true||r.allocationType==='daily')&&r.archived!==true&&String(r.allocationDate||r.start||r.date||'').slice(0,10)===day)
  const allocatedMasterIds=new Set(allocationRows.map(r=>String(r.planGroupId||r.masterTaskId||'')).filter(Boolean))
  const tasks = records.filter(r=>r.kind==='task'&&r.archived!==true&&isTaskActive(r)&&((r.planAllocation===true||r.allocationType==='daily')||!allocatedMasterIds.has(r.id)))
  const overdue = tasks.filter(r=>r.date && r.date<day)
  const due = tasks.filter(r=>taskOccursOnDate(r,day))
  const events = records.filter(r=>r.kind==='event' && eventOccursOnDate(r,day))
  const meals = records.filter(r=>r.kind==='foodEntry' && r.date===day)
  const journal = records.filter(r=>r.kind==='journal' && r.date===day)
  const spend = records.filter(r=>r.kind==='transaction' && r.date===day && r.transactionType==='Expense').reduce((s,r)=>s+toMinor(r.amount,r.amountMinor),0)/100
  const last = localSetting(records, 'daily-life-reflection-'+(session==='morning'?previousDay(day):day)+'-'+(session==='morning'?'evening':'morning'))?.value || {}
  const questions: Question[] = session==='morning'
    ? [{id:'state',prompt:'How are you feeling this morning — physically, mentally and emotionally?'},
       {id:'priority',prompt:'What is the one outcome that would make today feel worthwhile?'},
       {id:'capacity',prompt:'How much energy and realistic time do you have for your priorities today?'}]
    : [{id:'win',prompt:'What went well today, even if it was something small?'},
       {id:'challenge',prompt:'What was the hardest or most frustrating part of today?'},
       {id:'lesson',prompt:'What did today teach you about yourself or your current situation?'},
       {id:'tomorrow',prompt:'What is the first useful step you want to take next?'}]
  if(session==='morning' && overdue.length) questions.push({id:'overdue',prompt:`You have ${overdue.length} unfinished overdue task(s). Which one genuinely deserves attention today, and which can be rescheduled or dropped?`})
  if(session==='morning' && due.length) questions.push({id:'due',prompt:`You have ${due.length} task(s) planned for today. Is that workload realistic?`})
  if(session==='morning' && events.length) questions.push({id:'event',prompt:`You have ${events.length} scheduled event(s) today. Is there anything you need to prepare before them?`})
  if(session==='morning' && String(last.challenge||last.state||'').trim()) questions.push({id:'followup',prompt:'Yesterday you mentioned “'+String(last.challenge||last.state).slice(0,120)+'”. Has anything changed, or does this still need your attention?'})
  if(session==='evening' && meals.length) questions.push({id:'nutrition',prompt:`You logged ${meals.length} food or drink entries today. Did your eating and hydration support how you wanted to feel?`})
  if(session==='evening' && journal.length) questions.push({id:'time',prompt:`You recorded ${journal.length} time-journal entr(y/ies). Where did your time go differently from what you expected?`})
  if(session==='evening' && spend>0) questions.push({id:'money',prompt:`You recorded ₹${Math.round(spend).toLocaleString('en-IN')} in expenses today. Were those purchases intentional and expected?`})
  const goal = localSetting(records,'fitness-goal')?.value
  if(goal?.targetWeight) questions.push({id:'goal',prompt:`Your current fitness goal is ${goal.type||'a weight goal'} toward ${goal.targetWeight} kg. What small action today supported that direction?`})
  // Stable daily rotation: the prompts change across dates without feeling random or repetitive.
  const core = questions.slice(0, session==='morning'?3:4)
  const contextual = questions.slice(session==='morning'?3:4)
  const offset = Math.abs(day.split('-').join('').split('').reduce((a,c)=>a+Number(c),0)) % Math.max(1,contextual.length)
  const rotated = contextual.length ? [...contextual.slice(offset),...contextual.slice(0,offset)] : []
  return [...core,...rotated].slice(0,6)
}
export default function LifeReflection({ records, ready, onRefresh, onNotice }: Props) {
  const [open,setOpen] = useState(false)
  const [session,setSession] = useState<'morning'|'evening'>('morning')
  const [day,setDay] = useState(dateKey(new Date()))
  const [answers,setAnswers] = useState<Record<string,string>>({})
  const [saving,setSaving] = useState(false)
  const [dismissed,setDismissed] = useState(false)
  const attempted = useRef(false)
  const questions = useMemo(()=>chooseQuestions(records,session,day),[records,session,day])
  useEffect(()=>{
    if(!ready || attempted.current) return
    attempted.current = true
    const now = new Date()
    const hour = now.getHours()
    const current = dateKey(now)
    const nightWindow = hour >= 3 && hour < 5
    const candidateSession: 'morning'|'evening' = nightWindow ? 'evening' : 'morning'
    const candidateDay = nightWindow ? previousDay(current) : current
    const key = 'daily-life-reflection-'+candidateDay+'-'+candidateSession
    const existing = localSetting(records,key)
    let seen = false
    try { seen = sessionStorage.getItem('omnilife-reflection-'+candidateDay+'-'+candidateSession)==='shown' } catch { /* storage may be unavailable */ }
    if(!existing && !seen) {
      setSession(candidateSession); setDay(candidateDay); setOpen(true)
      try { sessionStorage.setItem('omnilife-reflection-'+candidateDay+'-'+candidateSession,'shown') } catch { /* optional */ }
    }
  },[ready,records])
  useEffect(()=>{
    if(!open) return
    const old = localSetting(records,'daily-life-reflection-'+day+'-'+session)?.value
    setAnswers(old && typeof old==='object' ? {...old.answers} : {})
  },[open,day,session])
  async function save(){
    setSaving(true)
    try {
      const title='daily-life-reflection-'+day+'-'+session
      const value={session,day,answers,summary:Object.entries(answers).filter(([,v])=>String(v).trim()).map(([k,v])=>k+': '+v).join('\n'),completedAt:new Date().toISOString()}
      const old=localSetting(records,title)
      if(old) await updateRecord(old.id,{date:day,value})
      else await addRecord({kind:'setting',title,date:day,value})
      await onRefresh()
      setOpen(false)
      onNotice((session==='morning'?'Morning intention':'Evening reflection')+' saved locally.')
    } catch { onNotice('Could not save your reflection. Your answers remain on screen.') }
    finally { setSaving(false) }
  }
  if(!open || dismissed) return null
  return <div style={panel} role="dialog" aria-modal="true" aria-labelledby="life-reflection-title">
    <section style={card}>
      <header style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:12}}>
        <div><div style={{display:'flex',alignItems:'center',gap:8,color:'#67d8ff',fontSize:11,letterSpacing:1.5,fontWeight:750}}>{session==='morning'?<Sun size={16}/>:<Moon size={16}/>} ADAPTIVE LIFE REFLECTION</div><h2 id="life-reflection-title" style={{fontSize:23,margin:'10px 0 5px'}}>{session==='morning'?'A moment to set your direction':'Close the loop on today'}</h2><p style={{color:'#9fb0c4',fontSize:12,margin:0}}>{day} · {questions.length} personalised prompts · saved only on this device</p></div>
        <button className="icon-btn" aria-label="Close reflection" onClick={()=>{setOpen(false);setDismissed(true)}}><X size={18}/></button>
      </header>
      <div style={{display:'grid',gap:13,marginTop:18}}>
        {questions.map((q,i)=><label key={q.id} style={{display:'grid',gap:7,fontSize:13,fontWeight:650,color:'#dbe8f5'}}><span>{i+1}. {q.prompt}</span><textarea style={field} value={answers[q.id]||''} onChange={e=>setAnswers(old=>({...old,[q.id]:e.target.value}))} placeholder="Write naturally. A few sentences are enough."/></label>)}
      </div>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,flexWrap:'wrap',marginTop:18}}>
        <span style={{fontSize:11,color:'#8194aa'}}><Sparkles size={13} style={{verticalAlign:'middle',marginRight:5}}/>Questions adapt to your local tasks, schedule, meals and previous reflections.</span>
        <div style={{display:'flex',gap:8}}><button className="secondary-btn" onClick={()=>{setOpen(false);setDismissed(true)}}>Later</button><button className="primary-btn" disabled={saving} onClick={save}><Save size={15}/>{saving?'Saving…':'Save reflection'}</button></div>
      </div>
    </section>
  </div>
}

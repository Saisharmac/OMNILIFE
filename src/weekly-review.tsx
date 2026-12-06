import { useEffect, useMemo, useState } from 'react'
import { CalendarRange, Check, Clock3, Save, Target, Trophy } from 'lucide-react'
import type { RecordBase } from './db'
import { eventOccursOnDate, taskOccursOnDate } from './domain-calendar'
import { journalDurationMinutes } from './domain-life'
export type WeeklyReviewData={biggestWin:string;challenge:string;lesson:string;nextWeekFocus:string}
export function localDateKey(date:Date):string{return String(date.getFullYear()).padStart(4,'0')+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0')}
export function weeklyRange(date:string):{start:string;end:string;days:string[]}{
 const selected=new Date(date+'T12:00:00');if(!Number.isFinite(selected.getTime()))return{start:date,end:date,days:[date]}
 selected.setDate(selected.getDate()-((selected.getDay()+6)%7));const days:string[]=[]
 for(let i=0;i<7;i++){const d=new Date(selected);d.setDate(selected.getDate()+i);days.push(localDateKey(d))}
 return{start:days[0],end:days[6],days}
}
export function durationMinutes(start:unknown,end:unknown):number{
 const parse=(v:unknown)=>{const m=String(v||'').match(/^(\d{1,2}):(\d{2})$/);if(!m)return null;const h=Number(m[1]),n=Number(m[2]);return h>=0&&h<=23&&n>=0&&n<=59?h*60+n:null}
 const a=parse(start),b=parse(end);if(a===null||b===null)return 0;return b>=a?b-a:b+1440-a
}
const inRange=(date:unknown,start:string,end:string)=>String(date||'')>=start&&String(date||'')<=end
export function weeklySummary(records:RecordBase[],selectedDate:string){
 const range=weeklyRange(selectedDate)
 const allocationRows=records.filter(r=>r.kind==='task'&&(r.planAllocation===true||r.allocationType==='daily')&&r.archived!==true&&inRange(r.allocationDate||r.start||r.date,range.start,range.end))
 const allocatedMasterIds=new Set(allocationRows.map(r=>String(r.planGroupId||r.masterTaskId||'')).filter(Boolean))
 const tasks=records.filter(r=>{
  if(r.kind!=='task'||r.archived===true)return false
  if(r.planAllocation===true||r.allocationType==='daily')return inRange(r.allocationDate||r.start||r.date,range.start,range.end)
  if(allocatedMasterIds.has(r.id))return false
  return range.days.some(day=>taskOccursOnDate(r,day))
 }),completed=tasks.filter(r=>r.status==='Completed')
 const events=records.filter(r=>r.kind==='event'&&range.days.some(day=>eventOccursOnDate(r,day))),journal=records.filter(r=>r.kind==='journal'&&inRange(r.date,range.start,range.end))
 const focusMinutes=journalDurationMinutes(journal,'actual')
 const habits=records.filter(r=>r.kind==='setting'&&r.title==='habit-definition'&&r.value?.active!==false),ids=new Set(habits.map(r=>r.id))
 const logs=records.filter(r=>r.kind==='setting'&&String(r.title||'').startsWith('habit-log-')&&r.value?.completed===true&&inRange(r.value?.date||r.date,range.start,range.end)&&ids.has(String(r.value?.habitId||'')))
 let opportunities=0;for(const habit of habits){const created=String(habit.value?.createdOn||habit.date||range.start);for(const day of range.days)if(day>=created)opportunities++}
 const daily=range.days.map(date=>{const dayTasks=tasks.filter(task=>task.planAllocation===true||task.allocationType==='daily'?String(task.allocationDate||task.start||task.date||'').slice(0,10)===date:taskOccursOnDate(task,date));return{date,label:new Date(date+'T12:00:00').toLocaleDateString('en-IN',{weekday:'short'}),completed:dayTasks.filter(task=>task.status==='Completed').length,due:dayTasks.length}})
 return{...range,taskCount:tasks.length,completedCount:completed.length,completionPercent:tasks.length?Math.round(completed.length/tasks.length*100):0,eventCount:events.length,journalCount:journal.length,focusMinutes,habitCount:habits.length,habitCheckIns:logs.length,habitOpportunities:opportunities,habitPercent:opportunities?Math.min(100,Math.round(logs.length/opportunities*100)):0,daily}
}
export function normalizeWeeklyReview(value:unknown):WeeklyReviewData{const v=value&&typeof value==='object'?value as Partial<WeeklyReviewData>:{};return{biggestWin:String(v.biggestWin??''),challenge:String(v.challenge??''),lesson:String(v.lesson??''),nextWeekFocus:String(v.nextWeekFocus??'')}}
export function weeklyReflectionProgress(value:Partial<WeeklyReviewData>):number{const fields=[value.biggestWin,value.challenge,value.lesson,value.nextWeekFocus];return Math.round(fields.filter(x=>String(x??'').trim()).length/4*100)}
interface Props{records:RecordBase[];selectedDate:string;onDateChange:(date:string)=>void;value?:unknown;onSave:(start:string,value:WeeklyReviewData)=>Promise<void>;onAddTask:()=>void}
export default function WeeklyReviewPanel({records,selectedDate,onDateChange,value,onSave,onAddTask}:Props){
 const summary=useMemo(()=>weeklySummary(records,selectedDate),[records,selectedDate])
 const [draft,setDraft]=useState<WeeklyReviewData>(()=>normalizeWeeklyReview(value)),[saving,setSaving]=useState(false),[saved,setSaved]=useState(false),[error,setError]=useState('')
 useEffect(()=>{setDraft(normalizeWeeklyReview(value));setSaved(false);setError('')},[summary.start,value])
 const change=(key:keyof WeeklyReviewData,text:string)=>{setDraft(old=>({...old,[key]:text}));setSaved(false);setError('')}
 async function save(){setSaving(true);setError('');try{await onSave(summary.start,draft);setSaved(true)}catch{setError('Could not save this review. Your draft remains on screen.')}finally{setSaving(false)}}
 const fields:{key:keyof WeeklyReviewData;label:string;hint:string}[]=[{key:'biggestWin',label:'Biggest win',hint:'What meaningful progress did you make?'},{key:'challenge',label:'Biggest challenge',hint:'What slowed you down or created friction?'},{key:'lesson',label:'Lesson to carry forward',hint:'What will you do differently next time?'},{key:'nextWeekFocus',label:'Next week’s focus',hint:'Choose one outcome that deserves protection.'}]
 const progress=weeklyReflectionProgress(draft)
 return <div className="weekly-review">
  <section className="panel weekly-hero"><div><span className="eyebrow cyan">WEEKLY OPERATING REVIEW</span><h2>Review the evidence. Set the next direction.</h2><p>A weekly snapshot drawn from this device’s task, calendar, journal and habit records.</p><div className="weekly-range">{summary.start} — {summary.end} · Monday to Sunday</div></div><label className="weekly-date"><CalendarRange size={15}/>Week containing<input type="date" value={selectedDate} onChange={e=>onDateChange(e.target.value)} aria-label="Select date within review week"/></label></section>
  <div className="weekly-metrics">
   <div className="weekly-metric"><Target size={17}/><b>{summary.completedCount}/{summary.taskCount}</b><small>Tasks completed · {summary.completionPercent}%</small><div className="metric-bar"><span style={{width:summary.completionPercent+'%'}}/></div></div>
   <div className="weekly-metric"><Clock3 size={17}/><b>{Math.floor(summary.focusMinutes/60)}h {summary.focusMinutes%60}m</b><small>Journal time with actual start/end</small></div>
   <div className="weekly-metric"><Check size={17}/><b>{summary.habitCheckIns}/{summary.habitOpportunities}</b><small>Habit check-ins · {summary.habitPercent}%</small><div className="metric-bar"><span style={{width:summary.habitPercent+'%'}}/></div></div>
   <div className="weekly-metric"><CalendarRange size={17}/><b>{summary.eventCount}</b><small>Calendar events · {summary.journalCount} journal entries</small></div>
  </div>
  <section className="weekly-insight-grid"><article className="weekly-insight"><h3>Task execution by day</h3>{summary.daily.map(day=><div className="weekly-day-row" key={day.date}><span>{day.label}</span><div className="bar"><span style={{width:(day.due?day.completed/day.due*100:0)+'%'}}/></div><b>{day.completed}/{day.due}</b></div>)}</article>
   <article className="weekly-insight"><h3>Weekly pulse</h3><div className="weekly-day-row"><span>Tasks</span><div className="bar"><span style={{width:summary.completionPercent+'%'}}/></div><b>{summary.completionPercent}%</b></div><div className="weekly-day-row"><span>Habits</span><div className="bar"><span style={{width:summary.habitPercent+'%'}}/></div><b>{summary.habitPercent}%</b></div><p className="muted-note">{summary.taskCount?summary.taskCount-summary.completedCount+' dated tasks remain incomplete.':'No dated tasks were found for this week.'} {summary.habitCount?summary.habitCount+' active habits included.':'No active habits were found.'}</p><button className="secondary-btn" type="button" onClick={onAddTask}><Target size={14}/> Plan a task</button></article>
  </section>
  <section className="panel"><div className="section-title-row"><div><h3>Weekly reflection</h3><p>{progress}% complete · {fields.filter(field=>draft[field.key].trim()).length} of 4 prompts filled</p></div><Trophy size={18}/></div><div className="weekly-reflection">{fields.map(field=><label className="weekly-field" key={field.key}>{field.label}<textarea rows={3} value={draft[field.key]} onChange={e=>change(field.key,e.target.value)} placeholder={field.hint}/></label>)}</div></section>
  <div className="weekly-save"><p>{error||(saved?'Saved locally for the week starting '+summary.start:'Your reflection is saved only when you press Save.')}</p><button className="primary-btn" type="button" disabled={saving} onClick={save}><Save size={15}/>{saving?'Saving…':'Save weekly review'}</button></div>
 </div>
}

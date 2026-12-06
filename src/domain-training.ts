export type TrainingRecord={date?:string;value?:{exercise?:string;trainingType?:string;muscleGroups?:string[];sets?:number;reps?:number;weightKg?:number;rpe?:number;durationMinutes?:number}}
const num=(v:any)=>Number.isFinite(Number(v))?Number(v):0
const iso=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
export function calculateTrainingAnalytics(records:TrainingRecord[],now=new Date()){
 const start=new Date(now);start.setDate(start.getDate()-27);const startKey=iso(start),todayKey=iso(now)
 const recent=records.filter(r=>String(r.date||'')>=startKey&&String(r.date||'')<=todayKey)
 const resistance=recent.filter(r=>String(r.value?.trainingType||'')==='Resistance')
 const totalVolume=resistance.reduce((sum,r)=>sum+num(r.value?.sets)*num(r.value?.reps)*num(r.value?.weightKg),0)
 const trainingDays=new Set(recent.map(r=>String(r.date||''))).size
 const muscle=new Map<string,number>()
 for(const r of recent){const sets=Math.max(0,num(r.value?.sets));for(const name of r.value?.muscleGroups||[]){const key=String(name).trim();if(key)muscle.set(key,(muscle.get(key)||0)+sets)}}
 const muscleExposure=[...muscle.entries()].map(([name,sets])=>({name,sets})).sort((a,b)=>b.sets-a.sets)
 const exerciseMap=new Map<string,TrainingRecord[]>()
 for(const r of recent){const name=String(r.value?.exercise||'').trim();if(!name)continue;const key=name.toLowerCase();exerciseMap.set(key,[...(exerciseMap.get(key)||[]),r])}
 const exercises=[...exerciseMap.entries()].map(([key,items])=>{
  const sorted=[...items].sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')))
  const loads=sorted.map(x=>num(x.value?.weightKg)).filter(x=>x>0)
  const bestLoad=loads.length?Math.max(...loads):0
  const bestVolume=Math.max(0,...sorted.map(x=>num(x.value?.sets)*num(x.value?.reps)*num(x.value?.weightKg)))
  const last=sorted[sorted.length-1],previous=sorted.length>1?sorted[sorted.length-2]:null
  const lastLoad=num(last.value?.weightKg),previousLoad=previous?num(previous.value?.weightKg):0
  return{name:String(last.value?.exercise||key),sessions:sorted.length,bestLoad,bestVolume,lastLoad,previousLoad,lastDate:last.date||'',change:previousLoad>0?Math.round((lastLoad-previousLoad)/previousLoad*100):null}
 }).sort((a,b)=>b.sessions-a.sessions)
 const dayStart=new Date(now);dayStart.setDate(dayStart.getDate()-6);const prevStart=new Date(now);prevStart.setDate(prevStart.getDate()-13);const prevEnd=new Date(now);prevEnd.setDate(prevEnd.getDate()-7)
 const currentStartKey=iso(dayStart),previousStartKey=iso(prevStart),previousEndKey=iso(prevEnd)
 const volumeFor=(items:TrainingRecord[])=>items.filter(r=>r.value?.trainingType==='Resistance').reduce((sum,r)=>sum+num(r.value?.sets)*num(r.value?.reps)*num(r.value?.weightKg),0)
 const currentWeek=recent.filter(r=>String(r.date||'')>=currentStartKey&&String(r.date||'')<=todayKey)
 const previousWeek=records.filter(r=>String(r.date||'')>=previousStartKey&&String(r.date||'')<=previousEndKey)
 const currentVolume=volumeFor(currentWeek),previousVolume=volumeFor(previousWeek)
 const volumeChange=previousVolume>0?Math.round((currentVolume-previousVolume)/previousVolume*100):null
 const note=volumeChange!==null&&volumeChange>25?'Logged resistance volume is rising quickly versus the previous seven-day period. Review sleep, soreness and technique before adding more.':volumeChange!==null&&volumeChange< -25?'Logged resistance volume is lower than the previous seven-day period. Check whether this reflects planned recovery, missed logging or a schedule change.':'No large week-over-week change in logged resistance volume, or not enough prior data to compare.'
 return{sessions28d:recent.length,trainingDays28d:trainingDays,resistanceVolume28d:Math.round(totalVolume),muscleExposure,exercises:exercises.slice(0,12),currentWeekVolume:Math.round(currentVolume),previousWeekVolume:Math.round(previousVolume),volumeChange,note,modelLabel:'Descriptive training log analytics · not injury prediction'}
}

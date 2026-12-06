import { eventOccursOnDate, taskOccursOnDate } from './domain'

type DraftBlock = { title:string; date:string; time?:string; durationMinutes?:number }
type ScheduledRecord = { kind?:string; title:string; date?:string; endDate?:string; start?:string; end?:string; time?:string; durationMinutes?:number; estimate?:number; status?:string; allDay?:string; recurrence?:string; [key:string]:any }
type Block = { title:string; date:string; start:number; end:number; draft:boolean }

function clockMinutes(value:string):number|null {
  if(value==='24:00')return 1440
  const match=value.match(/^(\\d{1,2}):(\\d{2})$/)
  if(!match)return null
  const hour=Number(match[1]),minute=Number(match[2])
  if(hour<0||hour>23||minute<0||minute>59)return null
  return hour*60+minute
}
function blockForRecord(record:ScheduledRecord,date:string):Block|null {
  if(['Completed','Cancelled','Deferred'].includes(record.status||''))return null
  let startTime='',endTime='',duration=Number(record.durationMinutes||record.estimate)||60
  if(record.kind==='task'){
    if(!taskOccursOnDate(record as any,date))return null
    const start=String(record.start||'')
    const end=String(record.end||'')
    if(start.includes('T')){
      const startDate=start.slice(0,10),endDate=end.includes('T')?end.slice(0,10):startDate
      startTime=date>startDate?'00:00':start.slice(11,16)
      endTime=date<endDate?'24:00':end.includes('T')?end.slice(11,16):''
      if(endTime){const a=clockMinutes(startTime),b=clockMinutes(endTime);if(a!==null&&b!==null&&b>a)duration=b-a}
    }else{
      startTime=String(record.time||'')
      if(end.match(/^\\d{1,2}:\\d{2}$/))endTime=end
    }
  }else if(record.kind==='event'){
    if(!eventOccursOnDate(record as any,date)||record.allDay==='Yes')return null
    const startDate=String(record.date||date),endDate=String(record.endDate||record.date||date)
    startTime=date>startDate?'00:00':String(record.start||'')
    endTime=date<endDate?'24:00':String(record.end||'')
    if(endTime){const a=clockMinutes(startTime),b=clockMinutes(endTime);if(a!==null&&b!==null&&b>a)duration=b-a}
  }else return null
  const start=clockMinutes(startTime)
  if(start===null)return null
  const end=endTime?clockMinutes(endTime):null
  if(end!==null&&end>start)duration=end-start
  duration=Math.max(1,Math.min(1440,duration))
  return{title:String(record.title||'Untitled commitment'),date,start,end:start+duration,draft:false}
}

export function findScheduleConflicts(drafts:DraftBlock[],records:ScheduledRecord[]):string[] {
  const blocks:Block[]=[]
  for(const draft of drafts){
    const start=clockMinutes(String(draft.time||''))
    if(start===null)continue
    const duration=Math.max(1,Math.min(1440,Number(draft.durationMinutes)||60))
    blocks.push({title:draft.title,date:draft.date,start,end:start+duration,draft:true})
  }
  for(const draft of drafts){
    for(const record of records){
      if(record.kind!=='task'&&record.kind!=='event')continue
      const block=blockForRecord(record,draft.date)
      if(block)blocks.push(block)
    }
  }
  const conflicts=new Set<string>()
  for(let i=0;i<blocks.length;i++)for(let j=i+1;j<blocks.length;j++){
    const a=blocks[i],b=blocks[j]
    if(!a.draft&&!b.draft)continue
    if(a.date!==b.date)continue
    if(a.start<b.end&&b.start<a.end)conflicts.add(a.title+' overlaps '+b.title+' on '+a.date)
  }
  return [...conflicts]
}

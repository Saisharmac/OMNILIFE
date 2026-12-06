import { useEffect, useMemo, useRef, useState } from 'react'
import { Activity, Bot, Check, Mic, MicOff, Send, ShieldCheck, Sparkles, Volume2, VolumeX } from 'lucide-react'
import type { RecordBase } from './db'
import { addRecord, updateRecord } from './db'

type Props = { records: RecordBase[]; ready: boolean; onRefresh: () => Promise<void>; onNotice: (message: string) => void }
type DraftTask = { title: string; date: string; priority: string }
type SpeechRecognitionLike = { lang: string; interimResults: boolean; continuous: boolean; onresult: ((event: any) => void) | null; onerror: ((event: any) => void) | null; onend: (() => void) | null; start: () => void; stop: () => void; abort: () => void }

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
const tomorrow = () => { const d = new Date(); d.setDate(d.getDate()+1); return iso(d) }
const clean = (s: string) => s.trim().replace(/^(please |jarvis )/i,'').replace(/[.!?]+$/,'')
const localStyle: React.CSSProperties = { background:'linear-gradient(135deg,rgba(14,165,233,.12),rgba(99,102,241,.10))', border:'1px solid var(--line,#263244)', borderRadius:18, padding:18, marginBottom:14 }

export default function JarvisCommandCentre({ records, ready, onRefresh, onNotice }: Props) {
  const [input,setInput]=useState('')
  const [listening,setListening]=useState(false)
  const [speaking,setSpeaking]=useState(false)
  const [voiceError,setVoiceError]=useState('')
  const [messages,setMessages]=useState<{role:'jarvis'|'you';text:string}[]>([{role:'jarvis',text:'I am online. We can plan tomorrow, review your commitments, or check in on today. What would you like to do?'}])
  const [draft,setDraft]=useState<DraftTask[]>([])
  const [checkIn,setCheckIn]=useState<RecordBase|null>(null)
  const [checkInAnswer,setCheckInAnswer]=useState('')
  const [aiConsent,setAiConsent]=useState(false)
  const [aiBusy,setAiBusy]=useState(false)
  const recognition=useRef<SpeechRecognitionLike|null>(null)
  const nextCheckAt=useRef(0)
  const active=useRef(true)
  const today=iso(new Date())
  const tomorrowTasks=useMemo(()=>records.filter(r=>r.kind==='task'&&r.date===tomorrow()&&!['Completed','Cancelled'].includes(r.status||'')),[records])
  const openTasks=useMemo(()=>records.filter(r=>r.kind==='task'&&!['Completed','Cancelled','Deferred'].includes(r.status||'Not started')),[records])
  const habits=useMemo(()=>records.filter(r=>r.kind==='setting'&&r.title==='habit-definition'&&r.value?.active!==false),[records])

  useEffect(()=>{active.current=true;return()=>{active.current=false;recognition.current?.abort();if('speechSynthesis'in window)window.speechSynthesis.cancel()}},[])
  useEffect(()=>{if(!ready)return;const history=records.filter(r=>r.kind==='setting'&&r.title==='jarvis-message').sort((a,b)=>String(a.value?.createdAt||a.createdAt).localeCompare(String(b.value?.createdAt||b.createdAt))).slice(-30).map(r=>({role:r.value?.role==='you'?'you' as const:'jarvis' as const,text:String(r.value?.text||'')}));if(history.length)setMessages(history)},[ready])
  useEffect(()=>{
    let stopped=false
    const evaluate=async()=>{
      if(stopped||!ready||document.visibilityState==='hidden'||checkIn)return
      const pref=records.find(r=>r.kind==='setting'&&r.title==='jarvis-preferences')?.value||{}
      if(pref.paused||pref.proactiveEnabled===false)return
      const hour=new Date().getHours()
      const start=Number(pref.windowStart??9),end=Number(pref.windowEnd??21)
      if(hour<start||hour>=end)return
      const key='jarvis-next-checkin'
      const saved=records.find(r=>r.kind==='setting'&&r.title===key)
      const due=Math.max(Number(saved?.value?.at||0),nextCheckAt.current)
      if(due&&Date.now()<due)return
      const snooze=records.find(r=>r.kind==='setting'&&r.title==='jarvis-checkin-snooze')?.value?.until
      if(snooze&&Date.now()<new Date(snooze).getTime())return
      const planPromptKey=`jarvis-plan-prompt-${tomorrow()}`
      if(hour>=19&&hour<21&&!records.some(r=>r.kind==='setting'&&r.title===planPromptKey)){
        const now=new Date().toISOString()
        setCheckIn({id:planPromptKey,kind:'setting',title:'Prepare tomorrow’s plan',value:{planPrompt:true},createdAt:now,updatedAt:now} as RecordBase)
        await addRecord({kind:'setting',title:planPromptKey,date:today,value:{shownAt:now}})
        return
      }
      const candidates=openTasks.filter(t=>t.date===today||t.date===tomorrow()).slice(0,12)
      const dayHabits=habits.filter(h=>!records.some(r=>r.kind==='setting'&&r.title===`habit-log-${h.id}-${today}`&&r.value?.completed))
      const pick=candidates[0]||null
      if(pick){setCheckIn(pick);setCheckInAnswer('');await addRecord({kind:'setting',title:'jarvis-checkin-shown',date:today,value:{itemId:pick.id,shownAt:new Date().toISOString()}})}
      else if(dayHabits.length){const habit=dayHabits[0];setCheckIn({id:habit.id,kind:'setting',title:habit.value.name||'Habit',value:{habitId:habit.id},createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()} as RecordBase);setCheckInAnswer('')}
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

  useEffect(()=>{if(checkIn)onNotice(checkIn.value?.planPrompt?'JARVIS is ready to plan tomorrow. Open the JARVIS workspace.':`JARVIS check-in: Did you complete “${checkIn.title}”? Open the JARVIS workspace to respond.`)},[checkIn?.id])
  function say(text:string){
    if(!('speechSynthesis'in window)){setVoiceError('Speech playback is not supported in this browser.');return}
    window.speechSynthesis.cancel()
    const utterance=new SpeechSynthesisUtterance(text)
    utterance.rate=1;utterance.pitch=1
    utterance.onstart=()=>setSpeaking(true)
    utterance.onend=()=>setSpeaking(false)
    utterance.onerror=()=>setSpeaking(false)
    window.speechSynthesis.speak(utterance)
  }
  function listen(){
    const w=window as any
    const Speech=w.SpeechRecognition||w.webkitSpeechRecognition
    if(!Speech){setVoiceError('Voice input is unavailable here. Use the text command box; voice playback may still work.');return}
    try{
      recognition.current?.abort()
      const instance=new Speech() as SpeechRecognitionLike
      instance.lang='en-IN';instance.interimResults=false;instance.continuous=false
      instance.onresult=(event:any)=>{const transcript=String(event.results?.[0]?.[0]?.transcript||'').trim();if(transcript){setInput(transcript);void handle(transcript)}}
      instance.onerror=(event:any)=>{setListening(false);setVoiceError(event.error==='not-allowed'?'Microphone permission was denied. Allow microphone access in browser site settings, then try again.':`Voice input stopped: ${event.error||'unknown error'}`)}
      instance.onend=()=>setListening(false)
      recognition.current=instance;setVoiceError('');setListening(true);instance.start()
    }catch{setListening(false);setVoiceError('Could not start the microphone. Check browser permission and try again.')}
  }
  function stopVoice(){recognition.current?.stop();setListening(false);if('speechSynthesis'in window)window.speechSynthesis.cancel();setSpeaking(false)}
  async function persistMessage(role:'jarvis'|'you',text:string){
    setMessages(old=>[...old,{role,text}].slice(-30))
    await addRecord({kind:'setting',title:'jarvis-message',date:today,value:{role,text,createdAt:new Date().toISOString()}})
  }
  function parseTasks(text:string):DraftTask[]{
    const parts=text.split(/[,;\n]|\band then\b|\balso\b/i).map(clean).filter(Boolean)
    return parts.map(title=>({title:title.replace(/^(tomorrow|i will|i'll|need to|want to|add|create)\s+/i,''),date:tomorrow(),priority:/urgent|important|must/i.test(title)?'High':'Medium'})).filter(x=>x.title.length>1).slice(0,12)
  }
  async function handle(raw:string){
    const text=clean(raw);if(!text)return
    await persistMessage('you',text)
    const lower=text.toLowerCase()
    if(/plan tomorrow|tomorrow plan|prepare tomorrow|tomorrow's plan|what.*tomorrow/i.test(lower)){
      const list=parseTasks(text.replace(/plan tomorrow|tomorrow plan|prepare tomorrow|tomorrow's plan/ig,''))
      setDraft(list)
      const habitNames=habits.map(h=>String(h.value?.name||'')).filter(Boolean)
      const response=list.length?`I drafted ${list.length} item(s) for tomorrow. Review them below; nothing is saved until you approve. Your tracked habits include ${habitNames.length?habitNames.join(', '):'none yet'}; mention any habits or activities you want to include.`:`Let's build tomorrow's plan. Tell me your work tasks, appointments, activities, workouts and habits, separated by commas. I will prepare a draft for your approval. Your current tracked habits: ${habitNames.length?habitNames.join(', '):'none yet'}.`
      await persistMessage('jarvis',response);say(response);return
    }
    if(/what.*(tasks|plan|schedule).*(today)|today.*(tasks|plan|schedule)/i.test(lower)){
      const list=openTasks.filter(t=>t.date===today)
      const response=list.length?`You have ${list.length} open task(s) for today: ${list.slice(0,5).map(t=>t.title).join('; ')}.`:'I do not see any open tasks dated today.'
      await persistMessage('jarvis',response);say(response);return
    }
    if(/what.*tomorrow|tomorrow.*(tasks|schedule)/i.test(lower)){
      const response=tomorrowTasks.length?`Tomorrow has ${tomorrowTasks.length} open task(s): ${tomorrowTasks.slice(0,6).map(t=>t.title).join('; ')}.`:'Tomorrow is currently clear. Say “plan tomorrow” to create a draft.'
      await persistMessage('jarvis',response);say(response);return
    }
    if(/help|what can you do/i.test(lower)){
      const response='I can prepare tomorrow’s task list, read today’s and tomorrow’s commitments, and check in on habits and planned tasks. I will ask before changing your records.'
      await persistMessage('jarvis',response);say(response);return
    }
    const response='I have captured that in our local conversation. I do not have a safe, verified action for that command yet. Try “plan tomorrow”, “what are my tasks today?”, or “what is scheduled tomorrow?”.'
    await persistMessage('jarvis',response);say(response)
  }
  async function send(){const text=input;setInput('');await handle(text)}
  async function askGemini(){
    const text=input.trim();if(!text||aiBusy)return
    if(!aiConsent){setVoiceError('Approve the one-message Gemini disclosure before sending.');return}
    const config=records.find(r=>r.kind==='setting'&&r.title==='nutrition-ai-key')?.value||{}
    const key=String(config.key||'').trim()
    if(!key){setVoiceError('No local Gemini key found. Add it in Nutrition → Food Intelligence Studio.');setAiConsent(false);return}
    const model=String(config.model||'gemini-2.5-flash')
    setInput('');setAiBusy(true);setVoiceError('')
    await persistMessage('you',text)
    try{
      const prompt='You are JARVIS, a helpful personal productivity assistant. Respond naturally and concisely. You may help the user reason, plan, organise and reflect. Do not claim to have changed app records or performed external actions. If a change is requested, describe a proposed action and tell the user to use the local approval workflow. Do not provide medical diagnoses or personalised investment recommendations. User message: '+text
      const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent?key='+encodeURIComponent(key),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.45,maxOutputTokens:700}})})
      const payload=await response.json()
      if(!response.ok)throw new Error(payload.error?.message||'Gemini request failed.')
      const answer=payload.candidates?.[0]?.content?.parts?.map((p:any)=>p.text||'').join('\\n').trim()
      if(!answer)throw new Error('Gemini returned an empty response.')
      await persistMessage('jarvis',answer);say(answer)
    }catch(error){const message=error instanceof Error?error.message:'Gemini request failed.';setVoiceError(message);await persistMessage('jarvis','I could not reach Gemini: '+message)}
    finally{setAiBusy(false);setAiConsent(false)}
  }
  async function approvePlan(){
    if(!draft.length)return
    for(const item of draft)await addRecord({kind:'task',title:item.title,date:item.date,status:'Not started',priority:item.priority,category:'Personal',source:'jarvis-approved-plan'})
    setDraft([]);await onRefresh()
    const response='Tomorrow’s plan has been saved to your local tasks. I will check in while OMNILIFE is active, within your configured check-in window.'
    await persistMessage('jarvis',response);say(response);onNotice('JARVIS saved your approved plan for tomorrow.')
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
  async function dismissCheckIn(){setCheckIn(null);await addRecord({kind:'setting',title:'jarvis-checkin-snooze',date:today,value:{until:new Date(Date.now()+45*60000).toISOString()}});await onRefresh();onNotice('JARVIS check-in snoozed.')}
  async function savePreference(key:string,value:any){
    const old=records.find(r=>r.kind==='setting'&&r.title==='jarvis-preferences')
    const next={proactiveEnabled:true,windowStart:9,windowEnd:21,minIntervalMinutes:75,randomRangeMinutes:75,...old?.value,[key]:value}
    if(old)await updateRecord(old.id,{value:next});else await addRecord({kind:'setting',title:'jarvis-preferences',value:next})
    await onRefresh()
  }

  return <div>
    <section style={localStyle}>
      <div style={{display:'flex',justifyContent:'space-between',gap:12,alignItems:'center',flexWrap:'wrap'}}>
        <div><div className="eyebrow cyan">V11 · PERSONAL INTELLIGENCE</div><h2 style={{margin:'5px 0'}}>JARVIS <span style={{color:'#38bdf8'}}>ONLINE</span></h2><p className="muted-note" style={{margin:0}}>Voice-first command centre · local records · approval before changes</p></div>
        <div style={{display:'flex',gap:8,alignItems:'center'}}><span className="status"><span/>LOCAL</span><Bot size={30} color="#38bdf8"/></div>
      </div>
      <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:16}}>
        <button className={listening?'primary-btn':'secondary-btn'} onClick={listening?stopVoice:listen}><Mic size={16}/>{listening?'Listening…':'Talk to JARVIS'}</button>
        <button className="secondary-btn" onClick={()=>say('JARVIS is ready. What would you like to accomplish?')}><Volume2 size={16}/> Speak</button>
        <button className="secondary-btn" onClick={stopVoice}><VolumeX size={16}/> Stop audio</button>
      </div>
      {(listening||speaking)&&<p className="muted-note" aria-live="polite">{listening?'● Listening — speak now': '◖ Speaking — tap Stop audio to interrupt'}</p>}
      {voiceError&&<p role="status" className="muted-note">{voiceError}</p>}
    </section>
    <section className="panel">
      <div className="panel-title"><div><h3>Conversation</h3><p>Use voice or type naturally. Commands run locally unless you explicitly configure an AI request.</p></div></div>
      <div style={{display:'grid',gap:9,maxHeight:300,overflowY:'auto',padding:'4px 0'}} aria-live="polite">
        {messages.map((m,i)=><div key={i} style={{justifySelf:m.role==='you'?'end':'start',maxWidth:'90%',padding:'10px 13px',borderRadius:14,background:m.role==='you'?'rgba(56,189,248,.13)':'var(--surface,#0b1220)',border:'1px solid var(--line,#263244)'}}><small style={{display:'block',color:'#38bdf8',marginBottom:3}}>{m.role==='you'?'YOU':'JARVIS'}</small>{m.text}</div>)}
      </div>
      <div style={{display:'flex',gap:8,marginTop:14,flexWrap:'wrap'}}><input aria-label="Message JARVIS" value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')void send()}} placeholder="Say or type: plan tomorrow…" style={{flex:1,minWidth:0}}/><button className="primary-btn" onClick={()=>void send()} disabled={!input.trim()||aiBusy} aria-label="Send local command"><Send size={16}/> Local</button><button className="secondary-btn" onClick={()=>void askGemini()} disabled={!input.trim()||aiBusy}><Sparkles size={16}/>{aiBusy?'Thinking…':'Ask Gemini'}</button></div>
      <label style={{display:'flex',gap:8,alignItems:'flex-start',marginTop:10,fontSize:12,color:'var(--muted,#94a3b8)'}}><input type="checkbox" checked={aiConsent} onChange={e=>setAiConsent(e.target.checked)}/>I approve sending only the message above to Gemini for this request. No OMNILIFE records are attached.</label>
      <p className="muted-note" style={{marginTop:6}}>Gemini key: {records.some(r=>r.kind==='setting'&&r.title==='nutrition-ai-key'&&String(r.value?.key||'').trim())?'configured locally':'not configured'} · AI requests are sent only when you tap Ask Gemini with this approval enabled.</p>
    </section>
    {draft.length>0&&<section className="panel"><div className="panel-title"><div><h3>Tomorrow’s proposed plan</h3><p>Review before saving. These tasks are not yet in your records.</p></div></div>{draft.map((d,i)=><div key={i} className="compact-row"><span className="tag">{d.priority}</span><div className="row-grow"><b>{d.title}</b><small>{d.date}</small></div><button className="icon-btn" onClick={()=>setDraft(old=>old.filter((_,n)=>n!==i))} aria-label="Remove proposed task">×</button></div>)}<div style={{display:'flex',gap:8,marginTop:12}}><button className="primary-btn" onClick={()=>void approvePlan()}><ShieldCheck size={16}/> Approve and save plan</button><button className="secondary-btn" onClick={()=>setDraft([])}>Discard</button></div></section>}
    {checkIn&&<section className="panel" style={{borderColor:'#38bdf8'}}><div className="eyebrow cyan">{checkIn.value?.planPrompt?'EVENING PLANNING':'ACCOUNTABILITY CHECK-IN'}</div>{checkIn.value?.planPrompt?<><h3 style={{marginBottom:6}}>Ready to prepare tomorrow?</h3><p className="muted-note">Let’s capture tomorrow’s tasks, activities, workouts and habits.</p><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button className="primary-btn" onClick={()=>{setCheckIn(null);setInput('Plan tomorrow');void handle('Plan tomorrow')}}>Start planning</button><button className="secondary-btn" onClick={()=>void dismissCheckIn()}>Remind me later</button></div></>:<><h3 style={{marginBottom:6}}>Did you complete “{checkIn.title}”?</h3><p className="muted-note">Your answer is recorded locally. JARVIS will not assume completion.</p><div style={{display:'flex',gap:8,flexWrap:'wrap'}}>{['Done','Partly done','Not done'].map(x=><button key={x} className={x==='Done'?'primary-btn':'secondary-btn'} onClick={()=>void answerCheckIn(x)}><Check size={15}/>{x}</button>)}<button className="secondary-btn" onClick={()=>void dismissCheckIn()}>Snooze 45 min</button></div></>}</section>}
    <section className="panel"><div className="panel-title"><div><h3>Proactive check-ins</h3><p>Randomised prompts while this app is open and active. Browser background delivery is not guaranteed.</p></div></div>
      <div className="setting-row"><div><b>JARVIS check-ins</b><small>Ask about open tasks and habits during the day.</small></div><input type="checkbox" checked={records.find(r=>r.kind==='setting'&&r.title==='jarvis-preferences')?.value?.proactiveEnabled!==false} onChange={e=>void savePreference('proactiveEnabled',e.target.checked)}/></div>
      <div className="setting-row"><div><b>Quiet window</b><small>Start and end hours (24-hour local time).</small></div><div style={{display:'flex',gap:6}}><input aria-label="Check-in start hour" type="number" min="0" max="23" defaultValue={records.find(r=>r.kind==='setting'&&r.title==='jarvis-preferences')?.value?.windowStart??9} onBlur={e=>void savePreference('windowStart',Math.min(23,Math.max(0,Number(e.target.value)||0)))}/><input aria-label="Check-in end hour" type="number" min="1" max="24" defaultValue={records.find(r=>r.kind==='setting'&&r.title==='jarvis-preferences')?.value?.windowEnd??21} onBlur={e=>void savePreference('windowEnd',Math.min(24,Math.max(1,Number(e.target.value)||21)))}/></div></div>
      <div className="setting-row"><div><b>Check-in cadence</b><small>Random interval between {records.find(r=>r.kind==='setting'&&r.title==='jarvis-preferences')?.value?.minIntervalMinutes??75} and {Number(records.find(r=>r.kind==='setting'&&r.title==='jarvis-preferences')?.value?.minIntervalMinutes??75)+Number(records.find(r=>r.kind==='setting'&&r.title==='jarvis-preferences')?.value?.randomRangeMinutes??75)} minutes.</small></div><Activity size={18}/></div>
    </section>
    <p className="muted-note"><ShieldCheck size={14} style={{verticalAlign:'middle'}}/> All records stay in IndexedDB. Microphone starts only after you tap Talk. No always-on listening or wake word.</p>
  </div>
}

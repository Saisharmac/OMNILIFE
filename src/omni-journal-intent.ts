export type JournalIntent = { title: string; actual: string; category: string; durationMinutes: number; date: string }
export function parseJournalIntent(text:string,date:string):JournalIntent|null {
 const raw=text.trim(); const match=raw.match(/\\bfor\\s+(\\d+(?:\\.\\d+)?)\\s*(minutes?|mins?|hours?|hrs?)\\b/i)
 if(!match)return null
 const amount=Number(match[1]); const durationMinutes=Math.round(amount*(/hours?|hrs?/i.test(match[2])?60:1))
 if(!Number.isFinite(durationMinutes)||durationMinutes<=0||durationMinutes>1440)return null
 const lower=raw.toLowerCase()
 const category=/study|read|learn|course|chapter|practice/.test(lower)?'Learning':/work|office|meeting|project|email/.test(lower)?'Work':/run|walk|gym|workout|exercise|train|yoga/.test(lower)?'Exercise':/sleep|nap|rest/.test(lower)?'Rest / sleep':'Personal'
 let title=category==='Learning'?'Study / learning':category==='Work'?'Work session':category==='Exercise'?'Exercise session':category==='Rest / sleep'?'Rest':'Personal activity'
 const activity=raw.replace(/^\\s*(?:i\\s+)?(?:have\\s+)?/i,'').replace(/\\bfor\\s+\\d+(?:\\.\\d+)?\\s*(?:minutes?|mins?|hours?|hrs?)\\b/i,'').replace(/[,.!?]+$/,'').trim()
 if(activity.length>2)title=activity[0].toUpperCase()+activity.slice(1)
 return {title,actual:raw,category,durationMinutes,date}
}

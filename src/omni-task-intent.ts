export type ParsedTaskIntent = { title: string; date: string; priority: 'Low'|'Medium'|'High'|'Urgent'; time?: string; durationMinutes?: number }
const months: Record<string,number> = { jan:0,january:0,feb:1,february:1,mar:2,march:2,apr:3,april:3,may:4,jun:5,june:5,jul:6,july:6,aug:7,august:7,sep:8,september:8,oct:9,october:9,nov:10,november:10,dec:11,december:11 }
function validDate(year:number,month:number,day:number): string | undefined { const d=new Date(year,month,day); if(d.getFullYear()!==year||d.getMonth()!==month||d.getDate()!==day)return; return [year,String(month+1).padStart(2,'0'),String(day).padStart(2,'0')].join('-') }
function extractDate(text:string,today:string,tomorrow:string): {date:string;matched:string} {
 const relative=text.match(/\\b(today|tomorrow)\\b/i); if(relative)return {date:relative[1].toLowerCase()==='today'?today:tomorrow,matched:relative[0]}
 const iso=text.match(/\\b(20\\d{2})-(\\d{1,2})-(\\d{1,2})\\b/); if(iso){const date=validDate(Number(iso[1]),Number(iso[2])-1,Number(iso[3]));if(date)return {date,matched:iso[0]}}
 const dayMonth=text.match(/\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\s+(20\\d{2})\\b/i)
 if(dayMonth){const date=validDate(Number(dayMonth[3]),months[dayMonth[2].toLowerCase()],Number(dayMonth[1]));if(date)return {date,matched:dayMonth[0]}}
 const monthDay=text.match(/\\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\s+(\\d{1,2})(?:st|nd|rd|th)?[,]?\\s+(20\\d{2})\\b/i)
 if(monthDay){const date=validDate(Number(monthDay[3]),months[monthDay[1].toLowerCase()],Number(monthDay[2]));if(date)return {date,matched:monthDay[0]}}
 return {date:tomorrow,matched:''}
}
export function parseTaskIntent(raw:string,today:string,tomorrow:string): ParsedTaskIntent | null {
 let title=raw.trim(); if(!title)return null
 const priorityMatch=title.match(/\\b(urgent|high|medium|low)[ -]?priority\\b/i) || title.match(/\\bpriority\\s+(urgent|high|medium|low)\\b/i)
 const priority=(priorityMatch?.[1]||'medium').toLowerCase() as ParsedTaskIntent['priority'];
 const date=extractDate(title,today,tomorrow)
 const timeMatch=title.match(/\\b(?:starting\\s+at|start(?:ing)?\\s+at|from|at)\\s*(?:(?:in|the)\\s+)?(?:morning|afternoon|evening|night)?\\s*(\\d{1,2})(?::(\\d{2}))?\\s*(am|pm)\\b/i)
 let time:string|undefined
 if(timeMatch){let hour=Number(timeMatch[1]);const minute=Number(timeMatch[2]||0);if(minute<60){hour=timeMatch[3].toLowerCase()==='pm'?hour%12+12:hour%12;if(hour<24)time=String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0')}}
 const durationMatch=title.match(/\\bfor\\s+(\\d+)\\s*(min|mins|minutes|hr|hrs|hour|hours)\\b/i)
 const durationMinutes=durationMatch?Number(durationMatch[1])*(durationMatch[2].toLowerCase().startsWith('h')?60:1):undefined
 const called=title.match(/\\b(?:called|named)\\s+(.+?)(?=\\s+(?:by|due|deadline|starting|start|at|with)\\b|[,;]|$)/i)
 if(called)title=called[1]
 else title=title.replace(/^\\s*(?:please\\s+)?(?:(?:add|create|make)\\s+)?(?:a\\s+)?(?:new\\s+)?task\\s*/i,'').replace(/^\\s*(?:called|named)\\s+/i,'')
 title=title.replace(/\\b(?:by|due(?:\\s+date)?|deadline(?:\\s+on)?|on)\\s+(?:\\d{1,2}(?:st|nd|rd|th)?\\s+[A-Za-z]+\\s+20\\d{2}|[A-Za-z]+\\s+\\d{1,2}(?:st|nd|rd|th)?[,]?\\s+20\\d{2}|20\\d{2}-\\d{1,2}-\\d{1,2}|today|tomorrow)\\b/ig,' ')
 title=title.replace(/\\b(?:urgent|high|medium|low)[ -]?priority\\b/ig,' ').replace(/\\bpriority\\s+(?:urgent|high|medium|low)\\b/ig,' ')
 if(timeMatch)title=title.replace(timeMatch[0],' ')
 if(durationMatch)title=title.replace(durationMatch[0],' ')
 title=title.replace(/\\b(?:task|deadline|starting|start|in the morning|in morning)\\b/ig,' ').replace(/[,.!?;:]+/g,' ').replace(/\\s+/g,' ').trim()
 if(!title||title.length<2)return null
 return {title,date:date.date,priority:priority[0].toUpperCase()+priority.slice(1) as ParsedTaskIntent['priority'],time,durationMinutes}
}

import type { RecordBase } from './db'
import { toMinor } from './domain-finance'

export type OmniLocalSearchCategory = 'productivity' | 'finance' | 'nutrition' | 'memories'

export const omniLocalToolName = 'search_local_records'

const categoryKinds: Record<Exclude<OmniLocalSearchCategory,'memories'>, string[]> = {
  productivity: ['task','event','journal','idea'],
  finance: ['transaction','budget','loan','investment','goal'],
  nutrition: ['food','foodEntry'],
}

const stopWords = new Set(['the','and','for','with','from','what','when','where','which','show','find','search','my','me','did','have','has','was','were','are','how','much','many','this','that','your','last','month','week','today'])
const numberOrNull=(value:unknown):number|null=>value===null||value===undefined||value===''||!Number.isFinite(Number(value))?null:Number(value)
const moneyOrNull=(value:unknown,minor:unknown):number|null=>typeof minor==='number'&&Number.isSafeInteger(minor)?toMinor(value,minor)/100:numberOrNull(value)

function termsOf(value:string):string[] {
  return value.toLocaleLowerCase().normalize('NFKD').replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(term=>term.length>1&&!stopWords.has(term))
}

function safeFields(record:RecordBase, category:OmniLocalSearchCategory): Record<string, string | number | null> {
  if(category==='memories') {
    return { type:'approved memory', memory:String(record.value?.text||'').slice(0,240) }
  }
  if(category==='productivity') {
    return {
      type:record.kind,
      title:String(record.title||'').slice(0,100),
      date:record.date||null,
      status:record.status||null,
      priority:record.priority||null,
      category:record.category||null,
      time:record.start||record.time||null,
      durationMinutes:numberOrNull(record.durationMinutes),
    }
  }
  if(category==='finance') {
    if(record.kind==='transaction') return {
      type:record.transactionType||'transaction',
      title:String(record.title||'').slice(0,100),
      date:record.date||null,
      category:record.category||null,
      amount:moneyOrNull(record.amount,record.amountMinor),
      paymentMethod:record.paymentMethod||null,
    }
    if(record.kind==='budget') return {
      type:'budget',
      category:record.category||record.title||null,
      month:String(record.date||'').slice(0,7)||null,
      limit:moneyOrNull(record.limit,record.limitMinor),
    }
    if(record.kind==='loan') return {
      type:'loan',
      title:String(record.title||'').slice(0,100),
      outstanding:moneyOrNull(record.outstanding,record.outstandingMinor),
      emi:moneyOrNull(record.emi,record.emiMinor),
    }
    if(record.kind==='investment') return {
      type:'investment',
      title:String(record.title||'').slice(0,100),
      date:record.date||null,
      category:record.category||null,
    }
    return {
      type:'goal',
      title:String(record.title||'').slice(0,100),
      date:record.date||null,
      status:record.status||null,
    }
  }
  return {
    type:record.kind,
    title:String(record.title||'').slice(0,100),
    date:record.date||null,
    meal:record.meal||null,
    quantity:numberOrNull(record.quantity),
    calories:numberOrNull(record.calories),
    protein:numberOrNull(record.protein),
    carbs:numberOrNull(record.carbs),
    fat:numberOrNull(record.fat),
  }
}

function categoryRecords(records:RecordBase[],category:OmniLocalSearchCategory):RecordBase[] {
  if(category==='memories') return records.filter(record=>record.kind==='setting'&&record.title==='jarvis-memory-item')
  const kinds=categoryKinds[category]
  return records.filter(record=>kinds.includes(record.kind))
}

export function searchOptInLocalRecords(records:RecordBase[],category:OmniLocalSearchCategory,query:string,limit=5):Record<string,unknown>[] {
  const safeQuery=String(query||'').trim().slice(0,100)
  const terms=termsOf(safeQuery)
  if(!terms.length)return []
  const matches=categoryRecords(records,category).map(record=>{
    const fields=safeFields(record,category)
    const searchable=Object.values(fields).filter(value=>value!==null&&value!==undefined).join(' ').toLocaleLowerCase()
    const title=String(record.title||'').toLocaleLowerCase()
    const score=terms.reduce((total,term)=>total+(title.includes(term)?4:searchable.includes(term)?1:0),0)
    return {record,fields,score}
  }).filter(match=>match.score>0)
   .sort((a,b)=>b.score-a.score||String(b.record.date||b.record.updatedAt).localeCompare(String(a.record.date||a.record.updatedAt)))
   .slice(0,Math.max(1,Math.min(5,Math.floor(limit)||5)))
  return matches.map(match=>match.fields)
}

export function omniLocalToolDeclaration(categories:OmniLocalSearchCategory[]) {
  const unique=[...new Set(categories)]
  return {
    functionDeclarations:[{
      name:omniLocalToolName,
      description:'Read-only search of the specific OMNILIFE local data category the user explicitly approved. Never infer or request another category. Returns at most five redacted summaries and cannot change data.',
      parameters:{
        type:'OBJECT',
        properties:{
          query:{type:'STRING',description:'Short search phrase based on the user request.'},
          category:{type:'STRING',enum:unique,description:'One category from the user-approved list.'},
        },
        required:['query','category'],
      },
    }],
  }
}

export function executeOmniLocalTool(name:string,args:unknown,records:RecordBase[],allowedCategories:OmniLocalSearchCategory[]):Record<string,unknown> {
  if(name!==omniLocalToolName)return {ok:false,error:'Unknown tool. No action was performed.'}
  const input=(args&&typeof args==='object'?args:{}) as Record<string,unknown>
  const category=String(input.category||'') as OmniLocalSearchCategory
  if(!allowedCategories.includes(category))return {ok:false,error:'That local data category was not approved for this request.'}
  const query=String(input.query||'').trim()
  if(query.length<2)return {ok:false,error:'Provide a more specific search phrase.'}
  if(query.length>100)return {ok:false,error:'Search phrase is too long. Use at most 100 characters.'}
  const results=searchOptInLocalRecords(records,category,query,5)
  return {ok:true,category,count:results.length,results}
}

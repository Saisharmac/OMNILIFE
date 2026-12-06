import type { RecordBase } from './db'
import { toMinor } from './domain-finance'

export type BudgetDraft={
  category:string
  title:string
  limit:number
  limitMinor:number
  month:string
  sourceText:string
  defaultedMonth:boolean
}
export type BudgetCapture=
  | {status:'not-budget'}
  | {status:'missing';missing:string[]}
  | {status:'already-exists';category:string;month:string;budgetId:string;limitMinor:number}
  | {status:'ready';draft:BudgetDraft}

const categories=[
  {name:'Food',terms:['food','groceries','grocery','restaurant','dining']},
  {name:'Transport',terms:['transport','fuel','petrol','diesel','cab','uber','ola','bus','metro']},
  {name:'Shopping',terms:['shopping','clothes','electronics']},
  {name:'Housing',terms:['housing','rent']},
  {name:'Utilities',terms:['utilities','electricity','internet','mobile bill']},
  {name:'Healthcare',terms:['healthcare','medical','medicine','hospital']},
  {name:'Education',terms:['education','course','books','tuition']},
  {name:'Entertainment',terms:['entertainment','movie','games']},
  {name:'Travel',terms:['travel','hotel','flight']},
  {name:'Subscriptions',terms:['subscriptions','subscription','netflix','spotify']},
  {name:'Personal',terms:['personal']}
]
const normalize=(text:string)=>text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ')
const monthNames=['january','february','march','april','may','june','july','august','september','october','november','december']
function parseMonth(text:string,today:string):{month:string;defaulted:boolean}|null{
  const iso=text.match(/\b(\d{4})-(\d{2})\b/)
  if(iso){
    const monthNumber=Number(iso[2])
    if(monthNumber<1||monthNumber>12)return null
    return {month:iso[1]+'-'+iso[2],defaulted:false}
  }
  const named=text.match(/\b(january|february|march|april|may|june|july|august|september|october|november|december)(?:\s+(20\d{2}))?\b/i)
  if(named){
    const number=monthNames.indexOf(named[1].toLowerCase())+1
    const year=Number(named[2]||today.slice(0,4))
    return {month:String(year).padStart(4,'0')+'-'+String(number).padStart(2,'0'),defaulted:!named[2]}
  }
  return {month:today.slice(0,7),defaulted:true}
}
function parseAmount(text:string):number|null{
  const patterns=[
    /(?:₹|\b(?:rs\.?|inr)\s*)([\d,]+(?:\.\d{1,2})?)/i,
    /\bbudget\s+(?:of\s+)?([\d,]+(?:\.\d{1,2})?)(?=\s|$)/i,
    /([\d,]+(?:\.\d{1,2})?)\s*(?:rupees?|rs\.?|inr)\b/i
  ]
  const value=patterns.map(pattern=>text.match(pattern)?.[1]).find(Boolean)
  if(!value)return null
  const amount=Number(value.replace(/,/g,''))
  if(!Number.isFinite(amount)||amount<=0||!Number.isSafeInteger(Math.round(amount*100)))return null
  return amount
}
function parseCategory(text:string):string|undefined{
  const q=normalize(text)
  const matches=categories.filter(category=>category.terms.some(term=>
    (' '+q+' ').includes(' '+normalize(term)+' ')
  ))
  return matches.length===1?matches[0].name:undefined
}
export function parseBudgetIntent(records:RecordBase[],text:string,today:string):BudgetCapture{
  const lower=text.toLowerCase()
  const create=/\b(?:set|create|add|make|allocate|assign)\b/.test(lower)
  if(!create||! /\bbudget\b/.test(lower))return {status:'not-budget'}
  const category=parseCategory(text)
  const amount=parseAmount(text)
  const month=parseMonth(text,today)
  const missing:string[]=[]
  if(!category)missing.push('budget category')
  if(amount===null)missing.push('monthly limit')
  if(!month)missing.push('valid month')
  if(missing.length)return {status:'missing',missing}
  const normalizedCategory=category!
  const existing=records.filter(record=>record.kind==='budget'&&
    String(record.category||record.title||'').toLowerCase()===normalizedCategory.toLowerCase()&&
    String(record.date||'').slice(0,7)===month!.month
  )
  if(existing.length){
    const item=existing[0]
    return {status:'already-exists',category:normalizedCategory,month:month!.month,budgetId:item.id,limitMinor:toMinor(item.limit,item.limitMinor)}
  }
  return {status:'ready',draft:{
    category:normalizedCategory,title:normalizedCategory,limit:amount!,limitMinor:Math.round(amount!*100),
    month:month!.month,sourceText:text,defaultedMonth:month!.defaulted
  }}
}

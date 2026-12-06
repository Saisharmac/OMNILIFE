import type {RecordBase} from './db'

export type FinanceTransactionType='Income'|'Expense'|'Transfer'
export type FinanceTransactionDraft={
  transactionType:FinanceTransactionType
  title:string
  amount:number
  amountMinor:number
  accountId:string
  accountName:string
  toAccountId?:string
  toAccountName?:string
  paymentMethod?:string
  category:string
  date:string
  sourceText:string
}
export type FinanceCapture=
  | {status:'ready';draft:FinanceTransactionDraft}
  | {status:'not-finance'}
  | {status:'missing';transactionType:FinanceTransactionType;missing:string[];choices?:string[]}

const normalize=(value:string)=>value.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ')
const moneyMinor=(value:string)=>Math.round(Number(value.replace(/,/g,''))*100)

function localDate(date=new Date()):string{
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`
}
function isValidLocalDate(value:string):boolean{
  const parsed=new Date(value+'T12:00:00')
  return !Number.isNaN(parsed.getTime())&&localDate(parsed)===value
}
function parseDate(text:string,today:string):string{
  const iso=text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/)
  if(iso)return `${iso[1]}-${iso[2]}-${iso[3]}`
  if(/\byesterday\b/i.test(text)){const d=new Date(`${today}T12:00:00`);d.setDate(d.getDate()-1);return localDate(d)}
  return today
}
function extractAmount(text:string):number|null{
  const currency=text.match(/(?:₹|\b(?:rs\.?|inr)\s*)([\d,]+(?:\.\d{1,2})?)/i)
  const afterVerb=text.match(/\b(?:spent|paid|received|earned|salary|income|expense|transfer(?:red)?)\s+(?:of\s+)?(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d{1,2})?)/i)
  const beforeCurrency=text.match(/([\d,]+(?:\.\d{1,2})?)\s*(?:rupees?|rs\.?|inr)\b/i)
  const value=currency?.[1]||beforeCurrency?.[1]||afterVerb?.[1]
  if(!value)return null
  const parsed=Number(value.replace(/,/g,''))
  return Number.isFinite(parsed)&&parsed>0&&Number.isSafeInteger(moneyMinor(value))?parsed:null
}
const categories=[
  {name:'Food',words:['food','groceries','grocery','restaurant','dinner','lunch']},
  {name:'Transport',words:['transport','fuel','petrol','diesel','cab','uber','ola','bus','metro']},
  {name:'Shopping',words:['shopping','clothes','electronics']},
  {name:'Housing',words:['rent','housing']},
  {name:'Utilities',words:['electricity','internet','mobile bill','utilities']},
  {name:'Healthcare',words:['healthcare','medical','medicine','hospital']},
  {name:'Education',words:['education','course','books','tuition']},
  {name:'Entertainment',words:['entertainment','movie','games']},
  {name:'Travel',words:['travel','hotel','flight']},
  {name:'Subscriptions',words:['subscription','netflix','spotify']},
  {name:'Personal',words:['personal']},
  {name:'Salary',words:['salary','payroll']},
  {name:'Business',words:['business','client payment']},
  {name:'Investment',words:['investment','mutual fund','stocks']},
  {name:'Dividends',words:['dividend']},
  {name:'Capital gains',words:['capital gain']},
  {name:'Interest income',words:['interest income']},
  {name:'Investment loss',words:['investment loss']},
  {name:'Investment fees',words:['investment fee']}
]
function resolveCategory(text:string):string{
  const q=normalize(text)
  return categories.find(category=>category.words.some(word=>q.includes(normalize(word))))?.name||'Other'
}
function resolveTitle(text:string,transactionType:FinanceTransactionType,category:string):string{
  if(transactionType==='Transfer')return 'Account transfer'
  const pattern=transactionType==='Expense'
    ? /\b(?:on|for|towards)\s+(.+?)(?=\s+(?:from|using|via|in|dated)\b|$)/i
    : /\b(?:for|as)\s+(.+?)(?=\s+(?:from|into|in|on|dated)\b|$)/i
  const extracted=text.match(pattern)?.[1]?.replace(/[.!?]+$/,'').trim()
  const title=extracted||(category!=='Other'?category:transactionType)
  return title.slice(0,64).replace(/^\w/,letter=>letter.toUpperCase())
}
function paymentMethodFrom(text:string):string|undefined{
  if(/\bupi\b/i.test(text))return 'UPI'
  if(/\bneft\b/i.test(text))return 'NEFT'
  if(/\bimps\b/i.test(text))return 'IMPS'
  if(/\brtgs\b/i.test(text))return 'RTGS'
  if(/\bdebit\s+card\b/i.test(text))return 'Card'
  if(/\bcredit\s+card\b/i.test(text))return 'Card'
  if(/\bcash\b/i.test(text))return 'Cash'
  if(/\bwallet\b/i.test(text))return 'Wallet'
  if(/\bcard\b/i.test(text))return 'Card'
  if(/\bbank\s+transfer\b/i.test(text))return 'Bank transfer'
  return undefined
}
function accountMentionFrom(text:string):string{
  const match=text.match(/\bfrom\s+(.+?)(?=\s+(?:on|dated|at|for|with|using|via|by|through)\b|[,;.]|$)/i)
  return (match?.[1]||text).trim()
}
const paymentTokens=new Set(['upi','cash','card','debit','credit','wallet','neft','imps','rtgs','bank','transfer'])
function tokenEquivalent(left:string,right:string):boolean{
  return left===right||(left.length>=4&&right.startsWith(left))||(right.length>=4&&left.startsWith(right))
}
function accountMatches(text:string,accounts:RecordBase[],aliases:RecordBase[]=[]):RecordBase[]{
  const q=normalize(text)
  const exact=accounts.filter(account=>{
    const name=normalize(account.title)
    return name.length>0&&(` ${q} `).includes(` ${name} `)
  })
  if(exact.length){
    const longest=Math.max(...exact.map(account=>normalize(account.title).length))
    return exact.filter(account=>normalize(account.title).length===longest)
  }
  const matchingAliases=aliases.filter(record=>{
    const alias=normalize(String(record.value?.alias||''))
    return alias.length>0&&(` ${q} `).includes(` ${alias} `)
  })
  if(matchingAliases.length){
    const aliasTargets=matchingAliases.map(record=>accounts.find(account=>account.id===record.value?.targetId)).filter((account):account is RecordBase=>!!account)
    return [...new Map(aliasTargets.map(account=>[account.id,account])).values()]
  }
  const queryTokens=normalize(text).split(' ').filter(word=>word&&!paymentTokens.has(word)&&!['from','the','my','account'].includes(word))
  if(!queryTokens.length)return []
  return accounts.filter(account=>{
    const titleTokens=normalize(account.title).split(' ').filter(Boolean)
    const meaningful=titleTokens.filter(word=>!paymentTokens.has(word)&&!['the','my','account'].includes(word))
    return queryTokens.every(queryWord=>meaningful.some(titleWord=>tokenEquivalent(queryWord,titleWord)))
  }).sort((a,b)=>normalize(b.title).length-normalize(a.title).length)
}

export function parseFinanceIntent(records:RecordBase[],text:string,today=localDate()):FinanceCapture{
  const lower=text.toLowerCase()
  const transfer=/\b(?:transfer|transferred|move|moved)\b/.test(lower)
  const expense=/\b(?:spent|spend|paid|pay|bought|purchased|expense|cost)\b/.test(lower)
  const income=/\b(?:received|earned|salary|income|credited|got paid)\b/.test(lower)
  if(!transfer&&!expense&&!income)return {status:'not-finance'}
  const transactionType:FinanceTransactionType=transfer?'Transfer':expense?'Expense':'Income'
  if(!transfer&&expense&&income)return {status:'missing',transactionType,missing:['whether this is income or expense']}
  const missing:string[]=[]
  const amount=extractAmount(text)
  if(amount===null)missing.push('amount')
  const transactionDate=parseDate(text,today)
  if(!isValidLocalDate(transactionDate))missing.push('valid date')
  const accounts=records.filter(record=>record.kind==='account')
  const aliases=records.filter(record=>record.kind==='setting'&&record.title==='omni-alias'&&record.value?.active!==false&&record.value?.domain==='finance-account')
  let source:RecordBase|undefined
  let destination:RecordBase|undefined
  const choices:string[]=[]
  if(transfer){
    const from=text.match(/\bfrom\s+(.+?)(?=\s+to\s+|$)/i)?.[1]
    const to=text.match(/\bto\s+(.+?)(?=\s+(?:on|dated|for|with|using)\b|$)/i)?.[1]
    const sourceMatches=from?accountMatches(from,accounts,aliases):[]
    const destinationMatches=to?accountMatches(to,accounts,aliases):[]
    source=sourceMatches.length===1?sourceMatches[0]:undefined
    destination=destinationMatches.length===1?destinationMatches[0]:undefined
    if(!source)missing.push(sourceMatches.length>1?'source account (ambiguous)':'source account')
    if(!destination)missing.push(destinationMatches.length>1?'destination account (ambiguous)':'destination account')
    if(sourceMatches.length>1)choices.push(...sourceMatches.map(item=>item.title))
    if(destinationMatches.length>1)choices.push(...destinationMatches.map(item=>item.title))
    if(source&&destination&&source.id===destination.id)missing.push('two different accounts')
  }else{
    const mention=accountMentionFrom(text)
    const matches=accountMatches(mention,accounts,aliases)
    if(matches.length===1)source=matches[0]
    else if(matches.length>1){missing.push('account (ambiguous)');choices.push(...matches.map(item=>item.title))}
    else missing.push('account')
  }
  if(missing.length)return {status:'missing',transactionType,missing,choices:choices.length?[...new Set(choices)]:undefined}
  const amountMinor=moneyMinor(String(amount))
  return {status:'ready',draft:{
    transactionType,title:resolveTitle(text,transactionType,resolveCategory(text)),amount:amount!,amountMinor,
    accountId:source!.id,accountName:source!.title,
    ...(transfer?{toAccountId:destination!.id,toAccountName:destination!.title}:{}),
    paymentMethod:paymentMethodFrom(text),
    category:resolveCategory(text),date:transactionDate,sourceText:text
  }}
}

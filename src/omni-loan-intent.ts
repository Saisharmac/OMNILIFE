import type {RecordBase} from './db'

export type LoanDraft={
  title:string
  principal:number
  outstanding:number
  interest:number
  emi:number
  lender?:string
  frequency:'Monthly'|'Weekly'|'Quarterly'|'Yearly'
  sourceText:string
  defaultedFrequency:boolean
}
export type LoanCapture=
  | {status:'not-loan'}
  | {status:'missing';missing:string[]}
  | {status:'invalid';reason:string}
  | {status:'ready';draft:LoanDraft}

function amountValue(text:string):number|null{
  const match=text.match(/(?:₹|\b(?:rs\.?|inr)\s*)?([\d,]+(?:\.\d{1,2})?)\s*(crores?|cr|lakhs?|lacs?|lac|l|k)?/i)
  if(!match)return null
  let amount=Number(match[1].replace(/,/g,''))
  const unit=String(match[2]||'').toLowerCase()
  if(unit.startsWith('crore')||unit==='cr')amount*=10000000
  else if(unit.startsWith('lakh')||unit.startsWith('lac')||unit==='l')amount*=100000
  else if(unit==='k')amount*=1000
  if(!Number.isFinite(amount)||amount<=0||!Number.isSafeInteger(Math.round(amount*100)))return null
  return Math.round(amount*100)/100
}
function captureAmount(text:string,patterns:RegExp[]):number|null{
  for(const pattern of patterns){
    const found=text.match(pattern)
    if(found?.[1]){
      const value=amountValue(found[1])
      if(value!==null)return value
    }
  }
  return null
}
function loanTitle(text:string):string{
  const match=text.match(/\b(personal|home|car|vehicle|education|business|gold|auto)\s+loan\b/i)
  if(!match)return 'Loan'
  return match[0].replace(/\b\w/g,word=>word.toUpperCase())
}
function lenderName(text:string):string|undefined{
  const match=text.match(/\b(?:from|with|lender\s*(?:is|:)?|borrowed\s+from)\s+(.+?)(?=\s+(?:principal|original|loan amount|outstanding|remaining|interest|rate|emi|monthly payment|start date|end date|frequency)\b|[,;.]|$)/i)
  const value=match?.[1]?.trim()
  return value?value.slice(0,80):undefined
}
export function parseLoanIntent(_records:RecordBase[],text:string):LoanCapture{
  const lower=text.toLowerCase()
  const action=/\b(?:add|create|record|register|track|log|took|taken|borrowed|got)\b/.test(lower)
  if(!action||! /\bloan\b/.test(lower))return {status:'not-loan'}
  const principal=captureAmount(text,[
    /\b(?:original\s+)?principal\s*(?:of|is|:)?\s*([^,;]+?)(?=\s+(?:outstanding|remaining|interest|rate|emi|monthly payment|from|with|lender|frequency)\b|[,;.]|$)/i,
    /\bloan amount\s*(?:of|is|:)?\s*([^,;]+?)(?=\s+(?:outstanding|remaining|interest|rate|emi|monthly payment|from|with|lender|frequency)\b|[,;.]|$)/i,
    /\bloan\s+of\s+([^,;]+?)(?=\s+(?:outstanding|remaining|interest|rate|emi|monthly payment|from|with|lender|frequency)\b|[,;.]|$)/i
  ])
  const outstanding=captureAmount(text,[
    /\b(?:outstanding(?:\s+balance)?|remaining(?:\s+balance)?)\s*(?:of|is|:)?\s*([^,;]+?)(?=\s+(?:principal|interest|rate|emi|monthly payment|from|with|lender|frequency)\b|[,;.]|$)/i
  ])
  const emi=captureAmount(text,[
    /\bemi\s*(?:of|is|:)?\s*([^,;]+?)(?=\s+(?:principal|original|outstanding|remaining|interest|rate|from|with|lender|frequency)\b|[,;.]|$)/i,
    /\bmonthly payment\s*(?:of|is|:)?\s*([^,;]+?)(?=\s+(?:principal|original|outstanding|remaining|interest|rate|from|with|lender|frequency)\b|[,;.]|$)/i
  ])
  const rateMatch=text.match(/\b(?:interest(?:\s+rate)?|annual\s+rate)\s*(?:of|is|:)?\s*(\d+(?:\.\d+)?)\s*%/i)
  const interest=rateMatch?Number(rateMatch[1]):null
  const missing:string[]=[]
  if(principal===null)missing.push('original principal (₹)')
  if(outstanding===null)missing.push('current outstanding principal (₹)')
  if(interest===null)missing.push('annual interest rate (%)')
  if(emi===null)missing.push('EMI (₹)')
  if(missing.length)return {status:'missing',missing}
  if(outstanding!>principal!)return {status:'invalid',reason:'The outstanding principal cannot be greater than the original principal.'}
  if(interest!<0||interest!>100)return {status:'invalid',reason:'The annual interest rate must be between 0% and 100%.'}
  if(emi!<=0)return {status:'invalid',reason:'The EMI must be greater than zero.'}
  const frequencyMatch=lower.match(/\b(monthly|weekly|quarterly|yearly|annual)\b/)
  const frequency=(frequencyMatch?.[1]==='annual'?'Yearly':frequencyMatch?.[1]?frequencyMatch[1][0].toUpperCase()+frequencyMatch[1].slice(1):'Monthly') as LoanDraft['frequency']
  return {status:'ready',draft:{
    title:loanTitle(text),principal:principal!,outstanding:outstanding!,interest:interest!,emi:emi!,
    lender:lenderName(text),frequency,sourceText:text,defaultedFrequency:!frequencyMatch
  }}
}

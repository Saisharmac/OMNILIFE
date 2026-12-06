import {addRecord,db} from './db'
import {omniActionRegistry,type OmniActionResult} from './omni-action-registry'
import type {BudgetDraft} from './omni-budget-intent'
const ACTION_ID='finance.budget.create'
function registerBudgetAction():void{
  if(omniActionRegistry.describe().some(action=>action.id===ACTION_ID))return
  omniActionRegistry.register({
    id:ACTION_ID,
    description:'Create a confirmed monthly category budget in local OMNILIFE Finance.',
    confirmation:'explicit',
    fields:[
      {key:'category',label:'Budget category',required:true,validate:value=>typeof value==='string'&&value.trim()?null:'Choose a budget category.'},
      {key:'title',label:'Budget name',required:true,validate:value=>typeof value==='string'&&value.trim()?null:'A budget name is required.'},
      {key:'limit',label:'Monthly limit',required:true,validate:value=>Number.isFinite(Number(value))&&Number(value)>0?null:'Enter a limit greater than zero.'},
      {key:'limitMinor',label:'Monthly limit in paise',required:true,validate:value=>Number.isSafeInteger(Number(value))&&Number(value)>0?null:'The limit is not a valid paise amount.'},
      {key:'month',label:'Budget month',required:true,validate:value=>typeof value==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(value)?null:'Choose a valid budget month.'},
      {key:'sourceText',label:'Original command',required:true,validate:value=>typeof value==='string'&&value.trim()?null:'The original command is required for the audit.'}
    ],
    execute:async(input,context):Promise<OmniActionResult>=>{
      const category=String(input.category),title=String(input.title)
      const limit=Number(input.limit),limitMinor=Number(input.limitMinor),month=String(input.month),sourceText=String(input.sourceText)
      if(Math.round(limit*100)!==limitMinor)return {ok:false,message:'The rupee limit and paise limit do not match.'}
      let recordId='',auditId='',duplicate=false,existingId=''
      const idempotencyKey=context.idempotencyKey
      try{
        await db.transaction('rw',db.records,async()=>{
          const sameMonth=await db.records.where('kind').equals('budget').filter(record=>
            String(record.category||record.title||'').toLowerCase()===category.toLowerCase()&&
            String(record.date||'').slice(0,7)===month
          ).first()
          if(sameMonth){existingId=sameMonth.id;return}
          const recent=await db.records.where('kind').equals('budget').filter(record=>
            record.idempotencyKey===idempotencyKey&&Date.now()-new Date(record.createdAt).getTime()<5*60*1000
          ).first()
          if(recent){duplicate=true;existingId=recent.id;return}
          const note='Captured by OMNI from: '+sourceText
          const saved=await addRecord({kind:'budget',title,category,limit,limitMinor,date:month,notes:note,source:'omni-approved-natural-language',idempotencyKey})
          recordId=saved.id
          const audit=await addRecord({kind:'setting',title:'jarvis-action-audit',date:month,value:{
            operation:'finance_budget_create',recordId,category,limitMinor,month,sourceText,
            initiatedAt:context.initiatedAt,approvedAt:new Date().toISOString(),
            idempotencyKey,confirmed:context.confirmed,handler:ACTION_ID
          }})
          auditId=audit.id
        })
        if(existingId)return {ok:false,message:'A '+category+' budget already exists for '+month+'. Open Finance to review or edit the existing budget.'}
        if(duplicate)return {ok:false,message:'This same budget command was already saved recently. No duplicate was created.'}
        const savedRecord=await db.records.get(recordId),auditRecord=await db.records.get(auditId)
        if(!savedRecord||savedRecord.kind!=='budget'||savedRecord.category!==category||
          Number(savedRecord.limitMinor)!==limitMinor||savedRecord.date!==month||
          !auditRecord||auditRecord.value?.recordId!==recordId||
          auditRecord.value?.operation!=='finance_budget_create'){
          throw new Error('The budget and action receipt could not both be verified after saving.')
        }
        return {ok:true,message:'Monthly budget saved and verified.',recordIds:[recordId,auditId]}
      }catch(error){
        return {ok:false,message:error instanceof Error?error.message:'The budget action could not be completed.'}
      }
    }
  })
}
export async function executeBudgetAction(draft:BudgetDraft,confirmed:boolean):Promise<OmniActionResult>{
  registerBudgetAction()
  const idempotencyKey=['budget',draft.month,draft.category,String(draft.limitMinor),draft.sourceText.trim().toLowerCase()].join('|')
  return omniActionRegistry.execute(ACTION_ID,{
    category:draft.category,title:draft.title,limit:draft.limit,limitMinor:draft.limitMinor,
    month:draft.month,sourceText:draft.sourceText
  },{
    sourceText:draft.sourceText,initiatedAt:new Date().toISOString(),idempotencyKey,confirmed
  })
}

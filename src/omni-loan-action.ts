import {addRecord,db} from './db'
import {omniActionRegistry,type OmniActionResult} from './omni-action-registry'
import type {LoanDraft} from './omni-loan-intent'
const ACTION_ID='finance.loan.create'
function registerLoanAction():void{
  if(omniActionRegistry.describe().some(action=>action.id===ACTION_ID))return
  omniActionRegistry.register({
    id:ACTION_ID,
    description:'Create a confirmed local loan or liability record with explicit lender terms.',
    confirmation:'explicit',
    fields:[
      {key:'title',label:'Loan name',required:true,validate:value=>typeof value==='string'&&value.trim()?null:'Enter a loan name.'},
      {key:'principal',label:'Original principal',required:true,validate:value=>Number.isFinite(Number(value))&&Number(value)>0?null:'Original principal must be positive.'},
      {key:'outstanding',label:'Outstanding principal',required:true,validate:value=>Number.isFinite(Number(value))&&Number(value)>=0?null:'Outstanding principal cannot be negative.'},
      {key:'interest',label:'Annual interest rate',required:true,validate:value=>Number.isFinite(Number(value))&&Number(value)>=0&&Number(value)<=100?null:'Interest rate must be between 0% and 100%.'},
      {key:'emi',label:'EMI',required:true,validate:value=>Number.isFinite(Number(value))&&Number(value)>0?null:'EMI must be greater than zero.'},
      {key:'frequency',label:'Payment frequency',required:true,validate:value=>['Monthly','Weekly','Quarterly','Yearly'].includes(String(value))?null:'Choose a supported payment frequency.'},
      {key:'lender',label:'Lender or borrower',validate:value=>value===undefined||typeof value==='string'?null:'Lender must be text.'},
      {key:'sourceText',label:'Original command',required:true,validate:value=>typeof value==='string'&&value.trim()?null:'The original command is required for the audit.'}
    ],
    execute:async(input,context):Promise<OmniActionResult>=>{
      const title=String(input.title),principal=Number(input.principal),outstanding=Number(input.outstanding),interest=Number(input.interest),emi=Number(input.emi)
      const frequency=String(input.frequency),lender=String(input.lender||''),sourceText=String(input.sourceText)
      if(outstanding>principal)return {ok:false,message:'Outstanding principal cannot be greater than original principal.'}
      const idempotencyKey=context.idempotencyKey
      let recordId='',auditId='',duplicateId=''
      try{
        await db.transaction('rw',db.records,async()=>{
          const duplicate=await db.records.where('kind').equals('loan').filter(record=>
            record.idempotencyKey===idempotencyKey&&Date.now()-new Date(record.createdAt).getTime()<5*60*1000
          ).first()
          if(duplicate){duplicateId=duplicate.id;return}
          const saved=await addRecord({
            kind:'loan',title,principal,outstanding,interest,emi,lender,frequency,
            source:'omni-approved-natural-language',notes:'Captured by OMNI from: '+sourceText,idempotencyKey
          })
          recordId=saved.id
          const audit=await addRecord({kind:'setting',title:'jarvis-action-audit',value:{
            operation:'finance_loan_create',recordId,title,principal,outstanding,interest,emi,
            lender:lender||null,frequency,sourceText,initiatedAt:context.initiatedAt,
            approvedAt:new Date().toISOString(),idempotencyKey,confirmed:context.confirmed,handler:ACTION_ID
          }})
          auditId=audit.id
        })
        if(duplicateId)return {ok:false,message:'This same loan command was already saved recently. No duplicate was created.'}
        const saved=await db.records.get(recordId),audit=await db.records.get(auditId)
        if(!saved||saved.kind!=='loan'||saved.title!==title||
          Number(saved.principal)!==principal||Number(saved.outstanding)!==outstanding||
          Number(saved.interest)!==interest||Number(saved.emi)!==emi||
          !audit||audit.value?.recordId!==recordId||audit.value?.operation!=='finance_loan_create'){
          throw new Error('The loan record and action receipt could not both be verified after saving.')
        }
        return {ok:true,message:'Loan record saved and verified.',recordIds:[recordId,auditId]}
      }catch(error){return {ok:false,message:error instanceof Error?error.message:'The loan action could not be completed.'}}
    }
  })
}
export async function executeLoanAction(draft:LoanDraft,confirmed:boolean):Promise<OmniActionResult>{
  registerLoanAction()
  const idempotencyKey=['loan',draft.title,draft.lender||'',String(draft.principal),String(draft.outstanding),String(draft.interest),String(draft.emi),draft.frequency,draft.sourceText.trim().toLowerCase()].join('|')
  return omniActionRegistry.execute(ACTION_ID,{
    title:draft.title,principal:draft.principal,outstanding:draft.outstanding,
    interest:draft.interest,emi:draft.emi,frequency:draft.frequency,
    lender:draft.lender,sourceText:draft.sourceText
  },{
    sourceText:draft.sourceText,initiatedAt:new Date().toISOString(),idempotencyKey,confirmed
  })
}

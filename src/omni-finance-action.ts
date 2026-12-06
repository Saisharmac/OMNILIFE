import { addRecord, db } from './db'
import { omniActionRegistry, type OmniActionResult } from './omni-action-registry'
import type { FinanceTransactionDraft } from './omni-finance-intent'

const ACTION_ID='finance.transaction.create'

function registerFinanceTransactionAction():void {
  if(omniActionRegistry.describe().some(action=>action.id===ACTION_ID))return
  omniActionRegistry.register({
    id:ACTION_ID,
    description:'Create a verified local income, expense or internal account-transfer record.',
    confirmation:'explicit',
    fields:[
      {key:'transactionType',label:'Transaction type',required:true,validate:value=>['Income','Expense','Transfer'].includes(String(value))?null:'Choose Income, Expense or Transfer.'},
      {key:'title',label:'Transaction description',required:true,validate:value=>typeof value==='string'&&value.trim()?null:'Enter a transaction description.'},
      {key:'amount',label:'Amount',required:true,validate:value=>Number.isFinite(Number(value))&&Number(value)>0?null:'Enter an amount greater than zero.'},
      {key:'amountMinor',label:'Amount in paise',required:true,validate:value=>Number.isSafeInteger(Number(value))&&Number(value)>0?null:'The amount is not a valid paise value.'},
      {key:'accountId',label:'Source account',required:true,validate:value=>typeof value==='string'&&value.trim()?null:'Choose a saved source account.'},
      {key:'accountName',label:'Source account name',required:true,validate:value=>typeof value==='string'&&value.trim()?null:'The source account name is required for review.'},
      {key:'paymentMethod',label:'Payment method',validate:value=>value===undefined||['UPI','NEFT','IMPS','RTGS','Card','Cash','Wallet','Bank transfer'].includes(String(value))?null:'Choose a supported payment method.'},
      {key:'toAccountName',label:'Destination account name',validate:value=>value===undefined||typeof value==='string'?null:'The destination account name is invalid.'},
      {key:'category',label:'Category',required:true,validate:value=>typeof value==='string'&&value.trim()?null:'Choose a category.'},
      {key:'date',label:'Date',required:true,validate:value=>{if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return 'Use a valid local date.';const d=new Date(value+'T12:00:00');return !Number.isNaN(d.getTime())&&`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`===value?null:'Use a valid local date.'}},
      {key:'sourceText',label:'Original command',required:true,validate:value=>typeof value==='string'&&value.trim()?null:'The original command is required for the audit.'}
    ],
    execute:async(input,context):Promise<OmniActionResult>=>{
      const transactionType=String(input.transactionType) as 'Income'|'Expense'|'Transfer'
      const title=String(input.title)
      const amount=Number(input.amount)
      const amountMinor=Number(input.amountMinor)
      const accountId=String(input.accountId)
      const destinationId=String(input.toAccountId||'')
      const expectedAccountName=String(input.accountName)
      const expectedDestinationName=String(input.toAccountName||'')
      const category=String(input.category)
      const date=String(input.date)
      const paymentMethod=String(input.paymentMethod||'')
      const sourceText=String(input.sourceText)
      if(Math.round(amount*100)!==amountMinor)return {ok:false,message:'The rupee amount and paise amount do not match.'}
      if(transactionType==='Transfer'&&(!destinationId||destinationId===accountId))return {ok:false,message:'An internal transfer needs two different saved accounts.'}
      if(transactionType!=='Transfer'&&destinationId)return {ok:false,message:'A destination account is valid only for an internal transfer.'}
      let recordId=''
      let auditId=''
      let duplicateId=''
      try{
        await db.transaction('rw',db.records,async()=>{
          const source=await db.records.get(accountId)
          if(!source||source.kind!=='account')throw new Error('The selected source account no longer exists. Review the proposal and try again.')
          if(source.title!==expectedAccountName)throw new Error('The source account name changed after this proposal was created. Discard it and prepare a fresh Finance proposal.')
          const destination=destinationId?await db.records.get(destinationId):undefined
          if(transactionType==='Transfer'&&(!destination||destination.kind!=='account'))throw new Error('The selected destination account no longer exists. Review the proposal and try again.')
          if(transactionType==='Transfer'&&destination?.title!==expectedDestinationName)throw new Error('The destination account name changed after this proposal was created. Discard it and prepare a fresh Finance proposal.')
          const recent=await db.records.where('kind').equals('transaction').filter(record=>
            record.idempotencyKey===context.idempotencyKey&&
            Date.now()-new Date(record.createdAt).getTime()<5*60*1000
          ).first()
          if(recent){duplicateId=recent.id;return}
          const note='Captured by OMNI from: '+sourceText
          const saved=await addRecord({
            kind:'transaction',
            title,
            transactionType,
            amount,amountMinor,
            accountId:source.id,account:source.title,
            toAccountId:destination?.id||'',toAccount:destination?.title||'',
            category,date,notes:note,
            ...(paymentMethod?{paymentMethod}:{}),
            source:'omni-approved-natural-language',
            idempotencyKey:context.idempotencyKey
          })
          recordId=saved.id
          const audit=await addRecord({kind:'setting',title:'jarvis-action-audit',date,value:{
            operation:'finance_transaction_create',actionType:transactionType,recordId,
            title,amountMinor,accountId:source.id,toAccountId:destination?.id||null,paymentMethod:paymentMethod||null,
            sourceText,initiatedAt:context.initiatedAt,approvedAt:new Date().toISOString(),
            idempotencyKey:context.idempotencyKey,confirmed:context.confirmed,handler:'finance.transaction.create'
          }})
          auditId=audit.id
        })
        if(duplicateId)return {ok:false,message:'This same finance command was already saved in the last five minutes. No duplicate was created.'}
        const savedRecord=await db.records.get(recordId)
        const auditRecord=await db.records.get(auditId)
        if(!savedRecord||savedRecord.kind!=='transaction'||
          savedRecord.transactionType!==transactionType||
          Number(savedRecord.amountMinor)!==amountMinor||
          savedRecord.accountId!==accountId||
          !auditRecord||auditRecord.value?.recordId!==recordId||
          auditRecord.value?.operation!=='finance_transaction_create'){
          throw new Error('The transaction and action receipt could not both be verified after saving.')
        }
        return {ok:true,message:'Finance transaction saved and verified.',recordIds:[recordId,auditId]}
      }catch(error){
        return {ok:false,message:error instanceof Error?error.message:'The Finance action could not be completed.'}
      }
    }
  })
}

export async function executeFinanceAction(draft:FinanceTransactionDraft,confirmed:boolean):Promise<OmniActionResult>{
  registerFinanceTransactionAction()
  const idempotencyKey=[
    'finance',draft.transactionType,draft.date,String(draft.amountMinor),
    draft.accountId,draft.toAccountId||'',draft.sourceText.trim().toLowerCase()
  ].join('|')
  return omniActionRegistry.execute(ACTION_ID,{
    transactionType:draft.transactionType,
    title:draft.title,
    amount:draft.amount,
    amountMinor:draft.amountMinor,
    accountId:draft.accountId,
    accountName:draft.accountName,
    toAccountId:draft.toAccountId,
    paymentMethod:draft.paymentMethod,
    toAccountName:draft.toAccountName,
    category:draft.category,
    date:draft.date,
    sourceText:draft.sourceText
  },{
    sourceText:draft.sourceText,
    initiatedAt:new Date().toISOString(),
    idempotencyKey,
    confirmed
  })
}

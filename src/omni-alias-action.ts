import {addRecord,db} from './db'
import {omniActionRegistry,type OmniActionResult} from './omni-action-registry'
import type {AliasDraft} from './omni-alias-intent'
const ACTION_ID='preferences.alias.create'
function registerAliasAction():void{
  if(omniActionRegistry.describe().some(action=>action.id===ACTION_ID))return
  omniActionRegistry.register({
    id:ACTION_ID,
    description:'Save a user-approved local alias for an existing Finance account or Nutrition food.',
    confirmation:'explicit',
    fields:[
      {key:'alias',label:'Alias',required:true,validate:value=>typeof value==='string'&&value.trim().length>=2?null:'Enter an alias with at least two characters.'},
      {key:'domain',label:'Alias domain',required:true,validate:value=>['finance-account','nutrition-food'].includes(String(value))?null:'Choose Finance account or Nutrition food.'},
      {key:'targetId',label:'Saved target ID',required:true,validate:value=>typeof value==='string'&&value.trim()?null:'Choose a saved target.'},
      {key:'targetName',label:'Saved target name',required:true,validate:value=>typeof value==='string'&&value.trim()?null:'The saved target name is required.'},
      {key:'sourceText',label:'Original command',required:true,validate:value=>typeof value==='string'&&value.trim()?null:'The original alias command is required.'}
    ],
    execute:async(input,context):Promise<OmniActionResult>=>{
      const alias=String(input.alias).trim(),domain=String(input.domain),targetId=String(input.targetId),targetName=String(input.targetName),sourceText=String(input.sourceText)
      const normalized=alias.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
      let recordId='',auditId='',existingId=''
      try{
        await db.transaction('rw',db.records,async()=>{
          const target=await db.records.get(targetId)
          const expectedKind=domain==='finance-account'?'account':'food'
          if(!target||target.kind!==expectedKind||target.title!==targetName||(expectedKind==='food'&&target.active===false))throw new Error('The saved target changed, was archived or no longer exists. Prepare the alias again.')
          const current=await db.records.where('kind').equals('setting').filter(record=>
            record.title==='omni-alias'&&record.value?.active!==false&&record.value?.domain===domain&&
            String(record.value?.alias||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()===normalized
          ).first()
          if(current){existingId=current.id;return}
          const saved=await addRecord({kind:'setting',title:'omni-alias',value:{
            alias,domain,targetId,targetName,active:true,source:'user-approved',
            sourceText,approvedAt:new Date().toISOString(),idempotencyKey:context.idempotencyKey
          }})
          recordId=saved.id
          const audit=await addRecord({kind:'setting',title:'jarvis-action-audit',value:{
            operation:'preference_alias_create',recordId,alias,domain,targetId,targetName,
            sourceText,initiatedAt:context.initiatedAt,approvedAt:new Date().toISOString(),
            idempotencyKey:context.idempotencyKey,confirmed:context.confirmed,handler:ACTION_ID
          }})
          auditId=audit.id
        })
        if(existingId)return {ok:false,message:'An approved alias with this name already exists in that module. Remove it before creating a different mapping.'}
        const saved=await db.records.get(recordId),audit=await db.records.get(auditId)
        if(!saved||saved.title!=='omni-alias'||saved.value?.targetId!==targetId||
          saved.value?.domain!==domain||!audit||audit.value?.recordId!==recordId||
          audit.value?.operation!=='preference_alias_create')throw new Error('The alias and audit receipt could not both be verified.')
        return {ok:true,message:'Approved alias saved and verified.',recordIds:[recordId,auditId]}
      }catch(error){return {ok:false,message:error instanceof Error?error.message:'The alias could not be saved.'}}
    }
  })
}
export async function executeAliasAction(draft:AliasDraft,confirmed:boolean):Promise<OmniActionResult>{
  registerAliasAction()
  const idempotencyKey=['alias',draft.domain,draft.alias.trim().toLowerCase(),draft.targetId].join('|')
  return omniActionRegistry.execute(ACTION_ID,{
    alias:draft.alias,domain:draft.domain,targetId:draft.targetId,
    targetName:draft.targetName,sourceText:draft.sourceText
  },{
    sourceText:draft.sourceText,initiatedAt:new Date().toISOString(),idempotencyKey,confirmed
  })
}

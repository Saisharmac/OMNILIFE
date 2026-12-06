import type {RecordBase} from './db'
export type AliasDomain='finance-account'|'nutrition-food'
export type AliasDraft={alias:string;domain:AliasDomain;targetId:string;targetName:string;sourceText:string}
export type AliasCapture=
  | {status:'not-alias'}
  | {status:'missing-target';alias:string}
  | {status:'ambiguous';alias:string;matches:string[]}
  | {status:'already-exists';alias:string;domain:AliasDomain;targetName:string}
  | {status:'conflict';alias:string;domain:AliasDomain;existingTarget:string}
  | {status:'ready';draft:AliasDraft}
const normalize=(text:string)=>text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ')
const unquote=(value:string)=>value.trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g,'').replace(/[.!?]+$/,'').trim()
export function parseAliasIntent(records:RecordBase[],text:string):AliasCapture{
  const match=text.trim().match(/^(?:please\s+)?(?:remember|save|add|create)\s+(.+?)\s+as\s+(?:an?\s+)?alias\s+for\s+(.+?)[.!?]*$/i)
  if(!match)return {status:'not-alias'}
  const alias=unquote(match[1]),target=unquote(match[2]),aliasKey=normalize(alias),targetKey=normalize(target)
  if(!aliasKey||aliasKey.length<2)return {status:'missing-target',alias}
  const candidates=records.filter(record=>
    (record.kind==='account'||(record.kind==='food'&&record.value?.active!==false))&&normalize(record.title)===targetKey
  )
  if(!candidates.length)return {status:'missing-target',alias}
  if(candidates.length>1)return {status:'ambiguous',alias,matches:candidates.map(item=>item.kind+': '+item.title)}
  const targetRecord=candidates[0]
  const domain:AliasDomain=targetRecord.kind==='account'?'finance-account':'nutrition-food'
  const existing=records.filter(record=>record.kind==='setting'&&record.title==='omni-alias'&&
    record.value?.active!==false&&record.value?.domain===domain&&normalize(String(record.value?.alias||''))===aliasKey
  )
  if(existing.length){
    const targetName=String(existing[0].value?.targetName||'')
    if(existing[0].value?.targetId===targetRecord.id)return {status:'already-exists',alias,domain,targetName}
    return {status:'conflict',alias,domain,existingTarget:targetName}
  }
  return {status:'ready',draft:{alias,domain,targetId:targetRecord.id,targetName:targetRecord.title,sourceText:text}}
}

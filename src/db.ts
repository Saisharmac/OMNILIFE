import Dexie, { type Table } from 'dexie'
export type Kind='account'|'transaction'|'investment'|'loan'|'goal'|'budget'|'task'|'event'|'idea'|'food'|'foodEntry'|'journal'|'note'|'setting'
export interface RecordBase {id:string;kind:Kind;title:string;date?:string;createdAt:string;updatedAt:string;[key:string]:any}
export interface LocalBackup {id:string;scheduledFor:string;createdAt:string;payload:any}

const validKinds = new Set<Kind>(['account','transaction','investment','loan','goal','budget','task','event','idea','food','foodEntry','journal','note','setting'])

class OmniDB extends Dexie {
  records!: Table<RecordBase,string>
  backups!: Table<LocalBackup,string>
  constructor(){
    super('omnilife-local')
    this.version(1).stores({records:'id,kind,date,title,createdAt,updatedAt'})
    this.version(2).stores({records:'id,kind,date,title,createdAt,updatedAt,account,category,status'}).upgrade(async tx=>{
      await tx.table('records').toCollection().modify((r:any)=>{r.updatedAt ||= r.createdAt || new Date().toISOString()})
    })
    this.version(3).stores({records:'id,kind,date,title,createdAt,updatedAt,account,accountId,toAccount,toAccountId,category,status,recurrenceSource,occurrenceKey'}).upgrade(async tx=>{
      await tx.table('records').toCollection().modify((r:any)=>{r.updatedAt ||= r.createdAt || new Date().toISOString()})
    })
    this.version(4).stores({
      records:'id,kind,date,title,createdAt,updatedAt,account,accountId,toAccount,toAccountId,category,status,recurrenceSource,occurrenceKey',
      backups:'id,scheduledFor,createdAt',
    })
  }
}

export const db=new OmniDB()
export const uid=()=>crypto.randomUUID()
export const stamp=()=>new Date().toISOString()

export async function addRecord(data:Omit<RecordBase,'id'|'createdAt'|'updatedAt'>){
  const now=stamp()
  const record={...data,id:uid(),createdAt:now,updatedAt:now} as RecordBase
  await db.records.add(record)
  return record
}
export async function updateRecord(id:string,patch:Partial<RecordBase>){
  await db.records.update(id,{...patch,updatedAt:stamp()})
}
export async function removeRecord(id:string){
  await db.records.delete(id)
}
export async function allRecords(kind?:Kind){
  return kind?db.records.where('kind').equals(kind).reverse().sortBy('updatedAt'):db.records.orderBy('updatedAt').reverse().toArray()
}
const secretFieldNames = new Set(['key','apikey','secret','clientsecret','accesstoken','refreshtoken','password','credential','credentials'])
function containsSecretField(value:any,depth=0):boolean {
  if(!value||typeof value!=='object'||depth>6)return false
  return Object.entries(value).some(([name,child])=>{
    const normalized=name.replace(/[-_]/g,'').toLowerCase()
    return secretFieldNames.has(normalized)||containsSecretField(child,depth+1)
  })
}
function isSensitiveSetting(record:RecordBase):boolean {
  if(record.kind!=='setting')return false
  const title=String(record.title||'').replace(/[-_]/g,'').toLowerCase()
  return /(apikey|secret|token|password|credential)/.test(title)||containsSecretField(record.value)
}

export async function exportAll(){
  const all=await db.records.toArray()
  const records=all.filter(record=>!isSensitiveSetting(record))
  return{app:'OMNILIFE',schemaVersion:4,exportedAt:stamp(),records,excludedSensitiveSettings:all.length-records.length}
}

export async function sanitizeStoredBackups(){
  const snapshots=await db.backups.toArray()
  let updated=0
  for(const snapshot of snapshots){
    const payload=snapshot.payload
    if(!payload||!Array.isArray(payload.records))continue
    const records=payload.records.filter((record:RecordBase)=>!isSensitiveSetting(record))
    if(records.length!==payload.records.length){
      await db.backups.update(snapshot.id,{payload:{...payload,records,excludedSensitiveSettings:(payload.excludedSensitiveSettings||0)+(payload.records.length-records.length)}})
      updated++
    }
  }
  return updated
}

export async function importAll(payload:any,mode:'replace'|'merge'){
  if(!payload||payload.app!=='OMNILIFE'||!Array.isArray(payload.records)) throw new Error('This is not a valid OMNILIFE backup.')
  if(payload.schemaVersion!=null&&(!Number.isInteger(payload.schemaVersion)||payload.schemaVersion<1||payload.schemaVersion>4)) throw new Error('This backup uses an unsupported OMNILIFE data version.')
  const seen=new Set<string>()
  for(const record of payload.records){
    if(!record||typeof record.id!=='string'||!record.id||!validKinds.has(record.kind)||typeof record.title!=='string'||!record.title.trim()||!record.createdAt||!record.updatedAt) throw new Error('Backup contains an invalid record.')
    if(seen.has(record.id)) throw new Error('Backup contains duplicate record IDs.')
    seen.add(record.id)
  }
  const importableRecords=(payload.records as RecordBase[]).filter(record=>!isSensitiveSetting(record))
  await db.transaction('rw',db.records,async()=>{
    if(mode==='replace'){
      const localSecrets=(await db.records.where('kind').equals('setting').toArray()).filter(isSensitiveSetting)
      await db.records.clear()
      const restored=[...importableRecords,...localSecrets]
      if(restored.length)await db.records.bulkAdd(restored)
    } else {
      const existing=new Set(await db.records.toCollection().primaryKeys() as string[])
      const additions=importableRecords.filter(record=>!existing.has(record.id))
      if(additions.length)await db.records.bulkAdd(additions)
    }
  })
}

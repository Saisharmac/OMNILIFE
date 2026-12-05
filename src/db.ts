import Dexie, { type Table } from 'dexie'
export type Kind='account'|'transaction'|'investment'|'loan'|'goal'|'budget'|'task'|'event'|'idea'|'food'|'foodEntry'|'journal'|'setting'
export interface RecordBase {id:string;kind:Kind;title:string;date?:string;createdAt:string;updatedAt:string;[key:string]:any}
export interface LocalBackup {id:string;scheduledFor:string;createdAt:string;payload:any}

const validKinds = new Set<Kind>(['account','transaction','investment','loan','goal','budget','task','event','idea','food','foodEntry','journal','setting'])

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
export async function exportAll(){
  return{app:'OMNILIFE',schemaVersion:3,exportedAt:stamp(),records:await db.records.toArray()}
}

export async function importAll(payload:any,mode:'replace'|'merge'){
  if(!payload||payload.app!=='OMNILIFE'||!Array.isArray(payload.records)) throw new Error('This is not a valid OMNILIFE backup.')
  if(payload.schemaVersion!=null&&(!Number.isInteger(payload.schemaVersion)||payload.schemaVersion<1||payload.schemaVersion>3)) throw new Error('This backup uses an unsupported OMNILIFE data version.')
  const seen=new Set<string>()
  for(const record of payload.records){
    if(!record||typeof record.id!=='string'||!record.id||!validKinds.has(record.kind)||typeof record.title!=='string'||!record.title.trim()||!record.createdAt||!record.updatedAt) throw new Error('Backup contains an invalid record.')
    if(seen.has(record.id)) throw new Error('Backup contains duplicate record IDs.')
    seen.add(record.id)
  }
  await db.transaction('rw',db.records,async()=>{
    if(mode==='replace'){
      await db.records.clear()
      if(payload.records.length) await db.records.bulkAdd(payload.records)
    } else {
      const existing=new Set(await db.records.toCollection().primaryKeys() as string[])
      const additions=payload.records.filter((record:RecordBase)=>!existing.has(record.id))
      if(additions.length) await db.records.bulkAdd(additions)
    }
  })
}

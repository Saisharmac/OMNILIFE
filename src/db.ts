import Dexie, { type Table } from 'dexie'
export type Kind='account'|'transaction'|'investment'|'loan'|'goal'|'budget'|'task'|'event'|'idea'|'food'|'foodEntry'|'journal'|'setting'
export interface RecordBase {id:string;kind:Kind;title:string;date?:string;createdAt:string;updatedAt:string;[key:string]:any}
class OmniDB extends Dexie {records!:Table<RecordBase,string>;constructor(){super('omnilife-local');this.version(1).stores({records:'id,kind,date,title,createdAt,updatedAt'});this.version(2).stores({records:'id,kind,date,title,createdAt,updatedAt,account,category,status'}).upgrade(async tx=>{await tx.table('records').toCollection().modify((r:any)=>{r.updatedAt ||= r.createdAt || new Date().toISOString()})})}}
export const db=new OmniDB();export const uid=()=>crypto.randomUUID();export const stamp=()=>new Date().toISOString();
export async function addRecord(data:Omit<RecordBase,'id'|'createdAt'|'updatedAt'>){const now=stamp();const record={...data,id:uid(),createdAt:now,updatedAt:now} as RecordBase;await db.records.add(record);return record}
export async function updateRecord(id:string,patch:Partial<RecordBase>){await db.records.update(id,{...patch,updatedAt:stamp()})}
export async function removeRecord(id:string){await db.records.delete(id)}
export async function allRecords(kind?:Kind){return kind?db.records.where('kind').equals(kind).reverse().sortBy('updatedAt'):db.records.orderBy('updatedAt').reverse().toArray()}
export async function exportAll(){return{app:'OMNILIFE',schemaVersion:2,exportedAt:stamp(),records:await db.records.toArray()}}
export async function importAll(payload:any,mode:'replace'|'merge'){if(!payload||payload.app!=='OMNILIFE'||!Array.isArray(payload.records))throw new Error('This is not a valid OMNILIFE backup.');const valid=new Set<Kind>(['account','transaction','investment','loan','goal','budget','task','event','idea','food','foodEntry','journal','setting']);if(payload.records.some((r:any)=>!r.id||!valid.has(r.kind)||!r.createdAt||!r.title))throw new Error('Backup contains an invalid record.');await db.transaction('rw',db.records,async()=>{if(mode==='replace')await db.records.clear();await db.records.bulkPut(payload.records)})}

import {addRecord,db} from './db'
import {omniActionRegistry,type OmniActionResult} from './omni-action-registry'
import {resolveFoodCapture,type FoodCapture} from './omni-food-capture'

const CREATE_ID='nutrition.food.log'
const UNDO_ID='nutrition.food.undo'
type ReadyFood=Extract<FoodCapture,{status:'ready'}>

function registerFoodActions():void {
  if(!omniActionRegistry.describe().some(action=>action.id===CREATE_ID)){
    omniActionRegistry.register({
      id:CREATE_ID,
      description:'Immediately save an explicitly stated, catalogue-verified food log with a safe undo receipt.',
      confirmation:'none',
      fields:[
        {key:'foodId',label:'Saved food',required:true,validate:value=>typeof value==='string'&&value.trim()?null:'Choose a saved food catalogue item.'},
        {key:'foodName',label:'Food name',required:true,validate:value=>typeof value==='string'&&value.trim()?null:'Food name is required.'},
        {key:'quantity',label:'Quantity',required:true,validate:value=>Number.isFinite(Number(value))&&Number(value)>0&&Number(value)<=100?null:'Quantity must be between 0 and 100.'},
        {key:'unit',label:'Serving unit',required:true,validate:value=>value==='pieces'?null:'This capture requires a verified countable serving.'},
        {key:'calories',label:'Calories',required:true,validate:value=>Number.isFinite(Number(value))&&Number(value)>=0?null:'Calories must be a verified non-negative value.'},
        {key:'protein',label:'Protein',required:true,validate:value=>Number.isFinite(Number(value))&&Number(value)>=0?null:'Protein must be a verified non-negative value.'},
        {key:'carbs',label:'Carbohydrates',required:true,validate:value=>Number.isFinite(Number(value))&&Number(value)>=0?null:'Carbohydrates must be a verified non-negative value.'},
        {key:'fat',label:'Fat',required:true,validate:value=>Number.isFinite(Number(value))&&Number(value)>=0?null:'Fat must be a verified non-negative value.'},
        {key:'fiber',label:'Fiber',required:true,validate:value=>Number.isFinite(Number(value))&&Number(value)>=0?null:'Fiber must be a verified non-negative value.'},
        {key:'sugar',label:'Sugar',required:true,validate:value=>Number.isFinite(Number(value))&&Number(value)>=0?null:'Sugar must be a verified non-negative value.'},
        {key:'sourceText',label:'Original food statement',required:true,validate:value=>typeof value==='string'&&value.trim()?null:'The original food statement is required.'},
        {key:'date',label:'Local date',required:true,validate:value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)?null:'Use a valid local date.'}
      ],
      execute:async(input,context):Promise<OmniActionResult>=>{
        const foodId=String(input.foodId),foodName=String(input.foodName),quantity=Number(input.quantity)
        const sourceText=String(input.sourceText),date=String(input.date)
        const macros={calories:Number(input.calories),protein:Number(input.protein),carbs:Number(input.carbs),fat:Number(input.fat),fiber:Number(input.fiber),sugar:Number(input.sugar)}
        let recordId='',auditId='',duplicateId='',validationError='',savedFoodId=foodId,referenceFood=false
        try{
          await db.transaction('rw',db.records,async()=>{
            const localRecords=await db.records.toArray()
            const rechecked=resolveFoodCapture(localRecords,sourceText)
            if(rechecked.status!=='ready'||rechecked.food.id!==foodId||rechecked.food.title!==foodName||
              rechecked.quantity!==quantity||rechecked.unit!==input.unit||
              Object.keys(macros).some(key=>macros[key as keyof typeof macros]!==rechecked.macros[key])){
              validationError='The saved food catalogue changed or this serving can no longer be verified. Nothing was logged; repeat the command after reviewing Nutrition.'
              return
            }
            savedFoodId=foodId
            if(rechecked.food.source==='usda-reference'){
              referenceFood=true
              const existingReference=await db.records.where('kind').equals('food').filter(record=>
                record.source==='usda-reference'&&record.referenceId===rechecked.food.referenceId&&record.serving===rechecked.food.serving
              ).first()
              const reference=existingReference||await addRecord({
                kind:'food',title:foodName,brand:String(rechecked.food.brand||'Generic · USDA FoodData Central'),
                serving:String(rechecked.food.serving||''),calories:macros.calories/quantity,
                protein:macros.protein/quantity,carbs:macros.carbs/quantity,
                fat:macros.fat/quantity,fiber:macros.fiber/quantity,sugar:macros.sugar/quantity,
                source:'usda-reference',referenceId:String(rechecked.food.referenceId||'FDC 173944'),active:true
              })
              savedFoodId=reference.id
            }
            const duplicate=await db.records.where('kind').equals('foodEntry').filter(record=>
              record.idempotencyKey===context.idempotencyKey&&
              Date.now()-new Date(record.createdAt).getTime()<60000
            ).first()
            if(duplicate){duplicateId=duplicate.id;return}
            const note='Captured by OMNI from: '+sourceText
            const saved=await addRecord({
              kind:'foodEntry',title:foodName,date,meal:'Other',quantity,unit:'pieces',foodId:savedFoodId,
              calories:macros.calories,protein:macros.protein,carbs:macros.carbs,
              fat:macros.fat,fiber:macros.fiber,sugar:macros.sugar,
              nutritionSource:String(rechecked.food.source||'catalogue'),
              ...(rechecked.food.referenceId?{referenceId:rechecked.food.referenceId}:{}),
              serving:String(rechecked.food.serving||''),
              notes:note,source:'omni-approved-natural-language',idempotencyKey:context.idempotencyKey
            })
            recordId=saved.id
            const audit=await addRecord({kind:'setting',title:'jarvis-action-audit',date,value:{
              operation:'nutrition_food_log_create',recordId,foodId:savedFoodId,foodName,quantity,unit:'pieces',
              macros,sourceText,initiatedAt:context.initiatedAt,approvedAt:new Date().toISOString(),
              idempotencyKey:context.idempotencyKey,confirmed:context.confirmed,
              confirmationPolicy:'undo-window',handler:CREATE_ID
            }})
            auditId=audit.id
          })
          if(validationError)return {ok:false,message:validationError}
          if(duplicateId)return {ok:false,message:'This same food statement was already logged in the last minute. No duplicate was created.'}
          const saved=await db.records.get(recordId),audit=await db.records.get(auditId)
          if(!saved||saved.kind!=='foodEntry'||saved.foodId!==savedFoodId||
            Number(saved.calories)!==macros.calories||Number(saved.quantity)!==quantity||
            !audit||audit.value?.recordId!==recordId||audit.value?.foodId!==savedFoodId||
            audit.value?.operation!=='nutrition_food_log_create'){
            throw new Error('The food entry and action receipt could not both be verified after saving.')
          }
          if(referenceFood){
            const savedReference=await db.records.get(savedFoodId)
            if(!savedReference||savedReference.kind!=='food'||savedReference.source!=='usda-reference'){
              throw new Error('The reference food was not saved in the local catalogue.')
            }
          }
          return {ok:true,message:'Food entry saved and verified.',recordIds:[recordId,auditId],undoToken:recordId}
        }catch(error){
          return {ok:false,message:error instanceof Error?error.message:'The food entry could not be saved.'}
        }
      }
    })
  }
  if(!omniActionRegistry.describe().some(action=>action.id===UNDO_ID)){
    omniActionRegistry.register({
      id:UNDO_ID,
      description:'Undo a recent OMNI-created food entry without changing the food catalogue.',
      confirmation:'explicit',
      fields:[
        {key:'recordId',label:'Food log entry',required:true,validate:value=>typeof value==='string'&&value.trim()?null:'Choose a saved food entry.'}
      ],
      execute:async(input):Promise<OmniActionResult>=>{
        const recordId=String(input.recordId)
        let auditId='',failure=''
        try{
          await db.transaction('rw',db.records,async()=>{
            const current=await db.records.get(recordId)
            if(!current||current.kind!=='foodEntry'||current.source!=='omni-approved-natural-language'){
              failure='This food entry is no longer eligible for OMNI undo.'
              return
            }
            if(Date.now()-new Date(current.createdAt).getTime()>5*60*1000){
              failure='The five-minute undo window has expired. You can remove the entry from Nutrition manually.'
              return
            }
            await db.records.delete(recordId)
            const audit=await addRecord({kind:'setting',title:'jarvis-action-audit',date:current.date,value:{
              operation:'nutrition_food_log_undo',recordId,foodName:current.title,
              undoneAt:new Date().toISOString(),confirmed:true,handler:UNDO_ID
            }})
            auditId=audit.id
          })
          if(failure)return {ok:false,message:failure}
          const remaining=await db.records.get(recordId),audit=await db.records.get(auditId)
          if(remaining||!audit||audit.value?.operation!=='nutrition_food_log_undo'||audit.value?.recordId!==recordId){
            throw new Error('The undo could not be verified. Check the Nutrition diary before taking further action.')
          }
          return {ok:true,message:'Food log entry undone. The saved food catalogue was not changed.',recordIds:[auditId]}
        }catch(error){
          return {ok:false,message:error instanceof Error?error.message:'The food log could not be undone.'}
        }
      }
    })
  }
}

export async function executeFoodCapture(food:ReadyFood,date:string):Promise<OmniActionResult>{
  registerFoodActions()
  const stableFoodId=String(food.food.referenceId||food.food.id)
  const idempotencyKey=['food',date,stableFoodId,String(food.quantity),food.sourceText.trim().toLowerCase()].join('|')
  return omniActionRegistry.execute(CREATE_ID,{
    foodId:food.food.id,foodName:food.food.title,quantity:food.quantity,unit:food.unit,
    calories:food.macros.calories,protein:food.macros.protein,carbs:food.macros.carbs,
    fat:food.macros.fat,fiber:food.macros.fiber,sugar:food.macros.sugar,
    sourceText:food.sourceText,date
  },{
    sourceText:food.sourceText,initiatedAt:new Date().toISOString(),
    idempotencyKey,confirmed:true
  })
}

export async function undoFoodCapture(recordId:string,confirmed:boolean):Promise<OmniActionResult>{
  registerFoodActions()
  return omniActionRegistry.execute(UNDO_ID,{recordId},{
    sourceText:'User requested undo of food log '+recordId,
    initiatedAt:new Date().toISOString(),
    idempotencyKey:'undo-food|'+recordId,confirmed
  })
}

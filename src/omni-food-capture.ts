import type {RecordBase} from './db'

export type FoodCapture =
  | {status:'ready';food:RecordBase;quantity:number;unit:'pieces';macros:Record<string,number>;sourceText:string}
  | {status:'not-found'}
  | {status:'ambiguous';matches:string[]}
  | {status:'quantity-ambiguous';foodName:string}
  | {status:'nutrition-incomplete';foodName:string;missing:string[]}
  | {status:'serving-ambiguous';foodName:string;serving:string}

function singularWord(word:string):string{
  if(word.length>4&&word.endsWith('ies'))return word.slice(0,-3)+'y'
  if(word.length>4&&/(?:ch|sh|x|z|ss|o)es$/.test(word))return word.slice(0,-2)
  if(word.length>3&&word.endsWith('s')&&!word.endsWith('ss'))return word.slice(0,-1)
  return word
}
const norm=(value:string)=>value.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().split(/\s+/).filter(Boolean).map(singularWord).join(' ')
const quantityWords:Record<string,number>={one:1,two:2,three:3,four:4,five:5}

function isSingleCountableServing(serving:string,foodQuery:string):boolean{
  const match=serving.toLowerCase().replace(/,/g,' ').replace(/\s+/g,' ').trim().match(/^(\d+(?:\.\d+)?)\s+(.+)$/)
  if(!match||Number(match[1])!==1)return false
  let description=match[2].replace(/\([^)]*\)/g,' ').replace(/\s+/g,' ').trim()
  if(/^(?:piece|pieces|pc|pcs|unit|units)\b/.test(description))return true
  description=description.replace(/^(?:small|medium|large|whole)\s+/,'')
  if(/^(?:cup|cups|bowl|bowls|glass|glasses|g|kg|mg|mcg|ml|l|gram|grams|kilogram|kilograms|liter|litre|liters|litres|serving|servings|scoop|scoops|tbsp|tsp|tablespoon|tablespoons|teaspoon|teaspoons)\b/.test(description))return false
  const normalizedDescription=norm(description)
  const descriptionWords=normalizedDescription.split(' ')
  const queryWords=foodQuery.split(' ')
  return descriptionWords[descriptionWords.length-1]===queryWords[queryWords.length-1]
}

function builtInFood(query:string):RecordBase|undefined{
  if(!['banana','medium banana'].includes(query))return undefined
  const timestamp='1970-01-01T00:00:00.000Z'
  return {
    id:'builtin:usda-fdc-173944-banana-medium',
    kind:'food',
    title:'Banana',
    brand:'Generic · USDA FoodData Central',
    serving:'1 medium banana (118 g)',
    calories:105,
    protein:1.3,
    carbs:27,
    fat:0.4,
    fiber:3.1,
    sugar:14.4,
    source:'usda-reference',
    referenceId:'FDC 173944',
    createdAt:timestamp,
    updatedAt:timestamp
  }
}

export function resolveFoodCapture(records:RecordBase[],text:string):FoodCapture{
  const match=text.trim().match(/^(?:i\s+(?:ate|had|consumed)|ate|had|consumed|log|record|add)\s+(?:(\d+(?:\.\d+)?|one|two|three|four|five)\s+)?(?:of\s+)?(.+?)[.!?]*$/i)
  if(!match)return {status:'not-found'}
  const rawQuery=match[2].trim().replace(/\s+(?:for\s+)?(?:breakfast|lunch|dinner|snack|today|yesterday|last night)$/i,'').trim()
  const article=/^(?:a|an|one)\s+/i.test(rawQuery)
  const query=norm(rawQuery.replace(/^(?:a|an|one)\s+/i,''))
  const quantityToken=String(match[1]||'').toLowerCase()
  const quantity=quantityToken?(quantityWords[quantityToken]??Number(quantityToken)):1
  if(!Number.isFinite(quantity)||quantity<=0||quantity>100||!query)return {status:'not-found'}

  const foods=records.filter(record=>record.kind==='food'&&record.active!==false)
  const direct=foods.filter(record=>{
    const name=norm(record.title)
    return name===query||name.includes(query)||query.includes(name)
  })
  let found=direct
  if(!found.length){
    const aliases=records.filter(record=>record.kind==='setting'&&record.title==='omni-alias'&&record.value?.active!==false&&record.value?.domain==='nutrition-food'&&norm(String(record.value?.alias||''))===query)
    const targets=[...new Set(aliases.map(alias=>String(alias.value?.targetId||'')))]
    found=targets.map(id=>foods.find(item=>item.id===id)).filter((item):item is RecordBase=>!!item)
    const archivedDirect=records.some(record=>record.kind==='food'&&record.active===false&&(norm(record.title)===query||norm(record.title).includes(query)||query.includes(norm(record.title))))
    if(!found.length&&!aliases.length&&!archivedDirect){
      const reference=builtInFood(query)
      if(reference)found=[reference]
    }
  }
  if(!found.length)return {status:'not-found'}
  if(found.length>1)return {status:'ambiguous',matches:found.map(record=>record.title)}

  const lastWord=rawQuery.toLowerCase().replace(/[^a-z0-9 ]/g,' ').trim().split(/\s+/).pop()||''
  if(!quantityToken&&!article&&singularWord(lastWord)!==lastWord)return {status:'quantity-ambiguous',foodName:found[0].title}

  const food=found[0]
  const serving=String(food.serving||'').trim()
  if(!serving||!isSingleCountableServing(serving,norm(food.title))){
    return {status:'serving-ambiguous',foodName:food.title,serving:serving||'not specified'}
  }
  const nutrientKeys=['calories','protein','carbs','fat','fiber','sugar']
  const missing=nutrientKeys.filter(key=>food[key]===undefined||food[key]===null||food[key]===''||!Number.isFinite(Number(food[key]))||Number(food[key])<0)
  if(missing.length)return {status:'nutrition-incomplete',foodName:food.title,missing}
  const macros=Object.fromEntries(nutrientKeys.map(key=>[key,Math.round(Number(food[key])*quantity*100)/100]))
  return {status:'ready',food,quantity,unit:'pieces',macros,sourceText:text}
}

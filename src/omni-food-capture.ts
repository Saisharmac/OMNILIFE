import type { RecordBase } from './db'
export type FoodCapture = { status:'ready'; food:RecordBase; quantity:number; unit:'pieces'; macros:Record<string,number>; sourceText:string } | { status:'not-found' } | { status:'ambiguous'; matches:string[] } | { status:'quantity-ambiguous'; foodName:string } | { status:'nutrition-incomplete'; foodName:string; missing:string[] } | { status:'serving-ambiguous'; foodName:string; serving:string }
const norm=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/s$/,'')
export function resolveFoodCapture(records:RecordBase[],text:string):FoodCapture{
 const m=text.trim().match(/^(?:i\s+(?:ate|had|consumed)|ate|had|log|record|add)\s+(?:(\d+(?:\.\d+)?)\s+)?(?:of\s+)?(.+?)[.!?]*$/i)
 if(!m)return {status:'not-found'}
 const rawQuery=m[2].trim(),article=/^(?:a|an|one)\s+/i.test(rawQuery),query=norm(rawQuery.replace(/^(?:a|an|one)\s+/i,'')),quantity=m[1]?Number(m[1]):1
 if(!Number.isFinite(quantity)||quantity<=0||quantity>100||!query)return {status:'not-found'}
 const foods=records.filter(r=>r.kind==='food'&&r.value?.active!==false)
 const found=foods.filter(r=>{const name=norm(r.title);return name===query||name.includes(query)||query.includes(name)})
 if(!found.length)return {status:'not-found'}
 if(found.length>1)return {status:'ambiguous',matches:found.map(x=>x.title)}
 if(!m[1]&&!article&&/s$/i.test(rawQuery)&&!/ss$/i.test(rawQuery))return {status:'quantity-ambiguous',foodName:found[0].title}
 const food=found[0],serving=String(food.serving||'').trim()
 if(!serving||!/piece|pieces|whole|banana|apple|orange|egg|fruit/i.test(serving))return {status:'serving-ambiguous',foodName:food.title,serving:serving||'not specified'}
 const nutrientKeys=['calories','protein','carbs','fat','fiber','sugar']
 const missing=nutrientKeys.filter(k=>food[k]===undefined||food[k]===null||food[k]===''||!Number.isFinite(Number(food[k]))||Number(food[k])<0)
 if(missing.length)return {status:'nutrition-incomplete',foodName:food.title,missing}
 const macros=Object.fromEntries(nutrientKeys.map(k=>[k,Math.round(Number(food[k])*quantity*100)/100]))
 return {status:'ready',food,quantity,unit:'pieces',macros,sourceText:text}
}

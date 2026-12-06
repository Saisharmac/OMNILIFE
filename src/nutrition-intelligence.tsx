import { useMemo, useState } from 'react'
import { Camera, Search, RefreshCw, Save, Utensils, Sparkles, ShieldCheck } from 'lucide-react'
import type { RecordBase } from './db'
import { addRecord, updateRecord } from './db'

type Nutrient = number | null
type Food = { name:string; portion:string; quantity:number; unit:string; protein:Nutrient; carbs:Nutrient; fat:Nutrient; fiber:Nutrient; sugar:Nutrient; micronutrients:Record<string,Nutrient>; confidence:string; assumptions:string; base?:Record<string,Nutrient> }
type Props = { records:RecordBase[]; onRefresh:()=>Promise<void>; onNotice:(message:string)=>void }
const panel:React.CSSProperties={background:'var(--panel,#111827)',border:'1px solid var(--line,#263244)',borderRadius:16,padding:16,marginBottom:14}
const field:React.CSSProperties={width:'100%',padding:'10px 12px',borderRadius:10,border:'1px solid var(--line,#334155)',background:'var(--surface,#0b1220)',color:'inherit',minWidth:0}
const label:React.CSSProperties={display:'grid',gap:6,fontSize:12,color:'var(--muted,#94a3b8)'}
const grid:React.CSSProperties={display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(135px,1fr))',gap:10}
const n=(v:unknown)=>Number.isFinite(Number(v))?Number(v):0
const known=(v:unknown):Nutrient=>{if(v===null||v===undefined||v==='')return null;const value=Number(v);return Number.isFinite(value)&&value>=0?value:null}
const macroKcal=(p:number,c:number,f:number)=>Math.round(n(p)*4+n(c)*4+n(f)*9)
async function toBase64(file:File){return await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]||'');reader.onerror=reject;reader.readAsDataURL(file)})}
function normalizeFoods(items:any[]):Food[]{return (Array.isArray(items)?items:[]).map((f:any)=>({name:String(f.name||'Unidentified food'),portion:String(f.portion||'1 serving'),quantity:1,unit:'servings',protein:known(f.protein),carbs:known(f.carbs),fat:known(f.fat),fiber:known(f.fiber),sugar:known(f.sugar),micronutrients:f.micronutrients&&typeof f.micronutrients==='object'?Object.fromEntries(Object.entries(f.micronutrients).map(([key,value])=>[key,known(value)])):{},confidence:String(f.confidence||'medium'),assumptions:String(f.assumptions||''),base:{protein:known(f.protein),carbs:known(f.carbs),fat:known(f.fat),fiber:known(f.fiber),sugar:known(f.sugar)}}))}
function scaled(f:Food){const q=Math.max(0,n(f.quantity)),b=f.base||f;const scale=(value:Nutrient):Nutrient=>value===null?null:Math.round(value*q*100)/100;const protein=scale(b.protein??null),carbs=scale(b.carbs??null),fat=scale(b.fat??null);return{protein,carbs,fat,fiber:scale(b.fiber??null),sugar:scale(b.sugar??null),calories:protein===null||carbs===null||fat===null?null:macroKcal(protein,carbs,fat),micronutrients:Object.fromEntries(Object.entries(f.micronutrients||{}).map(([k,v])=>[k,scale(v)]))}}
export default function NutritionIntelligence({records,onRefresh,onNotice}:Props){
 const savedKey=records.find(r=>r.kind==='setting'&&r.title==='nutrition-ai-key')?.value||{}
 const [mode,setMode]=useState<'photo'|'search'>('photo')
 const [photo,setPhoto]=useState<File|null>(null)
 const [dishName,setDishName]=useState('')
 const [foodQuery,setFoodQuery]=useState('')
 const [searchQuantity,setSearchQuantity]=useState('1')
 const [searchUnit,setSearchUnit]=useState('servings')
 const [foods,setFoods]=useState<Food[]>([])
 const [source,setSource]=useState<'photo'|'search'>('photo')
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [limitations,setLimitations]=useState('')
 const [consent,setConsent]=useState(false)
 const totals=useMemo(()=>foods.reduce((a,f)=>{const v=scaled(f);for(const key of ['calories','protein','carbs','fat','fiber','sugar'] as const)if(v[key]!==null)a[key]+=v[key] as number;else a.incompleteFields+=1;return a},{calories:0,protein:0,carbs:0,fat:0,fiber:0,sugar:0,incompleteFields:0}),[foods])
 async function requestAnalysis(kind:'photo'|'search', correction=''){
  const apiKey=String(savedKey.key||'').trim()
  const model=String(savedKey.model||'gemini-2.5-flash')
  if(!apiKey){setError('Add your Gemini API key in Settings → AI provider and integrations.');return}
  if(kind==='photo'&&!photo){setError('Choose a meal photo first.');return}
  if(kind==='search'&&!foodQuery.trim()){setError('Enter a food or dish name to search.');return}
  if(kind==='search'&&(!Number.isFinite(Number(searchQuantity))||Number(searchQuantity)<=0||Number(searchQuantity)>1000)){setError('Enter a quantity greater than zero and no more than 1,000.');return}
  if(!consent){setError('Confirm that you want to send this photo or food query to Google Gemini for analysis.');return}
  setBusy(true);setError('')
  try{
   const prompt=kind==='photo'
    ? 'Identify each distinct visible food in this meal photograph. User dish/context name: '+(dishName||'not supplied')+'. User corrections: '+(correction||'none')+'. Respect corrected food names. Estimate one stated portion per item. Return ONLY JSON: {"foods":[{"name":"food item","portion":"e.g. 150 g cooked","protein":0,"carbs":0,"fat":0,"fiber":0,"sugar":0,"micronutrients":{"sodium_mg":null,"potassium_mg":null,"calcium_mg":null,"iron_mg":null,"magnesium_mg":null,"vitamin_c_mg":null,"vitamin_a_mcg":null,"vitamin_b12_mcg":null,"zinc_mg":null},"confidence":"low|medium|high","assumptions":"..."}],"limitations":"..."}. Estimate nutrients for stated portion. Do not invent hidden ingredients; use null for unknown micronutrients.'
    : 'Find a reasonable nutrition estimate for food named: '+foodQuery+'. User-selected quantity: '+searchQuantity+' '+searchUnit+'. If the unit is g or ml, return nutrients per 100 g or 100 ml; otherwise return nutrients per one standard serving. Return ONE food item in JSON: {"foods":[{"name":"canonical food name","portion":"nutrition basis, e.g. one medium dosa (80 g)","protein":0,"carbs":0,"fat":0,"fiber":0,"sugar":0,"micronutrients":{"sodium_mg":null,"potassium_mg":null,"calcium_mg":null,"iron_mg":null,"magnesium_mg":null,"vitamin_c_mg":null,"vitamin_a_mcg":null,"vitamin_b12_mcg":null,"zinc_mg":null},"confidence":"low|medium|high","assumptions":"..."}],"limitations":"..."}. Values should be for one standard serving matching portion description; not laboratory verified. Use null for unknown micronutrients.'
   const parts:any[]=[{text:prompt}]
   if(kind==='photo'&&photo)parts.push({inline_data:{mime_type:photo.type||'image/jpeg',data:await toBase64(photo)}})
   const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':apiKey.trim()},body:JSON.stringify({contents:[{parts}],generationConfig:{temperature:0.2,responseMimeType:'application/json'}})})
   const payload=await response.json()
   if(!response.ok)throw new Error(payload.error?.message||'Gemini request failed. Check the API key, model and internet connection.')
   const raw=payload.candidates?.[0]?.content?.parts?.map((p:any)=>p.text||'').join('')||''
   const parsed=JSON.parse(raw)
   const normalized=normalizeFoods(parsed.foods||[])
   if(!normalized.length)throw new Error('No food items returned. Try a clearer photo or more specific food name.')
   if(kind==='search'){const food=normalized[0];if(searchUnit==='g'||searchUnit==='ml'){food.base=Object.fromEntries(Object.entries(food.base||{}).map(([key,value])=>[key,value===null?null:n(value)/100]));food.micronutrients=Object.fromEntries(Object.entries(food.micronutrients||{}).map(([key,value])=>[key,value===null?null:n(value)/100]))}food.quantity=Math.max(0.1,n(searchQuantity));food.unit=searchUnit}
   setFoods(normalized);setSource(kind);setLimitations(String(parsed.limitations||''))
   await onRefresh()
  }catch(e:any){setError(e.message||'Could not analyse the food.')}finally{setBusy(false)}
 }
 function editFood(index:number,patch:Partial<Food>){setFoods(old=>old.map((f,i)=>{if(i!==index)return f;const next={...f,...patch};if(patch.quantity!==undefined)next.quantity=Math.max(0,n(patch.quantity));if(patch.protein!==undefined||patch.carbs!==undefined||patch.fat!==undefined||patch.fiber!==undefined||patch.sugar!==undefined)next.base={protein:n(next.protein),carbs:n(next.carbs),fat:n(next.fat),fiber:n(next.fiber),sugar:n(next.sugar)};return next}))}
 async function saveAnalysisToLibrary(notify=true){
  if(!foods.length)return [] as string[]
  const savedIds:string[]=[]
  for(const food of foods){
   const base=food.base||food,factor=food.unit==='g'||food.unit==='ml'?100:1,completeEnergy=base.protein!==null&&base.carbs!==null&&base.fat!==null,energy=completeEnergy?macroKcal(n(base.protein)*factor,n(base.carbs)*factor,n(base.fat)*factor):null
   const serving=food.unit==='g'?'100 g':food.unit==='ml'?'100 ml':food.portion||'1 serving'
   const existing=records.find(item=>item.kind==='food'&&String(item.title||'').trim().toLowerCase()===food.name.trim().toLowerCase()&&String(item.serving||'')===serving)
   const values={title:food.name,serving,calories:energy,energySource:completeEnergy?'macro-derived':'unknown',protein:base.protein===null?null:base.protein*factor,carbs:base.carbs===null?null:base.carbs*factor,fat:base.fat===null?null:base.fat*factor,fiber:base.fiber===null?null:base.fiber*factor,sugar:base.sugar===null?null:base.sugar*factor,micronutrients:Object.fromEntries(Object.entries(food.micronutrients||{}).map(([key,value])=>[key,value===null?null:n(value)*factor])),nutritionIncomplete:!completeEnergy||base.fiber===null||base.sugar===null,source:'gemini-estimate',estimated:true,confidence:food.confidence,assumptions:food.assumptions,pinned:existing?.pinned??true,active:true,category:'AI reviewed food'}
   if(existing){await updateRecord(existing.id,values);savedIds.push(existing.id)}
   else{const saved=await addRecord({kind:'food',...values});savedIds.push(saved.id)}
  }
  if(foods.length>1){
   const mealName=dishName.trim()||(source==='search'?foodQuery.trim():foods.map(food=>food.name).join(' + '))
   const ingredients=foods.map((food,index)=>{const value=scaled(food);return{foodId:savedIds[index],name:food.name,quantity:food.quantity,unit:food.unit,portion:food.portion,protein:value.protein,carbs:value.carbs,fat:value.fat,calories:value.calories}})
   const micronutrientKeys=new Set(foods.flatMap(food=>Object.keys(food.micronutrients||{})))
   const micronutrients:Record<string,number|null>={}
   for(const key of micronutrientKeys){const values=foods.map(food=>scaled(food).micronutrients[key]);micronutrients[key]=values.some(value=>value==null)?null:values.reduce<number>((sum,value)=>sum+n(value),0)}
   const existingMeal=records.find(item=>item.kind==='food'&&item.foodType==='meal-template'&&String(item.title||'').trim().toLowerCase()===mealName.toLowerCase())
   const fieldComplete=(key:'calories'|'protein'|'carbs'|'fat'|'fiber'|'sugar')=>foods.every(food=>scaled(food)[key]!==null)
   const mealValues={title:mealName,serving:'1 meal',calories:fieldComplete('calories')?totals.calories:null,energySource:fieldComplete('calories')?'macro-derived':'unknown',protein:fieldComplete('protein')?totals.protein:null,carbs:fieldComplete('carbs')?totals.carbs:null,fat:fieldComplete('fat')?totals.fat:null,fiber:fieldComplete('fiber')?totals.fiber:null,sugar:fieldComplete('sugar')?totals.sugar:null,nutritionIncomplete:!['calories','protein','carbs','fat','fiber','sugar'].every(key=>fieldComplete(key as any)),micronutrients,ingredients,source:'gemini-estimate',estimated:true,confidence:'AI reviewed; verify portions',assumptions:foods.map(food=>food.assumptions).filter(Boolean).join(' · '),foodType:'meal-template',category:'Meal template',pinned:existingMeal?.pinned??true,active:true}
   if(existingMeal)await updateRecord(existingMeal.id,mealValues)
   else await addRecord({kind:'food',...mealValues})
  }
  await onRefresh()
  if(notify)onNotice('Reviewed foods and the reusable meal block were saved to your pinned food library.')
  return savedIds
 }
 async function logMeal(){if(!foods.length)return;const savedFoodIds=await saveAnalysisToLibrary(false);const mealName=dishName.trim()||(source==='search'?foodQuery.trim():foods.map(f=>f.name).join(' + '));for(const f of foods){const v=scaled(f);const d=new Date();await addRecord({kind:'foodEntry',title:f.name,foodId:savedFoodIds?.[foods.indexOf(f)],sourceFoodId:savedFoodIds?.[foods.indexOf(f)],meal:'Other',dishName:mealName,quantity:f.quantity,unit:f.unit||'servings',date:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),calories:v.calories,protein:v.protein,carbs:v.carbs,fat:v.fat,fiber:v.fiber,sugar:v.sugar,nutritionIncomplete:v.calories===null||v.protein===null||v.carbs===null||v.fat===null||v.fiber===null||v.sugar===null,micronutrients:v.micronutrients,portion:f.portion,confidence:f.confidence,assumptions:f.assumptions,foodType:source==='photo'?'ai-photo-estimate':'ai-food-search',analysisSource:source,estimated:true,energySource:'macro-derived'})}await onRefresh();setFoods([]);setPhoto(null);setError('');onNotice('Reviewed meal logged to your local food diary and food library.')}
 return <section style={panel}>
  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}><div><div style={{display:'flex',alignItems:'center',gap:8,color:'#67d8ff',fontSize:11,fontWeight:750,letterSpacing:1.2}}><Sparkles size={16}/> FOOD INTELLIGENCE STUDIO</div><h3 style={{margin:'8px 0 4px'}}>Analyse, correct and log a meal</h3><p className="muted-note">AI nutrition values are estimates. Review every food and serving before it enters your diary.</p></div><ShieldCheck size={21}/></div>
  <p className="muted-note">{String(savedKey.key||'').trim()?'Gemini is configured centrally in Settings.':'Configure Gemini in Settings → AI provider and integrations. Manual meal logging remains available without AI.'}</p>
  <div style={{display:'flex',gap:8,margin:'16px 0 12px',flexWrap:'wrap'}}><button className={mode==='photo'?'primary-btn':'secondary-btn'} onClick={()=>{setMode('photo');setError('')}}><Camera size={15}/> Photo analysis</button><button className={mode==='search'?'primary-btn':'secondary-btn'} onClick={()=>{setMode('search');setError('')}}><Search size={15}/> Search food without photo</button></div>
  {mode==='photo'?<div style={grid}><label style={label}>Dish name / context<input style={field} value={dishName} onChange={e=>setDishName(e.target.value)} placeholder="e.g. homemade chicken biryani"/></label><label style={label}>Upload or take a food photo<input style={field} type="file" accept="image/*" capture="environment" onChange={e=>{setPhoto(e.target.files?.[0]||null);setFoods([])}}/></label></div>:<div style={grid}><label style={label}>Food name / dish<input style={field} value={foodQuery} onChange={e=>setFoodQuery(e.target.value)} placeholder="e.g. 2 masala dosa with sambar"/></label><label style={label}>Quantity<input style={field} type="number" min="0.1" step="0.1" value={searchQuantity} onChange={e=>setSearchQuantity(e.target.value)}/></label><label style={label}>Unit<select style={field} value={searchUnit} onChange={e=>setSearchUnit(e.target.value)}><option>servings</option><option>g</option><option>ml</option><option>pieces</option><option>cups</option><option>bowls</option><option>plates</option></select></label></div>}
  <label style={{display:'flex',alignItems:'flex-start',gap:8,fontSize:11,color:'#9fb0c4',marginTop:12}}><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> I approve sending this selected photo or food query to Google Gemini for this analysis. Other diary records are not sent.</label>
  <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:12}}><button className="primary-btn" disabled={busy} onClick={()=>void requestAnalysis(mode)}>{busy?<><RefreshCw size={15}/> Analysing…</>:mode==='photo'?<><Camera size={15}/> Analyse photo</>:<><Search size={15}/> Find nutrition</>}</button>{error&&<span className="error-note">{error}</span>}</div>
  {foods.length>0&&<div style={{marginTop:18}}>
   <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,flexWrap:'wrap'}}><h3 style={{margin:0}}>Review detected food items</h3><b>{totals.incompleteFields?'Partial estimate · ':''}{Math.round(totals.calories)} kcal known</b></div>
   {source==='photo'&&<div style={{display:'flex',gap:8,marginTop:10,flexWrap:'wrap'}}><label style={{...label,flex:1}}>Corrected dish context<input style={field} value={dishName} onChange={e=>setDishName(e.target.value)} placeholder="Correct dish name"/></label><button className="secondary-btn" onClick={()=>void requestAnalysis('photo',foods.map(f=>f.name).join(', '))} disabled={busy}><RefreshCw size={14}/> Reanalyse with corrected names</button></div>}
   {foods.map((f,i)=>{const v=scaled(f);return <article key={i} style={{border:'1px solid var(--line,#29394e)',borderRadius:13,padding:13,marginTop:12}}>
    <div style={grid}><label style={label}>Food item name (editable)<input style={field} value={f.name} onChange={e=>editFood(i,{name:e.target.value})}/></label><label style={label}>Quantity<input style={field} type="number" min="0.1" step="0.1" value={f.quantity} onChange={e=>editFood(i,{quantity:Number(e.target.value)})}/></label><label style={label}>Unit<select style={field} value={f.unit} onChange={e=>editFood(i,{unit:e.target.value})}><option>servings</option><option>g</option><option>ml</option><option>pieces</option><option>cups</option><option>bowls</option><option>plates</option></select></label></div>
    <p className="muted-note">AI portion basis: {f.portion} · Confidence: {f.confidence}. {f.assumptions}</p>
    <div style={{border:'1px solid #24506a',borderRadius:10,padding:11,marginTop:8}}><b style={{color:'#67d8ff'}}>MACRONUTRIENTS · {v.calories===null?'Unknown energy':v.calories+' kcal'} (calculated from macros)</b><div style={grid}>{[['Protein',v.protein,'g'],['Carbohydrates',v.carbs,'g'],['Fat',v.fat,'g'],['Fibre',v.fiber,'g'],['Sugar',v.sugar,'g']].map(([k,val,u])=><div key={String(k)}><b>{val===null?'Unknown':Number(val).toFixed(1)} {u}</b><small style={{display:'block',color:'#94a3b8'}}>{k}</small></div>)}</div></div>
    <div style={{border:'1px solid #334155',borderRadius:10,padding:11,marginTop:8}}><b>MICRONUTRIENTS · estimated when available</b><div style={grid}>{Object.entries(v.micronutrients).map(([k,val])=><div key={k}><b>{val===null?'Unknown':Number(val).toFixed(1)}</b><small style={{display:'block',color:'#94a3b8'}}>{k.replaceAll('_',' ')}</small></div>)}</div></div>
   </article>})}
   <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap',marginTop:14}}><div><b>Meal total · {totals.incompleteFields?'Partial · ':''}{Math.round(totals.calories)} kcal known</b><small style={{display:'block',color:'#94a3b8'}}>P {totals.protein.toFixed(1)}g · C {totals.carbs.toFixed(1)}g · F {totals.fat.toFixed(1)}g</small></div><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button className="secondary-btn" onClick={()=>void saveAnalysisToLibrary(true)}><Save size={15}/> Save to pinned food library</button><button className="primary-btn" onClick={()=>void logMeal()}><Utensils size={15}/> Save to library & log meal</button></div></div>
   {limitations&&<p className="muted-note">{limitations}</p>}
  </div>}
 </section>
}

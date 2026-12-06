export type PhysiologySession = {
  id?: string
  date?: string
  createdAt?: string
  value?: {
    trainingType?: string
    exercise?: string
    muscleGroups?: string[]
    sets?: number
    reps?: number
    weightKg?: number
    rpe?: number
    durationMinutes?: number
    averageHeartRate?: number
    intensity?: string
  }
}
export type NutritionEntry = { calories?: number; protein?: number; carbs?: number; fat?: number; quantity?: number; unit?: string; drinkType?: string; title?: string }
export type SupplementEntry = { value?: { supplementId?: string; name?: string; completed?: boolean } }

const clamp=(v:number,min=0,max=100)=>Math.max(min,Math.min(max,Number.isFinite(v)?v:0))
const num=(v:any)=>Number.isFinite(Number(v))?Number(v):0
const hoursSince=(iso?:string,now=Date.now())=>iso?Math.max(0,(now-new Date(iso).getTime())/3600000):0

export function calculateRecoverySnapshot(sessions:PhysiologySession[],foods:NutritionEntry[],supplements:SupplementEntry[],weightKg=0,now=new Date(),wellness?:{sleepHours?:number;sleepQuality?:number;soreness?:number;energy?:number}){
  const nowMs=now.getTime()
  const recent=sessions.map(s=>{
    const v=s.value||{},hours=hoursSince(s.createdAt,nowMs),type=String(v.trainingType||'Resistance')
    const duration=Math.max(0,num(v.durationMinutes)),rpe=clamp(num(v.rpe),1,10)
    const sets=Math.max(0,num(v.sets)),reps=Math.max(0,num(v.reps)),load=Math.max(0,num(v.weightKg))
    const volume=sets*reps*load
    const resistance=type==='Resistance'
    const intensity=/very hard/i.test(String(v.intensity))?1.15:/hard/i.test(String(v.intensity))?1.08:/easy/i.test(String(v.intensity))?0.82:1
    const base=duration*(rpe/10)*intensity*(resistance?0.85:0.72)+Math.min(24,volume/180)
    const decay=Math.exp(-hours/(resistance?40:26))
    return {session:s,hours,type,duration,rpe,sets,reps,load,volume,base,decay,stress:clamp(base*decay,0,100)}
  }).filter(x=>x.hours<=96)
  const acuteStress=clamp(recent.reduce((sum,x)=>sum+x.stress,0),0,100)
  const mechanicalTension=clamp(recent.filter(x=>x.type==='Resistance').reduce((sum,x)=>sum+Math.min(30,x.volume/220),0),0,100)
  const glycogenDemand=clamp(recent.reduce((sum,x)=>sum+x.duration*(x.type==='Cardio'||x.type==='Endurance'?0.72:x.type==='Resistance'?0.38:0.18)*(x.rpe/10),0),0,100)
  const cnsFatigue=clamp(recent.reduce((sum,x)=>sum+x.duration*Math.max(0,x.rpe-5)*0.11*x.decay,0),0,100)
  const muscleMap=new Map<string,number>()
  for(const x of recent){const groups=x.session.value?.muscleGroups||[];for(const group of groups){const key=String(group).trim();if(!key)continue;muscleMap.set(key,clamp((muscleMap.get(key)||0)+x.stress/Math.max(1,groups.length),0,100))}}
  const muscleGroups=[...muscleMap.entries()].map(([name,stress])=>({name,stress:Math.round(stress),recovery:Math.round(clamp(100-stress))})).sort((a,b)=>b.stress-a.stress)
  const protein=foods.reduce((s,x)=>s+num(x.protein),0),carbs=foods.reduce((s,x)=>s+num(x.carbs),0),calories=foods.reduce((s,x)=>s+num(x.calories),0)
  const waterMl=foods.reduce((s,x)=>{if(String(x.drinkType||'').toLowerCase()!=='water'&&!/water/i.test(String(x.title||'')))return s;const q=num(x.quantity);const u=String(x.unit||'').toLowerCase();return s+q*(u==='ml'?1:u==='bottle'?500:u==='cup'?240:u==='glass'?250:1)},0)
  const supplementNames=supplements.filter(x=>x.value?.completed).map(x=>String(x.value?.name||'').toLowerCase())
  const creatineLogged=supplementNames.some(x=>x.includes('creatine'))
  const hydrationSupport=waterMl>0?clamp(waterMl/2500*100):0
  const proteinSupport=weightKg>0?clamp(protein/(weightKg*1.2)*100):clamp(protein/90*100)
  const carbSupport=clamp(carbs/250*100)
  const nutritionSupport=Math.round((proteinSupport*0.5+carbSupport*0.3+hydrationSupport*0.2))
  const resistanceAge=recent.filter(x=>x.type==='Resistance').reduce((best,x)=>Math.min(best,x.hours),Number.POSITIVE_INFINITY)
  const cardioAge=recent.filter(x=>['Cardio','Endurance'].includes(x.type)).reduce((best,x)=>Math.min(best,x.hours),Number.POSITIVE_INFINITY)
  const mpsWindow=recent.some(x=>x.type==='Resistance'&&x.hours<=48)
  const mpsPhase=mpsWindow?(resistanceAge<=3?'Early post-training':resistanceAge<=24?'Elevated response window':'Later recovery window'):'No recent resistance-session window detected'
  const recoveryProgress=recent.length?clamp(100-acuteStress+nutritionSupport*0.18):100
  const sleepScore=wellness?.sleepHours!=null?clamp(num(wellness.sleepHours)/8*100):null
  const qualityScore=wellness?.sleepQuality!=null?clamp(num(wellness.sleepQuality)*10):null
  const sorenessScore=wellness?.soreness!=null?clamp(100-num(wellness.soreness)*10):null
  const energyScore=wellness?.energy!=null?clamp(num(wellness.energy)*10):null
  const subjectiveSignals=[sleepScore,qualityScore,sorenessScore,energyScore].filter((x):x is number=>x!==null)
  const subjectiveRecovery=subjectiveSignals.length?subjectiveSignals.reduce((a,b)=>a+b,0)/subjectiveSignals.length:null
  const readiness=clamp(100-acuteStress*0.5-cnsFatigue*0.16+nutritionSupport*0.12+(subjectiveRecovery===null?0:(subjectiveRecovery-50)*0.32))
  const pathways=[
    {name:'AMPK / energy sensing',context:recent.some(x=>['Cardio','Endurance'].includes(x.type))?'Endurance work can increase cellular energy-sensing signals; not measured here.':'No endurance-specific stimulus recorded recently.'},
    {name:'mTOR / protein synthesis signalling',context:mpsWindow?'Resistance training can stimulate muscle protein synthesis; adequate dietary protein supports the process. This is a timing context, not a measured MPS rate.':'No recent resistance stimulus inside the illustrative 48-hour window.'},
    {name:'Creatine kinase',context:creatineLogged?'Creatine intake is logged. This app does not measure blood creatine kinase or its clearance.':'No creatine dose logged today; blood enzyme activity is not measured.'},
    {name:'SOD / catalase antioxidant systems',context:'Exercise adaptation can involve endogenous antioxidant enzymes; this tracker does not quantify enzyme activity.'},
    {name:'Mitochondrial / capillary remodeling',context:cardioAge>0?'Repeated endurance training over weeks can support remodeling; one session cannot quantify this adaptation.':'Log repeated endurance sessions to build a training history.'}
  ]
  return {acuteStress:Math.round(acuteStress),mechanicalTension:Math.round(mechanicalTension),glycogenDemand:Math.round(glycogenDemand),cnsFatigue:Math.round(cnsFatigue),muscleGroups,protein:Math.round(protein),carbs:Math.round(carbs),calories:Math.round(calories),waterMl:Math.round(waterMl),creatineLogged,nutritionSupport,recoveryProgress:Math.round(recoveryProgress),readiness:Math.round(readiness),sleepScore:sleepScore===null?null:Math.round(sleepScore),subjectiveRecovery:subjectiveRecovery===null?null:Math.round(subjectiveRecovery),mpsPhase,resistanceHoursSince:Number.isFinite(resistanceAge)?resistanceAge:0,cardioHoursSince:Number.isFinite(cardioAge)?cardioAge:0,pathways,sessionCount:recent.length,modelLabel:'Heuristic estimate · not a physiological measurement'}
}

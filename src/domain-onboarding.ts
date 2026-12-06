type OnboardingRecord = { kind:string; title:string }
export function shouldShowOnboarding(records:OnboardingRecord[]):boolean {
  if(records.some(record=>record.kind==='setting'&&record.title==='onboarding-complete'))return false
  return !records.some(record=>record.kind!=='setting'||record.title!=='ai-governance')
}

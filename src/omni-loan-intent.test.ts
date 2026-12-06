import {describe,expect,it} from 'vitest'
import {parseLoanIntent} from './omni-loan-intent'
describe('OMNI loan intent',()=>{
  it('parses personal loan amounts, interest, EMI and lender',()=>{
    const r=parseLoanIntent([],'Add a personal loan principal ₹5 lakh, outstanding ₹4 lakh, interest 12%, EMI ₹10,000 from HDFC Bank')
    expect(r.status).toBe('ready')
    if(r.status==='ready')expect(r.draft).toMatchObject({title:'Personal Loan',principal:500000,outstanding:400000,interest:12,emi:10000,lender:'HDFC Bank',frequency:'Monthly',defaultedFrequency:true})
  })
  it('supports comma-separated INR values and a named loan type',()=>{
    const r=parseLoanIntent([],'Create a home loan with original principal 25,00,000, outstanding 20,50,000, annual rate 8.5%, monthly payment 22,000, yearly frequency')
    expect(r.status).toBe('ready')
    if(r.status==='ready')expect(r.draft).toMatchObject({title:'Home Loan',principal:2500000,outstanding:2050000,interest:8.5,emi:22000,frequency:'Yearly',defaultedFrequency:false})
  })
  it('asks for missing financial values rather than guessing',()=>{
    expect(parseLoanIntent([],'Add a car loan from SBI','2026-12-06')).toMatchObject({status:'missing',missing:['original principal (₹)','current outstanding principal (₹)','annual interest rate (%)','EMI (₹)']})
  })
  it('rejects outstanding principal greater than original principal',()=>{
    expect(parseLoanIntent([],'Add a personal loan principal ₹2 lakh, outstanding ₹3 lakh, interest 10%, EMI ₹8000')).toMatchObject({status:'invalid'})
  })
  it('rejects implausible interest rates',()=>{
    expect(parseLoanIntent([],'Add a car loan principal ₹2 lakh, outstanding ₹1 lakh, interest 150%, EMI ₹8000')).toMatchObject({status:'invalid'})
  })
  it('does not interpret unrelated loan queries as a create action',()=>{
    expect(parseLoanIntent([],'What are my loans?')).toEqual({status:'not-loan'})
  })
  it('does not infer a lender that was not stated',()=>{
    const r=parseLoanIntent([],'Track a gold loan principal ₹1 lakh, outstanding ₹80,000, interest 11%, EMI ₹5000')
    expect(r.status).toBe('ready')
    if(r.status==='ready')expect(r.draft.lender).toBeUndefined()
  })
})

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {questions} from '../src/questions.ts'
import {designTokens,pagePlan,renderMatrix,samples} from '../src/design.ts'
import {exampleFor} from '../src/example.ts'

const covers={
  pt:'Apresentação',en:'Overview',es:'Presentación',de:'Überblick',ja:'ご提案',fr:'Présentation',
  ru:'Обзор',it:'Presentazione',nl:'Overzicht',pl:'Prezentacja',tr:'Genel bakış',
  id:'Gambaran umum',zh:'方案概览',fa:'معرفی',cs:'Přehled'
}
const codes=Object.keys(covers) as (keyof typeof covers)[]

test('Cada idioma oferece oito perguntas e dicas próprias para o briefing.',()=>{
  assert.deepEqual(Object.keys(questions).sort(),[...codes].sort())
  for(const code of codes){
    assert.equal(questions[code].length,8,code)
    for(const pair of questions[code]){
      assert.equal(pair.length,2)
      assert(pair.every(value=>value.trim().length>0))
    }
  }
  for(let i=0;i<8;i++)for(const part of [0,1]){
    assert.equal(new Set(codes.map(code=>questions[code][i][part])).size,codes.length)
  }
})

test('As amostras do estudo usam o idioma da peça e mantêm os prazos na página de risco.',()=>{
  for(const code of codes){
    const {study,brief,deck}=exampleFor(code)
    const plan=pagePlan(study,study.art)
    assert.equal(plan.risk,4,code)
    assert.equal(plan.content,3,code)
    const pages=samples(study,study.art,deck.brand,brief.language)
    const lang=`<html lang="${brief.language}" dir="${code==='fa'?'rtl':'ltr'}">`
    assert(pages.every(html=>html.includes(lang)),code)
    assert(pages[0].includes(`<span class="label">${covers[code]}</span>`),code)
    const output=renderMatrix(deck,study.art,brief.language)
    assert(output.includes(lang))
    for(const page of deck.pages){
      assert(output.includes(`<span class="label">${page.label}</span>`),code)
    }
  }
})

test('Os índices e marcadores respeitam o idioma. Marca, títulos e textos inseridos ficam intactos.',()=>{
  const {study,deck}=exampleFor('en')
  deck.brand='Onda 42'
  deck.pages[1]={kind:'comparison',title:'Carta 8',body:'Pedido X1',label:'Amostras 2026',points:['Lado 1','Lado 2']}
  for(const [name,tag,a,b] of [['فارسی','fa','الف','ب'],['Русский','ru','А','Б'],['简体中文','zh-Hans','甲','乙'],['cs_CZ','cs-CZ','A','B']]){
    const html=renderMatrix(deck,study.art,name)
    assert(html.includes(`lang="${tag}"`))
    for(const marker of [a,b])assert(html.includes(`<b aria-hidden="true">${marker}</b>`))
    for(const raw of [deck.brand,'Carta 8','Pedido X1','Amostras 2026','Lado 1','Lado 2'])assert(html.includes(raw))
    if(tag==='fa')assert(html.includes('۰۲ / ۰۵'))
  }
  const [unknown]=samples(study,study.art,deck.brand,'Outro idioma')
  assert(unknown.includes('lang="und"'))
  assert(unknown.includes('<span class="label"></span>'))
})

test('Os limites refletem a largura do alfabeto e a fonte local preserva as famílias de reserva.',()=>{
  const {study}=exampleFor('en')
  const budget=(text:string)=>{
    const copy=structuredClone(study)
    copy.story[0].argument=text
    copy.story[0].title=text
    return pagePlan(copy,copy.art).pages[0]
  }
  const latin=budget('a'.repeat(28)),cjk=budget('中'.repeat(28)),fa=budget('ب'.repeat(28))
  assert.equal(cjk.titleLimit,Math.floor(latin.titleLimit/2))
  assert.equal(cjk.density,'alta')
  assert(fa.bodyLimit<latin.bodyLimit&&fa.bodyLimit>cjk.bodyLimit)
  for(const [language,type] of [['ja','Yu Gothic'],['zh-CN','YaHei'],['fa-IR','Tahoma']]){
    const {typography}=designTokens(study.art,{font:'local'},language)
    assert(typography.body.includes(type))
    assert(typography.heading.startsWith('LocalHeading, '+typography.fallback))
    assert.equal(typography.tracking,0)
    assert.equal(typography.direction,language==='fa-IR'?'rtl':'ltr')
  }
})

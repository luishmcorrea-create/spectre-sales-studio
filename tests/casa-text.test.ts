import test from 'node:test'
import assert from 'node:assert/strict'
import {casaFor} from '../src/casa.ts'
import {nativeNames,tag,type Locale} from '../src/languages.ts'
import {parseDeck,parseStudy,task} from '../src/tasks.ts'
import {storyFor,orderStory} from '../src/narrative.ts'
import type {Project} from '../src/types.ts'

const locales=Object.keys(nativeNames) as Locale[]
const currency=(s:string)=>Number(s.match(/R\$ ([\d.]+)/)?.[1].replaceAll('.',''))
const digits=(s:string)=>s.replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))

test('Casa de Junho mantém o briefing, o roteiro e a peça coerentes nos 15 idiomas',()=>{
  assert.equal(locales.length,15)
  const openings=new Set<string>()
  for(const locale of locales){
    const {brief,study,deck}=casaFor(tag(locale))
    assert.equal(brief.language,tag(locale))
    assert.equal(brief.answers.filter(a=>a.trim()).length,8)
    assert.equal(brief.name,'Casa de Junho')
    assert.equal(deck.brand,brief.name)
    assert.deepEqual(parseStudy(JSON.stringify(study)),study,locale)
    assert.deepEqual(parseDeck(JSON.stringify(deck)),deck,locale)
    assert.equal(deck.pages.length,10)
    assert.equal(study.story.length,10)
    assert.deepEqual(deck.pages.map(p=>p.points.length),[0,0,0,3,0,0,2,3,2,0])
    assert.deepEqual(study.art.colors,['#F9F5EB','#15362F','#30564B'])
    assert.equal(study.art.font,'serif')
    openings.add(deck.pages[0].body)
    for(const [i,row] of study.story.entries()){
      assert.equal(row.title,deck.pages[i].title)
      assert.equal(row.argument,deck.pages[i].body)
      assert.ok(row.transition&&row.goal)
      assert.ok(brief.sources[0].text.includes(row.argument!))
    }
    const project={brief,study,sample:true} as Project
    const narrative=storyFor(project,[],deck)
    assert.deepEqual(orderStory(project,narrative,[]).narrative,narrative)
    const ordered={...deck,pages:deck.pages.map((page,i)=>({...page,id:narrative[i].id}))}
    assert.deepEqual(parseDeck(JSON.stringify(ordered),narrative),deck)
  }
  assert.equal(openings.size,locales.length)
})

test('na ficha e nas páginas, cada divisão fecha o valor da casa e o sinal é de 30%',()=>{
  for(const locale of locales){
    const {brief,deck}=casaFor(locale)
    const sheet=brief.sources[0].text
    const [, , , , ,route,price,shares,payment,cta]=deck.pages
    assert.match(route.body,/São Bento do Sapucaí, SP/)
    assert.match(cta.body,/WhatsApp/)
    const total=currency(price.title)
    assert.equal(total,6600)
    for(const [index,point] of shares.points.entries()){
      const guests=[6,8,12][index]
      assert.ok(sheet.includes(point))
      assert.ok(digits(point).startsWith(String(guests)))
      assert.equal(currency(point)*guests,total)
    }
    assert.equal(currency(payment.points[0]),total*0.3)
    assert.equal(currency(payment.points[1]),total*0.7)
    assert.ok(digits(payment.points[1]).includes('7'))
    for(const point of payment.points)assert.ok(sheet.includes(point))
  }
  const {pages}=casaFor('pt-BR').deck
  assert.equal(pages[0].body,'De segunda a quarta, a casa fica só para a sua equipe.')
  assert.match(pages[7].points[1],/4 individuais e 2 duplos/)
  assert.match(pages[8].body,/Aguardem a proposta antes de pagar/)
})

test('a nota comercial desatualizada é privada e só a ficha está liberada para publicação',()=>{
  for(const locale of locales){
    const {brief,study,deck}=casaFor(locale)
    assert.deepEqual(brief.sources.map(s=>[s.share,s.publish]),[[true,true],[false,false],[true,false]])
    const note=brief.sources[1]
    assert.equal(note.name,'nota-comercial.md')
    const line=note.text.match(/^> (.+)$/m)?.[1]
    assert.ok(line&&line.includes('R$ 550'))
    for(const output of [task('study',{brief}).prompt,task('deck',{brief,study,art:study.art}).prompt,JSON.stringify(study),JSON.stringify(deck)]){
      assert.ok(!output.includes(line))
      assert.ok(!output.includes(note.name))
    }
  }
})

test('cada chamada retorna uma cópia independente e aceita códigos regionais',()=>{
  const a=casaFor('pt')
  a.study.art.colors[0]=''
  a.brief.answers[0]=''
  a.deck.pages[3].points.pop()
  const b=casaFor('pt-BR')
  assert.equal(b.study.art.colors[0],'#F9F5EB')
  assert.ok(b.brief.answers[0])
  assert.equal(b.deck.pages[3].points.length,3)
  assert.deepEqual(casaFor('constructor'),b)
  assert.deepEqual(casaFor('EN_US'),casaFor('en'))
  assert.deepEqual(casaFor('zh'),casaFor('zh-CN'))
})

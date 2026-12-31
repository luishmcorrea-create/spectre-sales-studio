import test from 'node:test'
import assert from 'node:assert/strict'
import {chaveFor} from '../src/chave.ts'
import {nativeNames,tag,type Locale} from '../src/languages.ts'
import {task,parseDeck,parseStudy} from '../src/tasks.ts'
import {orderStory,storyFor} from '../src/narrative.ts'
import {protectOutput} from '../src/evidence.ts'
import type {Project} from '../src/types.ts'

const locales=Object.keys(nativeNames) as Locale[]
const digits=(text:string)=>text.replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))

test('Chave 15 oferece oito páginas e oito respostas na língua da apresentação',()=>{
  const introductions=new Set<string>()
  for(const locale of locales){
    const {brief,study,deck}=chaveFor(tag(locale))
    assert.equal(brief.language,tag(locale))
    assert.equal(brief.answers.filter(x=>x.trim()).length,8)
    assert.equal(brief.name,'Chave 15')
    assert.equal(deck.brand,brief.name)
    assert.deepEqual(parseStudy(JSON.stringify(study)),study,locale)
    assert.deepEqual(parseDeck(JSON.stringify(deck)),deck,locale)
    assert.deepEqual(deck.pages.map(p=>p.points.length),[0,1,3,2,2,3,0,0])
    assert.deepEqual(study.art.colors,['#FDE790','#12297A','#12297A'])
    assert.equal(study.art.font,'sans')
    assert.equal(study.art.motif,'geometry')
    assert.equal(study.art.style,'poster')
    introductions.add(deck.pages[0].body)
    const p:Project={id:'demo',sample:true,sampleEdition:'chave',step:'strategy',route:'demo',studyVia:'demo',
      edition:0,question:0,rev:1,updated:'',brief,study}
    const narrative=storyFor(p,[],deck)
    assert.equal(narrative.length,8)
    assert.deepEqual(orderStory(p,narrative,[]).narrative,narrative)
    for(const [i,page] of deck.pages.entries()){
      const row=narrative[i]
      assert.equal(row.title,page.title)
      assert.equal(row.argument,page.body)
      assert.ok(row.transition&&row.goal)
      for(const text of [page.body,...page.points])assert.ok(brief.sources[0].text.includes(text),locale)
    }
  }
  assert.equal(introductions.size,15)
})

test('o anúncio mantém preço, mínimo e cobrança à parte sem fabricar links nem divulgar a nota privada',()=>{
  for(const locale of locales){
    const {brief,study,deck}=chaveFor(locale)
    const [sheet,note,manual]=brief.sources
    assert.deepEqual([sheet,note,manual].map(s=>[s.share,s.publish]),[[true,true],[false,false],[true,false]])
    assert.equal(note.name,'nota-comercial.md')
    const expired=note.text.split('\n> ')[1]
    assert.ok(expired)
    const [, , ,price,minimum,,invite]=deck.pages
    assert.ok(price.title.includes('R$ 85')&&invite.body.includes('R$ 85'),locale)
    assert.match(price.points[0],/Pix/)
    assert.match(digits(minimum.title),/6/)
    assert.match(digits(invite.body),/6/)
    assert.doesNotMatch(invite.body,/https?:|www\.|@\w|\[.+?\]/)
    const input={brief,study,art:study.art}
    for(const str of [task('study',input).prompt,task('deck',input).prompt,JSON.stringify(deck),JSON.stringify(study)])
      assert.ok(!str.includes(expired),locale)
    protectOutput(input,JSON.stringify(deck),true)
  }
})

test('a oferta em português conserva as condições do ensaio e as configurações não vazam entre projetos',()=>{
  const {deck}=chaveFor('pt-BR')
  assert.equal(deck.pages[0].body,'Oficina de bicicletas no seu condomínio')
  assert.equal(deck.pages[1].points[0],'O condomínio não paga nada.')
  assert.match(deck.pages[3].points[1],/Peças à parte.*aprovação/)
  assert.match(deck.pages[4].body,/seis inscrições até quinta às 18h/)
  assert.match(deck.pages[6].body,/sábado, das 9h às 13h/)
  assert.match(deck.pages[7].body,/bairro do condomínio e duas opções de sábado/)
  deck.pages[3].points[1]=''
  assert.ok(chaveFor('pt').deck.pages[3].points[1])
  assert.deepEqual(chaveFor('desconhecido'),chaveFor('pt'))
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {exampleBrief,exampleDeck,exampleFor,exampleStudy} from '../src/example.ts'
import {parseStudy,parseDeck,task} from '../src/tasks.ts'
import {storyFor} from '../src/narrative.ts'
import {pagePlan} from '../src/design.ts'
import type {Project} from '../src/types.ts'

const languages=['pt-BR','en','es','de','ja','fr','ru','it','nl','pl','tr','id','zh-CN','fa','cs']

test('o exemplo original e os projetos em cada idioma continuam independentes',()=>{
  const pt={brief:exampleBrief,study:exampleStudy,deck:exampleDeck}
  for(const code of ['pt','pt-BR','','desconhecido','constructor'])assert.deepEqual(exampleFor(code),pt)
  assert.deepEqual(exampleFor('EN-US'),exampleFor('en'))
  assert.deepEqual(exampleFor('zh'),exampleFor('zh-CN'))
  for(const code of languages){
    const {brief,study,deck}=exampleFor(code)
    brief.answers[0]=''
    brief.sources[0].text=''
    study.story[0].title=''
    study.art.colors[0]=''
    deck.pages[2].points.length=0
    const fresh=exampleFor(code)
    assert.ok(fresh.brief.answers[0]&&fresh.brief.sources[0].text&&fresh.study.story[0].title,code)
    assert.equal(fresh.study.art.colors[0],'#F6EFE3',code)
    assert.equal(fresh.deck.pages[2].points.length,3,code)
  }
})

test('os exemplos mantêm o contrato de cinco páginas e a condição de prazo no ponto de maior risco',()=>{
  for(const language of languages){
    const {brief,study,deck}=exampleFor(language)
    assert.equal(brief.language,language)
    assert.equal(brief.name,'Linha de Barro')
    assert.equal(brief.answers.filter(Boolean).length,8,language)
    assert.deepEqual(parseStudy(JSON.stringify(study)),study,language)
    assert.deepEqual(parseDeck(JSON.stringify(deck)),deck,language)
    assert.deepEqual(study.art.colors,exampleStudy.art.colors,language)
    const p:Project={id:'exemplo',rev:1,updated:'',step:'strategy',sample:true,question:0,route:'demo',edition:0,brief,study}
    const story=storyFor(p,[],deck)
    const plan=pagePlan(study,study.art,undefined,story)
    assert.deepEqual(plan.pages.map(p=>p.kind),['cover','problem','process','proof','action'],language)
    assert.equal(plan.risk,4,language)
    assert.equal(plan.content,3,language)
    assert.deepEqual(story.map(s=>[s.title,s.argument]),deck.pages.map(p=>[p.title,p.body]),language)
    if(language!=='pt-BR'){
      assert.ok(study.story.every(page=>page.transition&&page.argument),language)
      assert.ok(brief.sources[0].text.includes(deck.pages[3].body),language)
      assert.ok(study.evidence[1].includes(deck.pages[3].body),language)
    }
  }
})

test('a nota desatualizada fica fora dos pedidos, do estudo e das páginas nos 15 idiomas',()=>{
  const permissions=(brief:typeof exampleBrief)=>brief.sources.map(s=>[s.name,s.share,s.publish])
  for(const language of languages){
    const {brief,study,deck}=exampleFor(language)
    assert.deepEqual(permissions(brief),permissions(exampleBrief),language)
    const note=brief.sources[1].text.match(/^> (.+)$/m)?.[1]
    assert.ok(note,language)
    const studyPrompt=task('study',{brief}).prompt
    const deckPrompt=task('deck',{brief,study,art:study.art}).prompt
    for(const content of [studyPrompt,deckPrompt,JSON.stringify(study),JSON.stringify(deck)])
      assert.ok(!content.includes(note),language)
  }
})

import {tr,ui,markup} from './i18n.js'
import type {Art,Project,StoryPage} from '../src/types.js'
import {samples} from '../src/design.js'
import {sampleDeck} from './direction.js'
import {labels} from '../src/narrative.js'

export type Proposal={art?:Art,narrative?:StoryPage[],why:string}
const esc=(v:string)=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function compareProposal(p:Project,before:StoryPage[],current:Art|undefined,result:Proposal) {
  const diff=(label:string,x:string,y:string)=>x===y?'':ui`<section class="scriptChange"><div><b>${label} · Atual</b><p dir="auto">${esc(x)}</p></div><div><b>Proposta</b><p dir="auto">${esc(y)}</p></div></section>`
  let html=''
  if(result.art&&current){
    const sample=(art:Art,label:string)=>`<div><b>${label}</b><iframe sandbox title="${label}" srcdoc="${esc(samples(p.study!,art,p.brief.name,p.brief.language,{},sampleDeck(p),p.narrative)[0])}"></iframe></div>`
    const description=(a:Art)=>[
      a.concept, a.colors.join(' · '), {editorial:tr('Editorial'),poster:tr('Cartaz'),technical:tr('Técnico')}[a.style||'editorial'],
      a.background==='fixed'?tr('Fundo fixo'):tr('Alternar fundos'),a.font==='serif'?tr('Com serifa'):tr('Sem serifa'),
      a.motif==='ceramic'?tr('Cerâmica'):tr('Geometria'),a.spacing==='airy'?tr('Mais respiro'):tr('Espaçamento regular'),
      {auto:tr('Fotos e formas'),type:tr('Só tipografia'),diagram:tr('Sem fotos')}[a.images||'auto'],a.rules
    ].join(' · ')
    html=ui`<div class="proofPair">${sample(current,tr('Atual'))}${sample(result.art,tr('Proposta'))}</div><p>Comparação de estilo sem os arquivos da marca. Confira a aplicação no rascunho antes de aprovar.</p>`
      +diff(tr('Direção'),description(current),description(result.art))
  }
  if(result.narrative)html=result.narrative.map((item,i)=>
    (Object.keys(labels) as Array<keyof typeof labels>).map(k=>diff(tr('Pág. ')+(i+1)+' · '+labels[k],before[i][k],item[k])).join('')
  ).join('')
  return ui`<p dir="auto">${esc(result.why)}</p>${html||markup('<p>O texto permanece igual.</p>')}
    <div class="actions"><button data-action="leaveRefine">Descartar proposta</button>${html?markup('<button class="primary" data-action="useRefine">Aplicar ao rascunho</button>'):''}</div>`
}

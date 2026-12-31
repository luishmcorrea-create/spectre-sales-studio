import type { Deck, Finding, Project, StoryPage, Study } from './types.js'
import {hasEdition} from './samples.ts'

// Compartilhado entre navegador e servidor. As posições podem mudar, os
// identificadores remetem às páginas do estudo no momento da sua aceitação.
type Claim = Pick<Finding, 'pages'> & { id:string }
const pad = (n:number) => String(n).padStart(2,'0')
const transitions = [
  'Mostre a dúvida que a foto deixa em aberto.',
  'Explique como a equipe pode testar a peça no salão.',
  'Antes de pedir a escolha, esclareça o prazo de resposta da oficina.',
  'Com as condições claras, peça uma única escolha à compradora.',
]

export function storyFor(p:Project, trace:Claim[], example?:Deck):StoryPage[] {
  if (p.narrative) return structuredClone(p.narrative)
  const study = p.study!
  return study.story.map((item,i) => {
    const next = study.story[i+1]
    return {
      id:'p'+pad(i+1), title:item.title, goal:item.goal,
      ...(item.visual&&{visual:item.visual}),
      // Em estudos antigos, a frase principal é o único texto comercial.
      // A intenção e os bastidores do estudo nunca viram texto por acidente.
      argument:item.argument || example?.pages[i]?.body || item.title,
      transition:item.transition || (example && !hasEdition(p) && transitions[i]) || next?.title ||
        ([...study.next].length <= 240 ? study.next : item.title),
      claimIds:trace.filter(c=>c.pages.includes(i+1)).map(c=>c.id),
    }
  })
}

export const limits = { title:76, goal:900, argument:180, transition:240 }
export const labels = { title:'Título', goal:'Função comercial', argument:'Argumento', transition:'Transição' }
type Field = keyof typeof limits
function field(value:unknown, key:Field, n:number) {
  const text = typeof value==='string' ? value.trim().replace(/\s+/gu,' ') : ''
  if (!text || /[\u0000-\u0008\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.test(text) || [...text].length>limits[key]) {
    throw Error('Página '+n+' · '+labels[key]+'. Use texto simples de até '+limits[key]+' caracteres.')
  }
  return text
}

// Recebe dados não confiáveis. Só aceita as páginas deste estudo, sem criar
// afirmações ou permitir que um pedido troque os vínculos de outra página.
export function orderStory(p:Project, data:unknown, trace:Claim[]) {
  if (!p.study) throw Error('Confira o estudo antes de revisar o roteiro.')
  const original = storyFor(p,trace)
  if (!Array.isArray(data) || data.length<3) throw Error('O roteiro precisa de pelo menos três páginas.')
  const sources=new Map(original.map(row=>[row.id,row]))
  const used = new Set<string>()
  const narrative:StoryPage[] = data.map((item,i) => {
    const source = sources.get(item?.id)
    if (!source || used.has(source.id)) throw Error('Há uma página desconhecida ou repetida no roteiro.')
    used.add(source.id)
    if (!Array.isArray(item.claimIds) || item.claimIds.length!==source.claimIds.length ||
      source.claimIds.some((id,j)=>id!==item.claimIds[j])) throw Error('Os vínculos com o estudo mudaram. Confira as evidências.')
    return {
      id:source.id, claimIds:[...source.claimIds],
      ...(source.visual&&{visual:source.visual}),
      title:field(item.title,'title',i+1), goal:field(item.goal,'goal',i+1),
      argument:field(item.argument,'argument',i+1), transition:field(item.transition,'transition',i+1),
    }
  })
  if (narrative[0].id!==original[0].id || narrative.at(-1)!.id!==original.at(-1)!.id)
    throw Error('Mantenha a capa no começo e a chamada para ação no fim do roteiro.')
  return alignStory(p,original,narrative,trace)
}

// A revisão de texto já tem a nova sequência validada. Só o editor de
// roteiro e essa revisão podem remapear as referências do projeto salvo.
export function alignStory(p:Project,original:StoryPage[],narrative:StoryPage[],trace:Claim[]){
  if(!p.study)throw Error('Confira o estudo antes de revisar o roteiro.')
  const positions=new Map(narrative.map((row,i)=>[row.id,i+1]))
  const pageNumber = (old:number)=>positions.get(original[old-1]?.id)??0
  const study:Study = structuredClone(p.study)
  study.story=narrative.map(({title,goal})=>({title,goal}))
  const omittedClaims:NonNullable<Project['omittedClaims']>=[]
  for (const [i,finding] of (study.analysis?.findings||[]).entries()) {
    const before=finding.pages
    finding.pages=finding.pages.map(pageNumber).filter(Boolean).sort((a,b)=>a-b)
    if (!finding.pages.length) {
      // Nunca aceitar uma justificativa de exclusão vinda do cliente ou da
      // IA. Só o desaparecimento real de todas as páginas de origem a cria.
      const id=trace[i]?.id
      if(!id)throw Error('Confira o vínculo com a afirmação antes de retirar a página.')
      const prior=p.omittedClaims?.find(c=>c.id===id)
      const removedPageIds=before.length?before.map(n=>{
        const source=original[n-1]
        if (!source?.claimIds.includes(id) || positions.has(source.id)) throw Error('O vínculo com a página de origem mudou.')
        return source.id
      }):prior?.removedPageIds
      if(!removedPageIds?.length)throw Error('Vincule cada achado a uma página existente no roteiro.')
      omittedClaims.push({id,removedPageIds:[...new Set(removedPageIds)]})
    }
  }
  if (study.photo) {
    const photo=study.photo, old=photo.page
    const page=pageNumber(old)
    if (!page) {
      // O estudo com pesquisa exige photo. Uma nova página não herda a
      // sugestão removida, nem o compositor recebe uma ordem para usar foto.
      Object.assign(photo,{page:1,mode:'none',reason:'A página sugerida para a foto saiu do roteiro. Confira as imagens antes de aprovar a arte.'})
    } else if (page!==old) {
      photo.page=page
      photo.reason=photo.reason.replace(/(página |page |pág\. )(\d+)\b/giu,
        (full,prefix,n)=>Number(n)===old ? prefix+pad(page) : full)
    }
  }
  const media=structuredClone(p.media)
  if (media) media.photos=media.photos.flatMap(slot=>{
    const page=pageNumber(slot.page)
    return page ? [{...slot,page}] : []
  })
  return {study,narrative,media,omittedClaims}
}

// A ligação automática aponta para o título seguinte. Ao mudar a ordem,
// preservar o texto escrito pelo autor e pedir revisão das ligações afetadas.
function changePosition(rows:StoryPage[], from:number, to?:number) {
  const successors=new Map(rows.map((row,i)=>[row.id,rows[i+1]]))
  if (from<=0 || from>=rows.length-1 || (to!==undefined && (to<=0 || to>=rows.length-1)))
    throw Error('Escolha uma página entre a capa e a chamada final.')
  if (to===undefined && rows.length<=3) throw Error('O roteiro precisa de pelo menos três páginas.')
  const [moved]=rows.splice(from,1)
  if (to!==undefined) rows.splice(to,0,moved)
  rows.forEach((row,i)=>{
    const oldNext=successors.get(row.id)
    const next=rows[i+1]
    if (next && oldNext?.id!==next.id && (row.transition===oldNext?.title || transitions.includes(row.transition)))
      row.transition=next.title
  })
}

function unquote(text:string) {
  return text.trim().replace(/^["'“‘](.*)["'”’]$/u,'$1').trim()
}
export function localSuggestion(rows:StoryPage[], request:string, scope?:string):StoryPage[] {
  const copy=structuredClone(rows)
  const raw=request.trim().replace(/\s+/gu,' ')
  if (!raw || raw.length>1600) throw Error('Escreva um ajuste de até 1.600 caracteres.')
  const target=scope?rows.findIndex(row=>row.id===scope):undefined
  if (target===-1) throw Error('Escolha uma página deste roteiro.')
  const explicit=raw.split(/ (?:por|para|pra) |: /iu)[0].match(/\bp[áa]gina (\d+)\b/iu)
  const index=explicit ? Number(explicit[1])-1 : target
  if (index!==undefined && (!rows[index] || (target!==undefined && target!==index)))
    throw Error('A página do pedido difere da seleção. Confira a página ou selecione o roteiro inteiro.')
  const move=raw.match(/^(?:mova|mover|passe|leve|coloque|quero mover) (?:a )?(?:p[áa]gina \d+ |esta p[áa]gina )?(?:para|pra) (?:a )?(?:p[áa]gina |posi[çc][ãa]o )?(\d+)[.!]?$/iu)
  if (move && index!==undefined) changePosition(copy,index,Number(move[1])-1)
  else if (index!==undefined && /^(?:retire|remova|remover|exclua|excluir|tire) (?:a |esta )?p[áa]gina(?: \d+)?[.!]?$/iu.test(raw)) {
    changePosition(copy,index)
  } else {
    const edit=raw.match(/^(?:(?:na )?p[áa]gina \d+[,:]? )?(?:(?:mude|alterar|altere|troque|defina|use|quero|substitua) (?:o |a )?)?(t[íi]tulo|argumento|mensagem|fun[çc][ãa]o|transi[çc][ãa]o|objetivo)(?: da p[áa]gina \d+)?(?: para | por | pra |: | como )(.+)$/iu)
    const replace=raw.match(/^(?:troque|trocar|substitua|substituir|mude) (.+?) (?:por|para) (.+)$/iu)
    if (edit && index!==undefined) {
      const key:Field = /t[íi]tulo/iu.test(edit[1])?'title':/objetivo|fun/iu.test(edit[1])?'goal':/transi/iu.test(edit[1])?'transition':'argument'
      copy[index][key]=field(unquote(edit[2]),key,index+1)
    } else if (replace && !edit) {
      const before=unquote(replace[1]), after=unquote(replace[2])
      if (!before || !after) throw Error('Indique o trecho atual e como ele deve ficar.')
      copy.forEach((page,i)=>{
        if (index!==undefined && i!==index) return
        for (const key of Object.keys(limits) as Field[]) {
          page[key]=field(page[key].replaceAll(before,()=>after),key,i+1)
        }
      })
    } else throw Error(edit ? 'Selecione uma página para alterar esse campo.' : 'Para interpretar esse pedido, use a IA ou edite os campos da página. Nenhum dado saiu do computador.')
  }
  if (JSON.stringify(copy)===JSON.stringify(rows)) throw Error('Nenhuma alteração encontrada. Confira o texto e a página selecionada.')
  return copy
}

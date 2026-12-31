import type {Project,RenderMedia} from './types.js'
import {exampleFor} from './example.ts'
import {casaFor} from './casa.ts'
import {chaveFor} from './chave.ts'

export const samplesById={barro:exampleFor,casa:casaFor,chave:chaveFor} as const
export type Edition=keyof typeof samplesById
export function editionOf(id:unknown):Edition{
  if(id===undefined)return 'barro'
  if(id==='barro'||id==='casa'||id==='chave')return id
  throw Error('Escolha um dos exemplos disponíveis.')
}
// A ausência de edição identifica a Linha de Barro salva nas versões anteriores.
export const hasEdition=(p:Project)=>p.sample&&editionOf(p.sampleEdition)!=='barro'
export const demoFor=(p:Project,language=p.brief.language)=>samplesById[editionOf(p.sampleEdition)](language)
export function withEdition(p:Project,media:RenderMedia,assets?:Record<string,string>):RenderMedia{
 if(!hasEdition(p)||p.studyVia!=='demo'||!assets)return media
 const ids=p.narrative?.map(x=>Number(x.id.slice(1)))
 return p.sampleEdition==='chave'?{...media,chave:true,chaveAssets:assets,chaveOrder:ids}:{...media,casa:true,casaAssets:assets,casaOrder:ids}
}


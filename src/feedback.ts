import type {Notes,Project,Deck,TaskInput,ReportPhase} from './types.ts'
import {revisionTask,revisionResult} from './revisions.ts'
import {isChoice} from './providers.ts'
import type {Connections} from './connections.ts'
import {createHash} from 'node:crypto'
import {load,write,edition} from './storage.ts'

function entry(s:unknown,max=800){
 if(typeof s!=='string'||s.length>max||/[\x00-\x08\x0b\x0c\x0e-\x1f]/u.test(s))throw Error('Revise a extensão e o conteúdo do comentário.')
 return s
}
export function readNotes(deck:Deck,data:unknown):Notes{
 const x=data as Notes
 if(!x||!Array.isArray(x.pages)||x.pages.length!==deck.pages.length)throw Error('As orientações devem corresponder a esta versão.')
 const notes:Notes={all:entry(x.all,2400),brand:entry(x.brand),pages:deck.pages.map((page,i)=>{
   const c=x.pages[i]
   if(!c||!Array.isArray(c.points)||c.points.length!==page.points.length)throw Error('Confira as orientações dos itens.')
   return {label:entry(c.label),title:entry(c.title),body:entry(c.body),points:c.points.map(v=>entry(v))}
 })}
 return notes
}
export function hasNotes(n?:Notes){
 return !!n&&[n.all,n.brand,...n.pages.flatMap(x=>[x.label,x.title,x.body,...x.points])].some(s=>s.trim())
}
export function revisionJob(p:Project,input:TaskInput){
 if(p.step!=='review'||!p.deck||!p.notes||!hasNotes(p.notes))throw Error('Informe o que a IA deve ajustar.')
 const job=revisionTask(input,p.deck,p.notes)
 const locked=p.narrative?.flatMap((row,i)=>p.locks?.[row.id]?.length?[{page:i+1,fields:p.locks[row.id]}]:[])??[]
 if(locked.length)job.prompt='Preserve literalmente os campos protegidos, inclusive pontos e ordem. page protege a página inteira. Não retire a página protegida. '+JSON.stringify(locked)+'\n'+job.prompt
 return {...job,key:createHash('sha256').update(p.id+'|'+p.rev+'|'+job.prompt).digest('hex')}
}
export async function propose(p:Project,input:TaskInput,body:Record<string,unknown>,check:(p:Project,d:Deck,origins?:number[])=>void,signal:AbortSignal|undefined,desk:Connections,report?:ReportPhase){
 const job=revisionJob(p,input)
 if(body.key!==job.key)throw Error('A orientação mudou. Confira novamente a instrução.')
 const via=body.route
 if(!isChoice(via))throw Error('Escolha o chat, o terminal ou a API.')
 if(via==='codex'&&body.confirm!==true)throw Error('Autorize a revisão pelo Codex.')
 const raw=via!=='manual'?await desk.generate(p,body,job,signal,report):entry(body.text,100000)
 signal?.throwIfAborted()
 report?.('checking')
 if((await load(p.id)).rev!==p.rev)throw Error('O projeto foi alterado em outra janela. Reabra para continuar.')
 let result
 try{
   result=revisionResult(raw,p.deck!,p.notes!)
   check(p,result.deck,result.origins)
 }catch(err){
   return {message:(err as Error).message,repair:raw.slice(0,100000)}
 }
 await write(p.id,'internal/handoff/revisao-'+edition(p)+'-'+p.rev+'.md',job.prompt)
 p.proposed={...result,via}
 return null
}

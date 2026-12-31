import { lookup } from 'node:dns/promises'
import { request } from 'node:https'
import { BlockList, isIP } from 'node:net'
import type { IncomingHttpHeaders } from 'node:http'

// Somente HTTPS público. O endereço aprovado é o destino do socket, sem segunda resolução.
const localTlds = /(?:^|\.)(?:localhost|localdomain|local|lan|home|corp|internal|intranet|invalid|onion|test|example|arpa|alt|private)$/i
const secretKey = /(?:token|secret|credential|password|passwd|accesskey|apikey|signature|session|authorization|authcode|jwt|bearer|cookie|privatekey|^auth$|^key$|^sig$|^code$|^pass$|^pwd$|^sso$|^saml)/i
const invisible = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/
const invalid = 'Informe um endereço HTTPS público, sem usuário, credenciais ou porta personalizada.'

export class WebIssue extends Error {}
export function publicUrl(value:string):string {
  if(typeof value!=='string'||value.length>2048||invisible.test(value)||value.includes('\\')||!/^https:\/\/[^/\s?#@]+(?:[/?#]|$)/i.test(value))throw new WebIssue(invalid)
  let url:URL
  try{url=new URL(value)}catch{throw new WebIssue(invalid)}
  const host=url.hostname.replace(/\.$/,'')
  if(url.protocol!=='https:'||url.username||url.password||url.port||url.href.length>2048||
    host.length>253||!host.includes('.')||isIP(host)||localTlds.test(host)||
    !host.split('.').every(piece=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(piece)))throw new WebIssue(invalid)
  for(const [key] of url.searchParams){
    if(secretKey.test(key.replace(/[^a-z0-9]/gi,'')))throw new WebIssue(invalid)
  }
  let decoded=''
  try{decoded=decodeURIComponent(url.pathname+url.search)}catch{throw new WebIssue(invalid)}
  if(invisible.test(decoded)||/[\w.-]+@[\w.-]+\.\w+|(?:sk-|xox[baprs]-|gh[pousr]_)[\w-]{16,}|(?:^|[/?&])(?:token|key|session|secret|signature|auth|password)[=/]/i.test(decoded))throw new WebIssue(invalid)
  url.hostname=host
  url.hash=''
  return url.href
}

const restricted=new BlockList()
for(const [base,prefix] of [
 ['0.0.0.0',8],['10.0.0.0',8],['100.64.0.0',10],['127.0.0.0',8],['169.254.0.0',16],
 ['172.16.0.0',12],['192.0.0.0',24],['192.0.2.0',24],['192.31.196.0',24],['192.52.193.0',24],
 ['192.88.99.0',24],['192.168.0.0',16],['192.175.48.0',24],['198.18.0.0',15],
 ['198.51.100.0',24],['203.0.113.0',24],['224.0.0.0',4],['240.0.0.0',4]
] as const)restricted.addSubnet(base,prefix,'ipv4')
for(const [base,prefix] of [
 ['2001::',23],['2001:db8::',32],['2002::',16],['3fff::',20],['2620:4f:8000::',48]
] as const)restricted.addSubnet(base,prefix,'ipv6')
const global6=new BlockList()
global6.addSubnet('2000::',3,'ipv6')

export function routable(ip:string){
  if(ip.includes('%'))return false
  if(isIP(ip)===4)return ip!=='168.63.129.16'&&!restricted.check(ip,'ipv4')
  return isIP(ip)===6&&global6.check(ip,'ipv6')&&!restricted.check(ip,'ipv6')
}
type Address={address:string,family:number}
type Body={bytes:Buffer,headers:IncomingHttpHeaders,status:number}
export type WebTransport={
  resolve:(host:string)=>Promise<Address[]>
  load:(url:URL,ip:Address,signal:AbortSignal,limit:number)=>Promise<Body>
}
const sizeError='A fonte ultrapassou o limite de leitura. Use uma página menor ou cole o trecho autorizado.'
const production:WebTransport={
  resolve:host=>lookup(host+'.',{all:true,order:'ipv4first'}),
  load(url,ip,signal,limit){
    return new Promise<Body>((resolve,reject)=>{
      const req=request({
        method:'GET',hostname:ip.address,family:ip.family,port:443,servername:url.hostname,
        path:url.pathname+url.search,agent:false,rejectUnauthorized:true,signal,maxHeaderSize:16384,
        headers:{
          Host:url.hostname,Accept:'application/json, text/html, application/xhtml+xml, application/pdf, text/plain',
          'Accept-Encoding':'identity','User-Agent':'SpectreSalesStudio/1.0 (local research reader)'
        }
      },res=>{
        const {headers,statusCode:status=0}=res
        if(status!==200){resolve({headers,status,bytes:Buffer.alloc(0)});res.destroy();return}
        if(Number(headers['content-length'])>limit){reject(new WebIssue(sizeError));res.destroy();return}
        if(headers['content-encoding']&&headers['content-encoding']!=='identity'){
          reject(new WebIssue('O servidor exige conteúdo compactado. Use uma cópia local.'));res.destroy();return
        }
        const chunks:Buffer[]=[]
        let size=0
        res.on('data',(chunk:Buffer)=>{
          size+=chunk.length
          if(size>limit){reject(new WebIssue(sizeError));res.destroy()}
          else chunks.push(chunk)
        })
        res.on('error',reject)
        res.on('aborted',()=>reject(new WebIssue('O servidor interrompeu a resposta.')))
        res.on('end',()=>resolve({headers,status,bytes:Buffer.concat(chunks)}))
      })
      req.on('error',reject)
      req.end()
    })
  }
}

async function resolvePublic(host:string,signal:AbortSignal,transport:WebTransport){
  signal.throwIfAborted()
  let onAbort:()=>void=()=>{}
  const cancelled=new Promise<never>((_,reject)=>{
    onAbort=()=>reject(signal.reason)
    signal.addEventListener('abort',onAbort,{once:true})
  })
  const results=await Promise.race([transport.resolve(host),cancelled]).finally(()=>signal.removeEventListener('abort',onAbort))
  if(!results.length||results.some(x=>!routable(x.address)||x.family!==isIP(x.address))){
    throw new WebIssue('O endereço não foi confirmado como público. Acesso cancelado.')
  }
  return results[0]
}

export async function download(input:string,signal:AbortSignal,api=false,transport=production){
  const timeout=AbortSignal.timeout(api?10_000:16_000)
  const combined=AbortSignal.any([signal,timeout])
  const limit=api?2_000_000:8_000_000
  let url=new URL(publicUrl(input))
  try{
    for(let hop=0;hop<=3;hop++){
      const address=await resolvePublic(url.hostname,combined,transport)
      combined.throwIfAborted()
      const {headers,status,bytes}=await transport.load(url,address,combined,limit)
      combined.throwIfAborted()
      if([301,302,303,307,308].includes(status)&&headers.location){
        const next=new URL(publicUrl(new URL(headers.location,url).href))
        if(api||next.origin!==url.origin)throw new WebIssue('A fonte redireciona para outro destino. Confira o link final e autorize esse endereço separadamente.')
        url=next
        continue
      }
      if(status===429)throw new WebIssue('Limite de consultas atingido. Aguarde antes de tentar outra vez.')
      if(status!==200)throw new WebIssue('A fonte não respondeu com conteúdo público (HTTP '+status+').')
      if(bytes.length>limit)throw new WebIssue(sizeError)
      const contentType=headers['content-type']||''
      const type=contentType.split(';')[0].trim().toLowerCase()
      const charset=contentType.match(/charset\s*=\s*["']?([\w.-]{1,40})/i)?.[1]
      if(api&&type!=='application/json'&&!type.endsWith('+json')&&!(url.hostname==='search.worldbank.org'&&type==='text/plain'))throw new WebIssue('O índice não retornou dados de pesquisa.')
      if(!api&&!['text/html','text/plain','application/xhtml+xml','application/pdf'].includes(type)){
        throw new WebIssue('Apenas texto, HTML e PDF podem ser lidos por endereço.')
      }
      if(/\b(?:none|nosnippet|noai|noarchive|max-snippet:\s*0)\b/i.test(String(headers['x-robots-tag']||''))){
        throw new WebIssue('A fonte restringe a reutilização de trechos.')
      }
      return {url:url.href,type,bytes,charset}
    }
    throw new WebIssue('Muitos redirecionamentos. Confira o endereço final.')
  }catch(error){
    signal.throwIfAborted()
    if(timeout.aborted)throw new WebIssue('Tempo de consulta esgotado.')
    if(error instanceof WebIssue)throw error
    throw new WebIssue('Não consegui acessar a fonte pública. Confira o endereço e a conexão.')
  }
}

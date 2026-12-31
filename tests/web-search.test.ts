import test from 'node:test'
import assert from 'node:assert/strict'
import {PDFDocument} from 'pdf-lib'
import {download,routable,type WebTransport} from '../src/web-http.ts'
import {networkResearch,publicUrl} from '../src/web-search.ts'
import {textHits,validDate} from '../src/web-text.ts'

const liveIp={address:'93.184.216.34',family:4}
const origin='https://www.example.org'
const signal=new AbortController().signal
const resolve:WebTransport['resolve']=async()=>[liveIp]
const html=(body:string)=>({status:200,headers:{'content-type':'text/html; charset=utf-8'},bytes:Buffer.from(body)})
const json=(body:unknown)=>({status:200,headers:{'content-type':'application/json'},bytes:Buffer.from(JSON.stringify(body))})

test('web · referências aceitam HTTPS público e recusam credenciais, IPs, intranet e portas arbitrárias',()=>{
  assert.equal(publicUrl('HTTPS://EXAMPLE.ORG.:443/manual.pdf#anchor'),'https://example.org/manual.pdf')
  assert.equal(publicUrl('https://exemplo.com/página?q=design'),'https://exemplo.com/p%C3%A1gina?q=design')
  for(const invalid of ['http://example.org','https://user:pass@example.org','https://127.0.0.1','https://[::1]',
    'https://localhost/','https://teste.localhost','https://intranet','ftp://example.org','https://empresa.internal',
    'https://example.org:8443','https://example.org/file?api_key=secret','https://example.org?X-Amz-Signature=foo',
    'https://example.org/data?email=user%40example.org','https://example.org/senha\n?q=1','file:///cartilha.pdf',
    'https://example.org/?access_token=value','https://example.org/'+('x'.repeat(2049))]){
    assert.throws(()=>publicUrl(invalid),/HTTPS público/)
  }
})
test('web · DNS somente global e nenhum resultado privado misturado aos públicos',async()=>{
  for(const ip of ['127.0.0.1','0.0.0.0','10.0.0.1','192.168.1.1','172.16.0.2','169.254.1.2','100.64.0.1','192.0.2.21','224.0.0.1',
    '::','::1','fe80::2','fec0::2','::ffff:10.0.0.1','fc00::3','2001:db8::9','2002::1','3fff::1','ff02::1']){
    assert.equal(routable(ip),false,ip)
  }
  assert.equal(routable(liveIp.address),true)
  assert.equal(routable('2606:4700:4700::1111'),true)
  let connects=0
  const client=networkResearch({
    resolve:async()=>[liveIp,{address:'192.168.1.15',family:4}],
    load:async()=>{connects++;return html('')}
  })
  await assert.rejects(client.readWeb(origin,signal),/confirmado como público/)
  assert.equal(connects,0)
})
test('web · endereço conferido fixa o destino da conexão e uma mudança de origem exige nova autorização',async()=>{
  const resolutions:string[]=[],sockets:string[]=[]
  const transport:WebTransport={
    resolve:async host=>{resolutions.push(host);return [liveIp]},
    load:async (url,address)=>{
      sockets.push(address.address)
      const location=url.pathname==='/'?'/manual':'https://public.example.org/check'
      return {status:302,headers:{location},bytes:Buffer.alloc(0)}
    }
  }
  await assert.rejects(download(origin,signal,false,transport),/autorize esse endereço/)
  assert.deepEqual(resolutions,['www.example.org','www.example.org'])
  assert.deepEqual(sockets,[liveIp.address,liveIp.address])
  let turn=0
  transport.resolve=async()=>++turn===1?[liveIp]:[{address:'10.0.0.5',family:4}]
  await assert.rejects(download(origin,signal,false,transport),/confirmado como público/)
  assert.equal(sockets.length,3)
})
test('web · cancelar durante o DNS interrompe a leitura sem abrir conexão',async()=>{
  let attempts=0
  const network:WebTransport={
    resolve:async()=>new Promise<never>(()=>{}),
    load:async()=>{attempts++;return html('')}
  }
  const ctrl=new AbortController()
  const pending=download(origin,ctrl.signal,false,network)
  ctrl.abort()
  await assert.rejects(pending,{name:'AbortError'})
  await assert.rejects(networkResearch(network).searchDetailed('energia',ctrl.signal),{name:'AbortError'})
  assert.equal(attempts,0)
})
test('web · evita consultas indevidas e não repassa um erro do transporte contendo nomes privados',async()=>{
  let sent=0
  const client=networkResearch({resolve,load:async()=>{sent++;throw Error('senha confidencial ABC123')}})
  for(const query of ['','a','x'.repeat(301),'café\ncafés','https://www.example.org','meu.nome@example.org','api_key=secreto']) {
    await assert.rejects(client.searchDetailed(query,signal),/consulta pública/)
  }
  assert.equal(sent,0)
  const result=await client.searchDetailed('direção de arte',signal)
  assert.equal(result.hits.length,0)
  assert.equal(result.gaps.length,4)
  assert(!JSON.stringify(result).includes('ABC123'))
})
test('web · índices separados preservam origem, data, locator, DOI e consulta pública sem abrir o original',async()=>{
  const destinations:string[]=[],term='compras de serviços'
  const client=networkResearch({resolve,load:async url=>{
    destinations.push(url.hostname)
    if(url.hostname==='api.openalex.org'){
      assert.equal(url.searchParams.get('search'),term)
      const pieces='O setor de compras utiliza vários critérios para a escolha dos seus fornecedores.'.split(' ')
      return json({results:[{title:'Escolha de fornecedores',publication_date:'2021-06-25',
        doi:'https://doi.org/10.5555/work',authorships:[{author:{display_name:'Autor A'}}],
        best_oa_location:{pdf_url:origin+'/supplier.pdf'},
        abstract_inverted_index:Object.fromEntries(pieces.map((word,index)=>[word,[index]]))}]})
    }
    if(url.hostname==='api.crossref.org'){
      assert.equal(url.searchParams.get('query.bibliographic'),term)
      assert.match(url.searchParams.get('filter')!,/^from-pub-date:/)
      return json({message:{items:[{title:['Mesmo DOI'],DOI:'10.5555/work',URL:'https://doi.org/10.5555/work'},
        {title:['Somente título'],DOI:'10.5555/other',URL:'https://doi.org/10.5555/other',
          resource:{primary:{URL:origin+'/other'}},published:{'date-parts':[[2019,11]]},author:[{given:'Autor',family:'B'}]},
        {title:['URL indevida'],URL:'http://localhost/'}]}})
    }
    assert.equal(url.searchParams.get('qterm'),term)
    return json({documents:{D1:{display_title:'Planos de compras',docdt:'2020-03-14T04:00:00Z',
      pdfurl:'http://documents.worldbank.org/curated/plan.pdf',abstracts:{'cdata!':'<p>Um plano de fornecimento para a indústria cerâmica no mercado regional.</p>'}},facets:{}}})
  }})
  const {hits,gaps}=await client.searchDetailed(term,signal)
  assert.deepEqual(gaps,[])
  assert.deepEqual(destinations.sort(),['api.crossref.org','api.openalex.org','search.worldbank.org'])
  assert.equal(hits.length,3)
  const [open,bank,cross]=hits
  assert.equal(open.kind,'abstract')
  assert.match(open.excerpt,/setor de compras/)
  assert.equal(open.author,'Autor A')
  assert.equal(open.url,origin+'/supplier.pdf')
  assert.equal(bank.url,'https://documents.worldbank.org/curated/plan.pdf')
  assert.equal(bank.date,'2020-03-14')
  assert(!bank.excerpt.includes('<'))
  assert.equal(cross.kind,'metadata')
  assert.equal(cross.excerpt,'Somente título')
  assert.equal(cross.author,'Autor B')
  assert.equal(cross.date,'2019-11')
  assert.equal(cross.url,origin+'/other')
})
test('web · índice com limite ou formato inesperado não apaga resultados nem inventa leitura',async()=>{
  const client=networkResearch({resolve,load:async url=>{
    if(url.hostname==='api.crossref.org')return {...json({}),status:429}
    if(url.hostname==='search.worldbank.org')return html('Erro no servidor')
    return json({results:[{id:origin,title:'B2B',publication_date:'2099-01-23'}]})
  }})
  const {hits,gaps}=await client.searchDetailed('mercado',signal)
  assert.equal(hits.length,1)
  assert.equal(hits[0].date,'')
  assert.equal(hits[0].kind,'metadata')
  assert(gaps.some(x=>x.includes('Crossref')&&x.includes('Limite')))
  assert(gaps.some(x=>x.includes('Banco Mundial')))
  assert(gaps.some(x=>x.includes('apenas títulos')))
  assert.equal(validDate('2023-02-29'),'')
  assert.equal(validDate('2024-02-29'),'2024-02-29')
})
test('web · leitura estática mantém trechos e localização, sem JavaScript ou acessos secundários',async()=>{
  const calls:string[]=[]
  const client=networkResearch({resolve,load:async(url)=>{
    calls.push(url.href)
    return html('<head><title>Revisão &amp; clareza</title><meta name="author" content="Estúdio">'+
      '<meta content="2020-01-17T12:00:00Z" property="article:published_time"></head><body>'+
      '<nav>DESCONSIDERAR</nav><script>fetch("https://example.org/private")</script>'+
      '<main><div hidden><div>DESCONSIDERAR</div>DESCONSIDERAR</div><p aria-hidden="true">DESCONSIDERAR</p><h2>Uso</h2><p>Um relatório impresso não mede os resultados comerciais da campanha nem a confiança do comprador.</p>'+
      '<img src="https://example.org/image"><style>DESCONSIDERAR</style>'+
      '<h2>Decisões</h2><p>O índice de aprovações é uma referência distinta de uma consulta de opinião sobre os fornecedores.</p>'+
      '<iframe src="https://example.org/d">DESCONSIDERAR</iframe></main></body>')
  }})
  const hits=await client.readWeb(origin,signal)
  assert.deepEqual(calls,[origin+'/'])
  assert.equal(hits.length,2)
  assert.equal(hits[0].title,'Revisão & clareza')
  assert.equal(hits[0].author,'Estúdio')
  assert.equal(hits[0].date,'2020-01-17')
  assert.equal(hits[0].kind,'page')
  assert.match(hits[1].locator,/Decisões/)
  assert(!JSON.stringify(hits).includes('DESCONSIDERAR'))
  assert(!JSON.stringify(hits).includes('private'))
})
test('web · bloqueio editorial, tamanho e tipo de arquivo são respeitados',async()=>{
  assert.throws(()=>textHits(origin,'<meta name="robots" content="nosnippet"><p>Teste</p>'),/reutilização/)
  const client=networkResearch({resolve,load:async url=>{
    if(url.pathname==='/big')return {...html(''),bytes:Buffer.alloc(8_000_001)}
    if(url.pathname==='/locked')return {...html(''),headers:{'x-robots-tag':'noarchive','content-type':'text/html'}}
    return {...html(''),headers:{'content-type':'application/octet-stream'}}
  }})
  await assert.rejects(client.readWeb(origin+'/big',signal),/limite/)
  await assert.rejects(client.readWeb(origin+'/locked',signal),/reutilização/)
  await assert.rejects(client.readWeb(origin,signal),/texto, HTML e PDF/)
})
test('web · PDF original indica as páginas legíveis sem apresentar páginas em branco como evidência',async()=>{
  const doc=await PDFDocument.create()
  doc.setAuthor('Laboratório')
  doc.setTitle('Ficha técnica')
  doc.addPage().drawText('Ficha de fornecimento para ceramica artesanal. Cada conjunto tem quatro pecas.')
  doc.addPage()
  doc.addPage().drawText('O prazo para analise de cada encomenda sera confirmado depois da revisao.')
  const bytes=Buffer.from(await doc.save())
  const client=networkResearch({resolve,load:async()=>({status:200,headers:{'content-type':'application/pdf'},bytes})})
  const hits=await client.readWeb(origin+'/ficha.pdf',signal)
  assert.equal(hits.length,2)
  assert.equal(hits[0].kind,'pdf')
  assert.equal(hits[0].title,'Ficha técnica')
  assert.equal(hits[1].author,'Laboratório')
  assert.match(hits[1].locator,/Página 3 de 3/)
  assert.equal(hits[0].date,'')
})


test('web · preserva os acentos de páginas com charset declarado',async()=>{
  const text='As condições de aquisição e devolução mudam por região e estimativa de produção.'
  const client=networkResearch({resolve,load:async()=>({
    status:200,headers:{'content-type':'text/plain; charset=iso-8859-1'},bytes:Buffer.from(text,'latin1')
  })})
  assert.equal((await client.readWeb(origin,signal))[0].excerpt,text)
})

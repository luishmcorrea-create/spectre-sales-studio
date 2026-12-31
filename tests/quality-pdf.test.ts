import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PDFDocument,PDFName,PDFDict} from 'pdf-lib'
import {printDeck} from '../src/composer.ts'
import {exampleFor} from '../src/example.ts'
import {chaveFor} from '../src/chave.ts'
import {inspectPDF} from '../src/inspect-pdf.ts'

test('a segunda leitura abre os bytes da entrega e confere texto, fontes, formato e links',async()=>{
  const {deck,study}=exampleFor('pt')
  const url='https://vendas.loja.com.br/agenda?plano=base&via=pdf'
  deck.pages[2].body='A agenda completa fica em '+url+'-outro.'
  deck.pages[4].body='Escolha o horário em '+url+'.'
  const {pdf}=await printDeck(deck,study.art,'pt-BR',{format:'vertical',links:[url]})
  const check=await inspectPDF(pdf,deck,'vertical',[url])
  assert.equal(check.pages,deck.pages.length)
  assert.equal(check.bytes,pdf.length)
  assert.ok((check.textPerPage as number[]).every(n=>n>0))
  assert.ok((check.fontsPerPage as number[]).every(n=>n>0))
  assert.deepEqual(check.links,[{page:5,url}])
  assert.ok(!JSON.stringify(check).includes(deck.pages[0].body))
  await assert.rejects(inspectPDF(pdf.subarray(0,-8),deck,'vertical',[url]),/incompleto/)
  await assert.rejects(inspectPDF(pdf,deck,'vertical',[]),/Link/)
  await assert.rejects(inspectPDF(pdf,deck,'horizontal',[url]),/formato/)
  const modified=structuredClone(deck)
  modified.pages[1].body='Texto que não entrou no PDF.'
  await assert.rejects(inspectPDF(pdf,modified,'vertical',[url]),/página 2/)
  const parsed=await PDFDocument.load(pdf,{updateMetadata:false})
  parsed.setSubject('Anotação interna')
  await assert.rejects(inspectPDF(Buffer.from(await parsed.save()),deck,'vertical',[url]),/metadados/)
  const broken=await PDFDocument.load(pdf,{updateMetadata:false})
  broken.getPage(1).node.Resources()!.lookup(PDFName.of('Font'),PDFDict).keys().forEach(key=>
    broken.getPage(1).node.Resources()!.lookup(PDFName.of('Font'),PDFDict).delete(key))
  await assert.rejects(inspectPDF(Buffer.from(await broken.save()),deck,'vertical',[url]),/fontes/)
})

test('a leitura horizontal confere o texto persa, a quantidade de imagens e o destino ausente sem abrir links',async()=>{
  const {deck,study}=chaveFor('fa')
  const assets=JSON.parse(await readFile(new URL('../public/ui/chave.json',import.meta.url),'utf8'))
  const {pdf,checks}=await printDeck(deck,study.art,'fa',{format:'horizontal',chave:true,chaveAssets:assets})
  const report=await inspectPDF(pdf,deck,'horizontal',[])
  assert.deepEqual(report.imagesPerPage,checks.imagesPerPage)
  assert.ok((report.imagesPerPage as number[]).some(n=>n>0))
  await assert.rejects(inspectPDF(pdf,deck,'horizontal',['https://loja.com.br/agenda']),/ausente/)
})

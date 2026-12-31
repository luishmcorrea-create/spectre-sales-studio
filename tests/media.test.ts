import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { PDFDocument, StandardFonts } from 'pdf-lib'
import sharp from 'sharp'
import { exampleBrief, exampleStudy } from '../src/example.ts'
import type { PhotoMode, PhotoSlot, Project } from '../src/types.ts'

// Load storage only after selecting a fresh workspace for this test process.
const oldHome = process.env.SPECTRE_HOME
const root = await mkdtemp(join(tmpdir(), 'prism-visuais-'))
process.env.SPECTRE_HOME = root
const { assetBytes, home, load, save } = await import('../src/storage.ts')
const { emptyMedia, importAsset, mediaFor, validateMedia, validateSlot, visualBrief } = await import('../src/media.ts')
const { editViaApi, generateVariant, imagePrompt } = await import('../src/imagery.ts')
assert.equal(home, root)
test.after(async () => {
  if (oldHome === undefined) delete process.env.SPECTRE_HOME
  else process.env.SPECTRE_HOME = oldHome
  await rm(root, { recursive:true, force:true })
})

function project(): Project {
  return {
    id:randomUUID(), updated:'', rev:0, edition:0, sample:false, step:'art', question:7, route:'manual',
    brief:structuredClone(exampleBrief), study:structuredClone(exampleStudy), media:emptyMedia(),
  }
}

// Uniform swatches and a geometric silhouette, no external data or generative model.
function swatch(background = '#B6391B') {
  return sharp({create:{width:94,height:60,channels:3,background}}).png().toBuffer()
}
const logo = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 40" width="120" height="40"><rect x="20" y="10" width="80" height="20" fill="#ffffff"/></svg>')
function slot(source:string,mode:PhotoMode,page = 1): PhotoSlot {
  return {
    page, mode, source, alt:'Objeto de teste', scene:'Preservar contornos.',
    actor:mode === 'interaction' ? 'Pessoa' : '', action:mode === 'interaction' ? 'Apoia na mesa' : '',
    candidate:'', approved:false,
  }
}

test('PNG e logo SVG preservam os originais e criam versões WebP locais legíveis', async () => {
  const p = project(), bytes = await swatch()
  const product = await importAsset(p,{role:'source', name:'amostra.png', data:bytes.toString('base64')})
  const mark = await importAsset(p,{role:'logo', name:'sinal.svg'},logo)
  assert.deepEqual(await assetBytes(p.id,product.id,'original'),bytes)
  assert.deepEqual(await assetBytes(p.id,mark.id,'original'),logo)
  assert.ok(product.palette?.includes('#B6391B'))
  assert.equal(product.width,94)
  assert.equal(product.height,60)
  const stamp = sharp(await assetBytes(p.id,mark.id,'view'))
  const info = await stamp.metadata()
  assert.equal(info.format,'webp')
  assert.equal(info.width / info.height,3)
  assert.equal(info.hasAlpha,false)
  const pixels = await stamp.raw().toBuffer()
  assert.ok(pixels[0]<80 && pixels[1]<80 && pixels[2]<80,'Marca clara deve ter base escura')
  const center = 3 * (Math.floor(info.height/2)*info.width + Math.floor(info.width/2))
  assert.deepEqual([...pixels.subarray(center,center+3)],[255,255,255])
  const thumb = await sharp(await assetBytes(p.id,product.id,'thumb')).metadata()
  assert.ok(thumb.width<=560 && thumb.height<=420)
  p.media = validateMedia(p,{...p.media,logo:mark.id,photos:[slot(product.id,'original',2)]})
  const render = await mediaFor(await load((await save(p)).id))
  assert.ok(render.logo?.startsWith('data:image/webp;base64,'))
  assert.equal(render.photos?.['2']?.alt,'Objeto de teste')
  assert.deepEqual(Object.keys(render.photos!),['2'])
  assert.deepEqual(Buffer.from(render.photos!['2']!.src.split(',')[1]!,'base64'),await assetBytes(p.id,product.id,'view'))
  assert.ok(!visualBrief(p).includes('amostra.png'))
  assert.ok(!visualBrief(p).includes('base64'))
})

test('Manuais PDF e TXT são privados até liberação e podem ser removidos da instrução', async () => {
  const p = project(), doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  doc.addPage().drawText('Papel #FCFAF2',{font,x:40,y:100})
  doc.addPage().drawText('Marca #AF3610',{font,x:40,y:100})
  const pdf = await importAsset(p,{role:'identity',name:'guia.pdf'},Buffer.from(await doc.save()))
  const txt = await importAsset(p,{role:'identity',name:'interna.txt'},Buffer.from('Restrição privada #332211 #332211'))
  assert.equal(pdf.mime,'application/pdf')
  assert.match(pdf.text!,/Papel #FCFAF2/)
  assert.match(pdf.text!,/Marca #AF3610/)
  assert.deepEqual(pdf.palette,['#FCFAF2','#AF3610'])
  assert.deepEqual(txt.palette,['#332211'])
  assert.equal(visualBrief(p),'')
  p.media = validateMedia(p,{...p.media,share:[pdf.id,pdf.id],brandRules:'Preservar respiro'})
  assert.deepEqual(p.media.share,[pdf.id])
  assert.match(visualBrief(p),/Papel #FCFAF2/)
  assert.match(visualBrief(p),/Preservar respiro/)
  assert.doesNotMatch(visualBrief(p),/Restrição privada|#332211|interna.txt/)
  p.media = validateMedia(p,{...p.media,share:[]})
  assert.equal(visualBrief(p),'Preservar respiro')
  const raster = await importAsset(p,{role:'identity',name:'cores.png'},await swatch())
  assert.throws(()=>validateMedia(p,{...p.media,share:[raster.id]}),/texto legível/)
})

test('Arquivos inválidos, SVG ativo e associação entre projetos são recusados', async () => {
  const p = project()
  const upload = (name:string,data:Buffer,role='identity')=>importAsset(p,{role,name},data)
  await assert.rejects(upload('guia.pdf',Buffer.from('Falso PDF')),/PDF inválido/)
  await assert.rejects(upload('guia.txt',Buffer.from([255])),/UTF-8/)
  await assert.rejects(upload('guia.txt',Buffer.alloc(150001)),/150 KB/)
  await assert.rejects(upload('marca.svg',Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>'),'logo'),/SVG estático/)
  await assert.rejects(upload('foto.svg',logo,'source'),/SVG estático/)
  await assert.rejects(upload('amostra.jpg',await swatch(),'source'),/extensão/)
  await assert.rejects(upload('../marca.png',await swatch(),'logo'),/Nome de arquivo/)
  await assert.rejects(upload('limite.png',Buffer.alloc(10000001),'source'),/10 MB/)
  const other = await importAsset(project(),{role:'source',name:'outro.png'},await swatch())
  await assert.rejects(importAsset(p,{role:'candidate',parent:other.id,name:'variante.png'},await swatch()),/deste projeto/)
  assert.equal(p.media!.assets.length,0)
})

test('A foto original dispensa geração. As três variações exigem confirmação e origem compatível', async () => {
  const p = project()
  const ref = await importAsset(p,{name:'A.png',role:'source'},await swatch())
  const other = await importAsset(p,{name:'B.png',role:'source'},await swatch('#227799'))
  const pic = slot(ref.id,'original',1)
  const original = validateSlot(p,{...pic,candidate:other.id})
  assert.equal(original.approved,true)
  assert.equal(original.candidate,'')
  assert.throws(()=>validateSlot(p,{...pic,page:0}),/página/)
  assert.throws(()=>validateSlot(p,{...pic,page:6}),/página/)
  assert.throws(()=>validateSlot(p,{...pic,alt:' '}),/Descreva/)
  assert.throws(()=>validateMedia(p,{...p.media,photos:[pic,pic]}),/por página/)
  assert.throws(()=>validateSlot(p,{...pic,mode:'interaction'},false),/ação/)
  const photos = [original]
  const modes = ['interaction','editorial','studio'] as const
  for (const [i,mode] of modes.entries()) {
    const draft = slot(ref.id,mode,i+2)
    const prompt = imagePrompt(validateSlot(p,draft,false))
    assert.match(prompt,[/Apoia na mesa/,/editorial/,/estúdio/][i]!)
    assert.match(prompt,/Preservar contornos/)
    assert.throws(()=>validateSlot(p,draft),/confirme/)
    const variant = await importAsset(p,{name:mode+'.png',role:'candidate',parent:ref.id},await swatch('#267357'))
    const pending = {...draft,candidate:variant.id}
    assert.throws(()=>validateSlot(p,pending),/confirme/)
    assert.throws(()=>validateSlot(p,{...pending,approved:true,source:other.id}),/não pertence/)
    assert.throws(()=>validateSlot(p,{...pending,approved:true,candidate:other.id}),/não pertence/)
    photos.push(validateSlot(p,{...pending,approved:true}))
  }
  p.media = validateMedia(p,{...p.media,photos})
  const output = await mediaFor(p)
  assert.deepEqual(Object.keys(output.photos!),['1','2','3','4'])
  for (const photo of photos) {
    const src = output.photos![String(photo.page)]!.src
    const approved = await assetBytes(p.id,photo.candidate || photo.source,'view')
    assert.equal(src,'data:image/webp;base64,'+approved.toString('base64'))
  }
  assert.match(visualBrief(p),/Pessoa.*Apoia na mesa/)
})

test('A API simulada só recebe a referência e o pedido conferido. A nova proposta ainda exige aceite', async t => {
  const p = project()
  const ref = await importAsset(p,{name:'privado.png',role:'source'},await swatch())
  const edit = slot(ref.id,'editorial')
  const input = {slot:edit,provider:'api',key:'chave-ficticia',instruction:imagePrompt(edit),confirm:true}
  const bytes = await swatch('#112233')
  const requests:RequestInit[] = []
  t.mock.method(globalThis,'fetch',async (_url:unknown,options:RequestInit) => {
    requests.push(options)
    return Response.json({data:[{b64_json:bytes.toString('base64')}]})
  })
  await assert.rejects(generateVariant(p,{...input,confirm:false}),/autorize/)
  await assert.rejects(generateVariant(p,{...input,slot:{...edit,scene:'Nova orientação'}}),/atualizado/)
  await assert.rejects(generateVariant(p,{...input,slot:{...edit,mode:'original'}}),/original/)
  await assert.rejects(generateVariant(p,{...input,key:''}),/chave/)
  assert.equal(requests.length,0)
  const result = await generateVariant(p,input)
  assert.equal(requests.length,1)
  assert.equal(requests[0]!.method,'POST')
  assert.equal(requests[0]!.redirect,'error')
  const data = requests[0]!.body as FormData
  assert.equal(data.get('prompt'),input.instruction)
  assert.ok(!input.instruction.includes(ref.name))
  assert.equal(data.getAll('image').length,1)
  const file = data.get('image') as File
  assert.equal(file.name,'referencia.png')
  assert.equal(file.type,'image/png')
  assert.equal(result.role,'candidate')
  assert.equal(result.parent,ref.id)
  assert.deepEqual(await assetBytes(p.id,result.id,'original'),bytes)
  assert.doesNotMatch(JSON.stringify(p),/chave-ficticia/)
  assert.equal(p.media!.photos.length,0)
  assert.throws(()=>validateSlot(p,{...edit,candidate:result.id}),/confirme/)
})

test('Erros de provedor ficam sem dados da chave e sem repetição silenciosa', async t => {
  const denied = t.mock.method(globalThis,'fetch',async () => new Response('segredo-interno',{status:403}))
  await assert.rejects(editViaApi('segredo-interno','texto',await swatch()),(error:Error)=>{
    assert.match(error.message,/403/)
    assert.doesNotMatch(error.message,/segredo-interno/)
    return true
  })
  assert.equal(denied.mock.callCount(),1)
})


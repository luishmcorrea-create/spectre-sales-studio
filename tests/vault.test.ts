import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, readdir, rm, symlink, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'

type Vault=typeof import('../src/vault.ts')
// A importação é sempre isolada de módulos carregados antes deste teste e do perfil real.
async function isolated(path:string,project?:string):Promise<Vault>{
  const {LOCALAPPDATA,SPECTRE_HOME}=process.env
  process.env.LOCALAPPDATA=path
  process.env.SPECTRE_HOME=project||join(path,'projetos')
  try { return await import('../src/vault.ts?test='+randomUUID()) }
  finally {
    if(LOCALAPPDATA===undefined)delete process.env.LOCALAPPDATA
    else process.env.LOCALAPPDATA=LOCALAPPDATA
    if(SPECTRE_HOME===undefined)delete process.env.SPECTRE_HOME
    else process.env.SPECTRE_HOME=SPECTRE_HOME
  }
}
const windows=process.platform==='win32'
const makeHome=()=>mkdtemp(join(tmpdir(),'prism-vault-'))
const erase=(path:string)=>rm(path,{recursive:true,force:true,maxRetries:3})

test('o cofre só aceita os quatro provedores conhecidos e não grava durante a verificação',async t=>{
  const root=await makeHome()
  t.after(()=>erase(root))
  const v=await isolated(root)
  for(const provider of ['gemini','openai','anthropic','xai'] as const){
    assert.deepEqual(await v.vaultStatus(provider),{available:windows,saved:false})
    await assert.rejects(v.saveKey('in válida',provider),/Confira a chave/)
  }
  for(const invalid of ['','../gemini','OPENAI','__proto__','constructor','toString',null,['gemini']]){
    const provider=invalid as 'gemini'
    await assert.rejects(v.vaultStatus(provider),/provedor/)
    await assert.rejects(v.saveKey('somente-teste',provider),/provedor/)
    await assert.rejects(v.readKey(provider),/provedor/)
    await assert.rejects(v.forgetKey(provider),/provedor/)
  }
  assert.deepEqual(await readdir(root),[])
})

test('Windows separa os quatro cofres, inclusive quando o arquivo é trocado de provedor',{skip:!windows},async t=>{
  const root=await makeHome()
  t.after(()=>erase(root))
  const v=await isolated(root)
  const dir=join(root,'PrismSalesStudio-Vault')
  const providers=['gemini','openai','anthropic','xai'] as const
  const keys=new Map(providers.map(provider=>[provider,'teste-'+provider+'-'+randomUUID()]))
  for(const provider of providers){
    assert.equal((await v.vaultStatus(provider)).saved,false)
    await v.saveKey(keys.get(provider)!,provider)
    assert.equal((await v.vaultStatus(provider)).saved,true)
  }
  assert.deepEqual((await readdir(dir)).sort(),providers.map(p=>p+'.dpapi').sort())
  const restart=await isolated(root)
  for(const provider of providers){
    assert.equal(await restart.readKey(provider),keys.get(provider))
    const bytes=await readFile(join(dir,provider+'.dpapi'))
    for(const secret of keys.values())assert(!bytes.includes(secret))
  }
  assert.equal(await restart.readKey(),keys.get('gemini'))
  await writeFile(join(dir,'openai.dpapi'),await readFile(join(dir,'anthropic.dpapi')))
  await assert.rejects(restart.readKey('openai'),/Reconecte a OpenAI/)
  await restart.forgetKey('openai')
  assert.equal((await v.vaultStatus('openai')).saved,false)
  for(const provider of ['gemini','anthropic','xai'] as const){
    assert.equal(await v.readKey(provider),keys.get(provider))
    await v.forgetKey(provider)
  }
  assert.deepEqual(await readdir(dir),[])
})

test('cofre desativado dentro de projetos, sem gravação em texto nem exposição em erros',async t=>{
  const root=await makeHome()
  t.after(()=>erase(root))
  const v=await isolated(root,root)
  assert.deepEqual(await v.vaultStatus(),{available:false,saved:false})
  await assert.rejects(v.saveKey('somente-teste'),/cofre/)
  for(const s of ['','abcd','teste\nprism','teste com espaco','x'.repeat(513)]){
    await assert.rejects(v.saveKey(s),{message:'Confira a chave do Gemini antes de salvar.'})
  }
  await v.forgetKey()
  assert.deepEqual(await readdir(root),[])
})

test('Windows protege a chave fictícia por usuário, permite trocar, recuperar e esquecer',{skip:!windows},async t=>{
  const root=await makeHome()
  t.after(()=>erase(root))
  const v=await isolated(root)
  const key='ficticia-'+randomUUID()
  assert.deepEqual(await v.vaultStatus(),{available:true,saved:false})
  assert.deepEqual(await readdir(root),[])
  await assert.rejects(v.readKey(),/Reconecte/)
  await v.saveKey(key)
  assert.deepEqual(await v.vaultStatus(),{available:true,saved:true})
  const dir=join(root,'PrismSalesStudio-Vault')
  assert.deepEqual(await readdir(dir),['gemini.dpapi'])
  const file=join(dir,'gemini.dpapi')
  const bytes=await readFile(file)
  assert.ok(bytes.length>key.length)
  assert(!bytes.includes(key))
  assert(!bytes.includes(Buffer.from(key,'utf16le')))
  assert(!bytes.includes(Buffer.from(key).toString('base64')))
  const restart=await isolated(root)
  assert.equal(await restart.readKey(),key)
  await restart.saveKey('outra-ficticia')
  assert.equal(await v.readKey(),'outra-ficticia')
  await writeFile(file,Buffer.from('arquivo-ilegivel-de-teste'))
  await assert.rejects(v.readKey(),{message:'Não consegui recuperar a chave salva. Reconecte o Gemini ou continue pelo chat.'})
  await v.forgetKey()
  await v.forgetKey()
  assert.deepEqual(await readdir(dir),[])
  assert.deepEqual(await v.vaultStatus(),{available:true,saved:false})
})

test('cofre rejeita pasta redirecionada e não toca no destino',{skip:!windows},async t=>{
  const root=await makeHome()
  const other=join(root,'externa')
  const dir=join(root,'PrismSalesStudio-Vault')
  await mkdir(other)
  await symlink(other,dir,'junction')
  t.after(async()=>{await unlink(dir);await erase(root)})
  const v=await isolated(root)
  assert.deepEqual(await v.vaultStatus(),{available:false,saved:false})
  await assert.rejects(v.saveKey('chave-ficticia'),/cofre/)
  await assert.rejects(v.forgetKey(),/remover/)
  assert.deepEqual(await readdir(other),[])
})

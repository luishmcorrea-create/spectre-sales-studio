import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import childProcess, { type SpawnOptions } from 'node:child_process'
import { EventEmitter } from 'node:events'
import { access, link, mkdir, mkdtemp, readFile, rename, rm, symlink, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'
import { runImageCodex } from '../src/image-codex.ts'

// Static 1x1 fixture. These tests never launch a binary or contact a provider.
const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')
const image = { type: 'item.completed', item: { type: 'tool_call', tool: 'image_generation' } }
const complete = { type: 'turn.completed' }

type Call = {
  cwd: string; folder: string; args: string[]; input: string; opts: SpawnOptions
  start: (id?: string, preexisting?: boolean) => Promise<string>
  end: (events: object[], exitCode?: number) => void
}

async function isolatedMock(t: TestContext, behavior: (call: Call) => Promise<void>) {
  const folder = await mkdtemp(join(tmpdir(), 'prism-mock-'))
  const oldPath = process.env.PATH
  const oldHome = process.env.CODEX_HOME
  process.env.CODEX_HOME = folder
  await mkdir(join(folder, 'generated_images'))
  const binary = join(folder, process.platform === 'win32' ? 'codex.exe' : 'codex')
  await writeFile(binary, '', { mode: 0o700 })
  process.env.PATH = folder
  const calls: Call[] = []
  let problem: unknown
  t.after(async () => {
    if (oldPath === undefined) delete process.env.PATH
    else process.env.PATH = oldPath
    if (oldHome === undefined) delete process.env.CODEX_HOME
    else process.env.CODEX_HOME = oldHome
    await rm(folder, { recursive: true, force: true })
    if (problem) throw problem
    for (const call of calls) await assert.rejects(access(call.cwd), { code: 'ENOENT' })
  })
  const spawn = (file: string, args: string[], opts: SpawnOptions) => {
    assert.equal(file, binary)
    const proc = Object.assign(new EventEmitter(), {
      stdin: new PassThrough(), stdout: new PassThrough(), stderr: new PassThrough(),
      kill() { queueMicrotask(() => proc.emit('close', null)) },
    })
    let input = ''
    proc.stdin.setEncoding('utf8').on('data', (chunk: string) => { input += chunk })
    proc.stdin.on('end', () => {
      const call: Call = {
        cwd: String(opts.cwd), folder, args, opts, input,
        async start(id, preexisting = false) {
          const time = Date.now().toString(16).padStart(12, '0')
          const uuid = time.slice(0, 8) + '-' + time.slice(8) + '-7a48-8f95-' + String(calls.length).padStart(12, '0')
          const output = join(folder, 'generated_images', uuid)
          if (preexisting) await mkdir(output)
          proc.stdout.write(JSON.stringify({ type: 'thread.started', thread_id: id ?? uuid }) + '\n')
          if (!id && !preexisting) await mkdir(output)
          return output
        },
        end(events, code = 0) {
          proc.stderr.write('diagnóstico privado')
          const stream = events.map(item => JSON.stringify(item)).join('\n')
          proc.stdout.write(stream.slice(0, 13))
          proc.stdout.write(stream.slice(13))
          proc.emit('close', code)
        },
      }
      calls.push(call)
      behavior(call).catch(e => { problem = e; call.end([], 1) })
    })
    return proc
  }
  t.mock.method(childProcess, 'spawn', spawn)
  return calls
}

test('imagem pelo Codex usa stdin, referências próprias e perfil restrito de acesso', async t => {
  const request = 'Texto de exemplo com aspas, espaços e caracteres não ASCII.'
  const fixture = Buffer.concat([pixel, Buffer.from('dados posteriores ao PNG')])
  const calls = await isolatedMock(t, async ({ cwd, input, args, opts, start, end }) => {
    assert.equal(input, request)
    assert.equal(args.includes(request), false)
    assert.equal(opts.shell, false)
    assert.equal(opts.env?.OPENAI_API_KEY, undefined)
    assert.equal(opts.env?.CODEX_THREAD_ID, undefined)
    assert.equal(args.includes('--sandbox'), false)
    assert.equal(args.some(x => x.includes('tools.image_generation.storage')), false)
    assert.ok(args.includes('permissions.prism.filesystem={ ":workspace_roots" = "read" }'))
    assert.ok(args.includes('features.code_mode={ enabled = false, direct_only_tool_namespaces = ["image_gen"] }'))
    for (const flag of ['--ignore-user-config', '--ephemeral', '--no-read-memories', '--no-subagents',
      '--strict-config', 'default_permissions="prism"',
      'permissions.prism.network.enabled=false', 'mcp_servers={}', 'project_doc_max_bytes=0'])
      assert.ok(args.includes(flag))
    assert.ok(args.some(x => x.startsWith('permissions.prism.filesystem=') && x.includes('":workspace_roots"')))
    assert.equal(args[args.indexOf('--web-search') + 1], 'disabled')
    for (const disabled of ['shell_tool', 'apps', 'hooks', 'plugins', 'view_image', 'browser_use'])
      assert.equal(args[args.indexOf(disabled) - 1], '--disable')
    assert.deepEqual(args.flatMap((flag, i) => flag === '--image' ? [args[i + 1]] : []), ['ref-1.png', 'ref-2.png'])
    assert.equal((await readFile(join(cwd, 'ref-1.png'))).includes('dados posteriores'), false)
    const output = await start()
    await writeFile(join(output, 'exec-001.png'), fixture)
    end([image, complete])
  })
  const bytes = await runImageCodex(request, [fixture, pixel])
  assert.deepEqual(bytes.subarray(0, 8), pixel.subarray(0, 8))
  assert.equal(bytes.includes('dados posteriores'), false)
  assert.equal(calls.length, 1)
})

test('imagem pelo Codex recusa entrada inválida antes da execução', async t => {
  const calls = await isolatedMock(t, async () => assert.fail('O Codex não deve ser iniciado.'))
  await assert.rejects(runImageCodex(' ', [pixel]), /texto/)
  await assert.rejects(runImageCodex('x', [Buffer.from('outro formato')]), /PNG/)
  await assert.rejects(runImageCodex('x', Array(5).fill(pixel)), /quatro/)
  await assert.rejects(runImageCodex('x', [pixel], AbortSignal.abort()), /interrompida/)
  assert.equal(calls.length, 0)
})

test('imagem pelo Codex exige evento de geração e um único arquivo local regular', async t => {
  const cases = ['none', 'many', 'corrupt', 'stale-file', 'hardlink', 'symlink', 'no-tool', 'wrong-tool', 'no-end', 'error']
  let scenario = ''
  const calls = await isolatedMock(t, async ({ cwd, folder, start, end }) => {
    const output = await start()
    const destination = join(output, 'img.png')
    const outside = join(folder, 'externo.png')
    await writeFile(outside, pixel)
    if (scenario === 'hardlink') await link(outside, destination)
    else if (scenario === 'symlink') {
      const other = join(cwd, 'outra')
      await rename(output, other)
      await symlink(other, output, process.platform === 'win32' ? 'junction' : 'dir')
      await writeFile(destination, pixel)
    } else if (scenario !== 'none') await writeFile(destination, scenario === 'corrupt' ? 'inválido' : pixel)
    if (scenario === 'stale-file') await utimes(destination, 1, 1)
    if (scenario === 'many') await writeFile(join(output, 'img2.png'), pixel)
    if (scenario === 'no-tool') return end([complete])
    if (scenario === 'wrong-tool') return end([{ type: 'item.started', item: { type: 'command_execution' } }, image, complete])
    if (scenario === 'no-end') return end([image])
    if (scenario === 'error') return end([image, complete], 1)
    end([image, { type: 'item.completed', item: { type: 'agent_message', text: outside } }, complete])
  })
  for (scenario of cases) {
    await assert.rejects(runImageCodex('Exemplo', [pixel]), error =>
      error instanceof Error && error.message.includes('chat') && !error.message.includes('privado'), scenario)
  }
  assert.equal(calls.length, cases.length)
})

test('somente uma thread UUIDv7 desta chamada, inédita e emitida pela CLI é válida', async t => {
  let scenario = ''
  const calls = await isolatedMock(t, async ({ start, end }) => {
    if (scenario === 'missing') return end([image, complete])
    if (scenario === 'invalid') await start('../outra')
    else if (scenario === 'old') await start('01234567-1234-7fff-8abc-123456789012')
    else if (scenario === 'previous') await start(undefined, true)
    else if (scenario === 'duplicate') {
      await start()
      await start('00000000-0000-7000-8000-000000000000')
    }
    end([image, complete])
  })
  const cases = ['missing', 'invalid', 'old', 'previous', 'duplicate']
  for (scenario of cases) await assert.rejects(runImageCodex('Exemplo', [pixel]), /chat/, scenario)
  assert.equal(calls.length, cases.length)
})

test('cancelamento da imagem encerra a execução sem outra tentativa', async t => {
  const controller = new AbortController()
  const calls = await isolatedMock(t, async () => { controller.abort() })
  await assert.rejects(runImageCodex('Exemplo', [pixel], controller.signal), /interrompida/)
  assert.equal(calls.length, 1)
})

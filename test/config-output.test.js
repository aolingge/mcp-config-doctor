import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { formatAnnotations, loadConfig } from '../src/doctor.js'

const cli = fileURLToPath(new URL('../src/cli.js', import.meta.url))

test('CLI accepts one leading UTF-8 BOM without changing the original file or any value', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcp-doctor-bom-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const file = path.join(dir, 'mcp.json')
  const config = { mcpServers: { 'study\uFEFFnotes': { url: 'https://example.test/mcp', scope: 'read' } } }
  const raw = '\uFEFF' + JSON.stringify(config)
  fs.writeFileSync(file, raw)
  const result = spawnSync(process.execPath, [cli, '--config', file, '--json'], { encoding: 'utf8' })
  assert.ifError(result.error)
  assert.equal(result.status, 0, result.stdout || result.stderr)
  assert.equal(JSON.parse(result.stdout).score, 100)
  const loaded = loadConfig(file)
  assert.equal(loaded.raw, raw)
  assert.deepEqual(loaded.json, config)
  assert.equal(fs.readFileSync(file, 'utf8'), raw)

  fs.writeFileSync(file, '\uFEFF\uFEFF{}')
  assert.throws(() => loadConfig(file), SyntaxError)
})

test('Actions annotations preserve file and title properties and keep each finding on one line', () => {
  const formatted = formatAnnotations({
    file: 'reports/config, 100%.json',
    results: [
      { status: 'WARN', check: 'client:port, dev', message: 'Value at 75%:\r\nSecond line', fix: 'Pick port 77, then retry.' },
      { status: 'PASS', check: 'skip', message: 'OK' },
      { status: 'FAIL', check: 'other', message: 'Literal %0A marker' },
    ],
  })
  assert.deepEqual(formatted.split('\n'), [
    '::warning file=reports/config%2C 100%25.json,title=client%3Aport%2C dev::Value at 75%25:%0D%0ASecond line Fix: Pick port 77, then retry.',
    '::warning file=reports/config%2C 100%25.json,title=other::Literal %250A marker',
  ])
})

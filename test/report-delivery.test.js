import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { formatMarkdown, formatSarif } from '../src/doctor.js'

const cli = fileURLToPath(new URL('../src/cli.js', import.meta.url))

test('large JSON reports survive a pipe on both sides of the score threshold', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcp-doctor-pipe-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const file = path.join(dir, 'many.json')
  const count = 4096
  const servers = Object.fromEntries(Array.from({ length: count }, (_, i) =>
    ['sample-' + i, { url: 'https://example.invalid/mcp' }]))
  fs.writeFileSync(file, JSON.stringify({ mcpServers: servers }))

  for (const [threshold, exitCode] of [['0', 0], ['100', 1]]) {
    const run = spawnSync(process.execPath, [cli, '--config', file, '--json', '--min-score', threshold], {
      encoding: 'utf8',
      maxBuffer: 4 * 1024 * 1024,
    })
    assert.ifError(run.error)
    assert.equal(run.status, exitCode, run.stderr)
    const report = JSON.parse(run.stdout)
    assert.equal(report.results.length, 2 + count * 2)
    assert.equal(report.results.at(-1).check, 'sample-4095:permissions')
  }
})

test('Markdown findings with pipes and mixed line endings stay in four cells on one row', () => {
  const report = {
    file: 'sample.json',
    score: 50,
    results: [{ status: 'WARN', check: 'a|b\\c', message: 'one\r\ntwo\rthree\nfour', fix: 'pick A | B' }],
  }
  const lines = formatMarkdown(report).trimEnd().split('\n')
  assert.deepEqual(lines.slice(lines.indexOf('| --- | --- | --- | --- |') + 1), [
    '| WARN | a\\|b\\\\c | one<br>two<br>three<br>four | pick A \\| B |',
  ])
})

test('SARIF locations round-trip native absolute files and keep relative files relative', () => {
  const relative = path.join('configs', 'München #1%.json')
  const absolute = path.resolve(relative)
  const uriFor = (file) => formatSarif({
    file, results: [{ status: 'WARN', check: 'server', message: 'Example' }],
  }).runs[0].results[0].locations[0].physicalLocation.artifactLocation.uri
  const expected = 'configs/M%C3%BCnchen%20%231%25.json'
  assert.equal(uriFor('config.json'), 'config.json')
  assert.equal(uriFor(relative), expected)
  assert.equal(uriFor('configs/München #1%.json'), expected)
  assert.equal(fileURLToPath(uriFor(absolute)), absolute)
  assert.equal(new URL(uriFor(absolute)).hash, '')
})

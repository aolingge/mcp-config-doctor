import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('../src/cli.js', import.meta.url))
const run = (target, profile) => {
  const result = spawnSync(process.execPath, [
    cli, '--path', target, '--profile', profile, '--json', '--min-score', '100',
  ], { encoding: 'utf8' })
  assert.ifError(result.error)
  return result
}
function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'doctor-directory-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return dir
}

for (const [profile, label, evidence] of [
  ['permission-matrix', 'tool-permission-data-risk.md', ['The tool is listed.', 'Its scope is narrow.', 'It accesses data.', 'There is a risk.']],
  ['server-smoke', 'start-tool list-sample-error.md', ['Start locally.', 'Try the tool list.', 'Invoke it.', 'Handle timeouts.']],
]) {
  test(profile + ' scores file bodies, not path headings, and preserves labeled, redacted output', t => {
    const dir = fixture(t)
    const nested = path.join(dir, label.slice(0, -3))
    fs.mkdirSync(nested)
    const file = path.join(nested, label)
    fs.writeFileSync(file, 'Neutral.\npassword=demo_value')
    const single = run(file, profile)
    const grouped = run(dir, profile)
    assert.equal(single.status, 1)
    assert.equal(grouped.status, 1)
    const singleReport = JSON.parse(single.stdout)
    const report = JSON.parse(grouped.stdout)
    assert.equal(singleReport.score, 0)
    assert.deepEqual(report.results, singleReport.results)
    assert.equal(report.score, 0)
    assert.equal(report.redacted, '\n--- ' + path.join(path.basename(nested), label) + ' ---\nNeutral.\npassword=[REDACTED]')
    for (const [i, body] of evidence.entries()) fs.writeFileSync(path.join(nested, i + '.md'), body)
    const good = run(dir, profile)
    assert.equal(good.status, 0, good.stderr)
    assert.equal(JSON.parse(good.stdout).score, 100)
  })
}

test('directory profiles accept exactly 120 supported files, never publish a partial score at 121', t => {
  const dir = fixture(t)
  const nested = path.join(dir, 'nested')
  fs.mkdirSync(nested)
  for (let i = 0; i < 120; i++) fs.writeFileSync(path.join(nested, i + '.md'), 'tool, scope, data, risk')
  fs.writeFileSync(path.join(nested, 'ignored.bin'), 'ignored')
  const complete = run(dir, 'permission-matrix')
  assert.equal(complete.status, 0, complete.stderr)
  assert.equal(JSON.parse(complete.stdout).score, 100)
  fs.writeFileSync(path.join(dir, 'extra.txt'), 'irrelevant')
  for (const profile of ['permission-matrix', 'server-smoke']) {
    const partial = run(dir, profile)
    assert.equal(partial.status, 2)
    assert.equal(partial.stdout, '')
    assert.match(partial.stderr, /120 supported files/i)
  }
})

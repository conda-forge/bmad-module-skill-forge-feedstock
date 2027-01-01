// Recipe test for bmad-skill-forge-install, on unix and Windows. It reads no network.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

const source = `armelhbobdad/bmad-module-skill-forge/skills#v${process.env.PACKAGED_VERSION}`
// The command is a script on unix and a .cmd on Windows; a shell finds either.
function run(...words) {
  const child = spawnSync(words.join(' '), { shell: true, encoding: 'utf8' })
  return { status: child.status, stdout: child.stdout.trim(), text: `${child.stdout}${child.stderr}` }
}

test('it names the skills at the packaged release', () => {
  const { status, stdout, text } = run('bmad-skill-forge-install', '--dry-run', '-t', 'claude-code,universal')
  assert.equal(status, 0, text)
  assert.equal(stdout, `bmad-method install -m ${source} -y -t claude-code,universal`)
  assert.ok(run('bmad-skill-forge-install', '--help').stdout.includes(source))
})

test('it refuses another module list', () => {
  for (const flag of ['-m method', '-ym method', '--modules=method']) {
    const { status, text } = run('bmad-skill-forge-install', '--dry-run', flag)
    assert.equal(status, 1, text)
    assert.match(text, /Skill Forge alone/)
  }
})

test('it starts the real installer and passes its exit status on', () => {
  // An unknown flag makes bmad-method stop at argument parsing: no network.
  const dir = mkdtempSync(join(tmpdir(), 'skf-test-'))
  const { status, text } = run('bmad-skill-forge-install', '-d', `"${dir}"`, '--no-such-flag')
  assert.notEqual(status, 0)
  assert.match(text, /--no-such-flag/)
  assert.doesNotMatch(text, /Next, ask your coding agent/)
  assert.deepEqual(readdirSync(dir), [])
})

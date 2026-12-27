import { test } from 'node:test'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, existsSync, writeFileSync, renameSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const require = createRequire(import.meta.url)
const { vault } = require('../desktop/vault.cjs')
test('Windows storage fails closed if per-user protection is unavailable', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'mark-vault-'))
  const v = vault(folder, { isAsyncEncryptionAvailable: () => false }, true)
  await assert.rejects(() => v.read())
  await assert.rejects(() => v.write('{"version":1}'))
  assert.ok(!existsSync(join(folder, 'workspace.mz')))
})
test('replacement is flushed, pending write recovers, invalid writes preserve the last saved data', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'mark-vault-'))
  const path = join(folder, 'workspace.mz')
  const v = vault(folder, null, false)
  const value = '{"version":1,"test":"🌱"}'
  assert.equal(await v.read(), null)
  await v.write(value)
  assert.equal(await v.read(), value)
  renameSync(path, path + '.pending')
  assert.equal(await v.read(), value)
  assert.ok(!existsSync(path + '.pending'))
  writeFileSync(path + '.pending', 'incomplete')
  assert.equal(await v.read(), value)
  await assert.rejects(() => v.write('{'))
  await assert.rejects(() => v.write('{"version":3}'))
  assert.equal(readFileSync(path, 'utf8'), value)
  await v.write('{"version":1}')
  assert.equal(await v.read(), '{"version":1}')
})

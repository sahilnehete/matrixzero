import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, newItems } from '../src/model'
import { decodeBackup, encodeBackup, isProtected } from '../src/backup'

test('protected backup round trips, checks passphrase and detects corruption', async () => {
  const d = fresh('2026-10-10')
  d.entries.push({
    ...newItems('2026-10-10').entries,
    title: 'Private journal',
    note: 'Some personal thoughts 🌿',
  })
  const passphrase = 'test passphrase for a temporary fixture'
  const content = await encodeBackup(d, passphrase)
  assert.equal(isProtected(content), true)
  assert.doesNotMatch(new TextDecoder().decode(content), /Private journal/)
  assert.deepEqual(await decodeBackup(content, passphrase), d)
  await assert.rejects(() => decodeBackup(content, 'another passphrase'))
  await assert.rejects(() => decodeBackup(content))
  content[content.length - 1] ^= 1
  await assert.rejects(() => decodeBackup(content, passphrase))
})
test('JSON backups remain portable and are validated before restore', async () => {
  const d = fresh()
  const bytes = await encodeBackup(d)
  assert.equal(isProtected(bytes), false)
  assert.deepEqual(JSON.parse(new TextDecoder().decode(bytes)), d)
  assert.deepEqual(await decodeBackup(bytes), d)
  await assert.rejects(() => decodeBackup(new TextEncoder().encode('{"version":1}')))
})

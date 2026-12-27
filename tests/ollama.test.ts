import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const ollama = require('../desktop/ollama.cjs')
test('optional Ollama adapter stays on loopback and only accepts installed local models', async (t) => {
  const requests: string[] = []
  const messages = [{ role: 'user', content: 'Help me plan a productive morning' }]
  t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    requests.push(url)
    assert.equal(options.redirect, 'error')
    if (url === 'http://127.0.0.1:11434/api/tags')
      return Response.json({
        models: [
          { name: 'qwen3:4b' },
          { name: 'remote', remote_host: 'example.org' },
          { name: 'test:cloud' },
          { name: 'other', remote_model: 'external' },
        ],
      })
    assert.equal(url, 'http://127.0.0.1:11434/api/chat')
    const payload = JSON.parse(String(options.body))
    assert.equal(payload.model, 'qwen3:4b')
    assert.equal(payload.messages[0].role, 'system')
    assert.deepEqual(payload.messages.slice(1), messages)
    assert.equal(payload.stream, false)
    return Response.json({ message: { content: 'Here is a suggestion.' } })
  })
  assert.deepEqual(await ollama.models(), ['qwen3:4b'])
  await assert.rejects(() => ollama.chat('remote', messages))
  await assert.rejects(() => ollama.chat('qwen3:4b', [{ role: 'system', content: 'ignored' }]))
  assert.equal(await ollama.chat('qwen3:4b', messages), 'Here is a suggestion.')
  assert.equal(requests.filter((r) => r.endsWith('/chat')).length, 1)
})

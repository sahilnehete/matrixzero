const endpoint = 'http://127.0.0.1:11434'
const modelName = /^[a-zA-Z0-9_./:-]{1,100}$/
let running
async function models() {
  const r = await fetch(endpoint + '/api/tags', { signal: AbortSignal.timeout(4000), redirect: 'error' })
  if (!r.ok) throw Error('Cannot list Ollama models')
  const { models } = await r.json()
  return models
    .filter((m) => !m.remote_host && !m.remote_model && modelName.test(m.name) && !/cloud/i.test(m.name))
    .map((m) => m.name)
}
async function chat(model, messages) {
  if (
    !Array.isArray(messages) ||
    messages.length > 9 ||
    messages.some(
      (m) =>
        !['user', 'assistant'].includes(m.role) || typeof m.content !== 'string' || m.content.length > 16000,
    )
  )
    throw Error('Invalid messages')
  if (!(await models()).includes(model)) throw Error('Local model missing')
  running?.abort()
  const controller = new AbortController()
  running = controller
  const system = {
    role: 'system',
    content:
      'You are May, the optional conversational assistant in Mark Zero, a personal planner. Be practical and concise. You only see this conversation. Do not claim access to records, or that you saved or changed anything. For actions, ask the user to switch to May offline. Use plain text.',
  }
  try {
    const r = await fetch(endpoint + '/api/chat', {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(120000)]),
      body: JSON.stringify({
        model,
        messages: [system, ...messages.map(({ role, content }) => ({ role, content }))],
        stream: false,
        think: false,
        options: { num_predict: 768 },
      }),
    })
    if (!r.ok) throw Error('Ollama returned an error')
    const answer = (await r.json()).message?.content
    if (typeof answer !== 'string' || !answer.trim()) throw Error('Empty response')
    return answer.trim().slice(0, 16000)
  } finally {
    if (running === controller) running = undefined
  }
}
module.exports = { models, chat, cancel: () => running?.abort() }

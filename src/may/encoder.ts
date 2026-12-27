import type * as Runtime from 'onnxruntime-web'

// WordPiece encoding for the uncased BERT vocabulary shipped with MiniLM.
export function tokenize(text: string, vocab: Record<string, number>) {
  const ids = [101]
  const terms =
    text
      .normalize('NFD')
      .replace(/\p{Mn}/gu, '')
      .toLowerCase()
      .match(/\p{Script=Han}|[\p{L}\p{N}]+|[^\s\p{C}]/gu) ?? []
  for (const term of terms) {
    if (ids.length >= 127) break
    const parts: number[] = []
    let start = 0
    while (start < term.length && term.length <= 100) {
      let end = term.length
      for (; end > start; end--) {
        const sub = (start ? '##' : '') + term.slice(start, end)
        if (Object.hasOwn(vocab, sub)) {
          parts.push(vocab[sub])
          break
        }
      }
      if (end === start) break
      start = end
    }
    ids.push(...(start === term.length ? parts : [100]))
  }
  return [...ids.slice(0, 127), 102]
}
export async function makeEncoder(ort: typeof Runtime, model: Uint8Array, vocab: Record<string, number>) {
  ort.env.wasm.numThreads = 1
  const session = await ort.InferenceSession.create(model, { executionProviders: ['wasm'] })
  return async (texts: string[]) => {
    const results: number[][] = []
    for (let i = 0; i < texts.length; i += 8) {
      const tokens = texts.slice(i, i + 8).map((t) => tokenize(t, vocab))
      const width = Math.max(...tokens.map((t) => t.length))
      const input = new BigInt64Array(width * tokens.length),
        mask = new BigInt64Array(input.length)
      tokens.forEach((row, n) => {
        input.set(row.map(BigInt), n * width)
        mask.fill(1n, n * width, n * width + row.length)
      })
      const tensor = (d: BigInt64Array) => new ort.Tensor('int64', d, [tokens.length, width])
      const out = await session.run({
        input_ids: tensor(input),
        attention_mask: tensor(mask),
        token_type_ids: tensor(new BigInt64Array(input.length)),
      })
      const hidden = out.last_hidden_state
      const data = hidden.data as Float32Array,
        dim = hidden.dims[2]
      for (const [b, seq] of tokens.entries()) {
        const sum: number[] = Array(dim).fill(0)
        for (let j = 0; j < seq.length; j++)
          for (let k = 0; k < dim; k++) sum[k] += data[(b * width + j) * dim + k]
        const norm = Math.hypot(...sum) || 1
        results.push(sum.map((n) => n / norm))
      }
      hidden.dispose()
    }
    return results
  }
}
export const similarity = (a: number[], b: number[]) => a.reduce((s, n, i) => s + n * b[i], 0)

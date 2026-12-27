import * as ort from 'onnxruntime-web/wasm'
import { makeEncoder, similarity } from './encoder'
import type { Intent, Query, Match } from './examples'

const asset = (file: string) => new URL('/may/' + file, self.location.href).href
async function load() {
  ort.env.wasm.wasmPaths = { mjs: asset('ort.mjs'), wasm: asset('ort.wasm') }
  const [model, tokenizer, prompts] = await Promise.all([
    fetch(asset('minilm.onnx')).then((r) => r.arrayBuffer()),
    fetch(asset('tokenizer.json')).then((r) => r.json()),
    fetch(asset('prompts.json')).then((r) => r.json()) as Promise<{ labels: Intent[]; vectors: number[][] }>,
  ])
  return { encode: await makeEncoder(ort, new Uint8Array(model), tokenizer.model.vocab), prompts }
}
const ready = load()
const areaMap: Partial<Record<Intent, string>> = {
  social: 'people',
  wellness: 'health',
  bills: 'money',
  work: 'work',
  learning: 'learning',
  home: 'home',
  mind: 'mind',
  creative: 'creative',
  meaning: 'meaning',
  play: 'play',
  community: 'community',
  travel: 'travel',
}
const cache = new Map<string, number[]>()
async function match({ text, docs }: Query): Promise<Match> {
  const { encode, prompts } = await ready
  const missing = [...new Set(docs.map((d) => d.text).filter((t) => !cache.has(t)))]
  const [vector, ...rest] = await encode([text, ...missing])
  missing.forEach((t, i) => cache.set(t, rest[i]))
  const ranked = prompts.labels
    .map((label, i) => ({ label, score: similarity(vector, prompts.vectors[i]) }))
    .sort((a, b) => b.score - a.score)
  const nearest = ranked.find((r) => !areaMap[r.label])!
  const area = ranked.find((r) => areaMap[r.label] && r.score > 0.28)
  const hits = docs
    .map((d) => ({ id: d.id, score: similarity(vector, cache.get(d.text)!) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
  if (cache.size > 120) cache.clear()
  return { intent: nearest.label, score: nearest.score, area: (area && areaMap[area.label]) || 'work', hits }
}
self.onmessage = ({ data }: MessageEvent<Query>) =>
  match(data)
    .then((r) => self.postMessage(r))
    .catch(() => self.postMessage(null))

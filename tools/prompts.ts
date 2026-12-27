import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { examples } from '../src/may/examples'
import { makeEncoder } from '../src/may/encoder'
import * as ort from 'onnxruntime-web'
const path = 'public/may/prompts.json'
const checksum = createHash('sha256')
  .update(JSON.stringify(examples))
  .update(readFileSync('src/may/encoder.ts'))
  .update(readFileSync('public/may/minilm.onnx'))
  .digest('hex')
if (!existsSync(path) || JSON.parse(readFileSync(path, 'utf8')).checksum !== checksum) {
  const encode = await makeEncoder(
    ort,
    readFileSync('public/may/minilm.onnx'),
    JSON.parse(readFileSync('public/may/tokenizer.json', 'utf8')).model.vocab,
  )
  const labels = Object.entries(examples).flatMap(([label, items]) => items.map(() => label))
  const vectors = await encode(Object.values(examples).flat())
  writeFileSync(
    path,
    JSON.stringify({ checksum, labels, vectors: vectors.map((v) => v.map((n) => Number(n.toFixed(6)))) }),
  )
}

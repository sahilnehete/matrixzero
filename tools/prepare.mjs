import { mkdirSync, readFileSync, copyFileSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'

// Fetch only model data. The publishing package's optional runtimes aren't
// needed, installed or executed. Check both the archive and extracted assets.
const dir = '.cache/package/data/Xenova/all-MiniLM-L6-v2'
const archive = '.cache/model.tgz'
const url = 'https://registry.npmjs.org/@ryanstark24/sfgraph-models/-/sfgraph-models-1.10.0.tgz'
const sha = (path) => createHash('sha256').update(readFileSync(path)).digest('hex')
mkdirSync('.cache', { recursive: true })
if (!existsSync(archive))
  execFileSync('curl', ['--fail', '--location', '--retry', '2', '--output', archive, url], {
    stdio: 'inherit',
  })
if (sha(archive) !== '81a1b7306ded1750e31325f02349c249fca34e4a65024164dc3c07ca7fd8550b')
  throw Error('Unexpected model archive. Remove .cache/model.tgz and retry.')
if (!existsSync(dir + '/onnx/model_quantized.onnx') || !existsSync(dir + '/tokenizer.json')) {
  execFileSync('tar', [
    '-xzf',
    archive,
    '-C',
    '.cache',
    'package/data/Xenova/all-MiniLM-L6-v2/onnx/model_quantized.onnx',
    'package/data/Xenova/all-MiniLM-L6-v2/tokenizer.json',
  ])
}
const assets = [
  [
    dir + '/onnx/model_quantized.onnx',
    'minilm.onnx',
    'afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1',
  ],
  [
    dir + '/tokenizer.json',
    'tokenizer.json',
    'da0e79933b9ed51798a3ae27893d3c5fa4a201126cef75586296df9b4d2c62a0',
  ],
  ['node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs', 'ort.mjs'],
  ['node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm', 'ort.wasm'],
]
mkdirSync('public/may', { recursive: true })
for (const [src, name, hash] of assets) {
  const digest = sha(src),
    dest = 'public/may/' + name
  if (hash && digest !== hash) throw new Error('Incorrect May model checksum: ' + src)
  if (!existsSync(dest) || sha(dest) !== digest) copyFileSync(src, dest)
}

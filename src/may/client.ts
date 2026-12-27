import type { Match, Query } from './examples'
let worker: Worker | undefined
export function forgetModel() {
  worker?.terminate()
  worker = undefined
}
// May handles one message at a time. Use a text-only fallback if WASM is unavailable.
export function understand(query: Query): Promise<Match | null> {
  return new Promise((resolve) => {
    try {
      worker ??= new Worker(new URL('./semantic.worker.ts', import.meta.url), { type: 'module' })
      const failed = () => {
        clearTimeout(timeout)
        forgetModel()
        resolve(null)
      }
      const timeout = setTimeout(failed, 30000)
      worker.onmessage = (e) => {
        clearTimeout(timeout)
        resolve(e.data)
      }
      worker.onerror = failed
      worker.postMessage(query)
    } catch {
      resolve(null)
    }
  })
}

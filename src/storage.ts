import { type Data, workspaceSchema, fresh } from './model'

const key = 'mark-zero.workspace.1'
export const maxBytes = 20 * 1024 * 1024
export function persist(data: Data) {
  const value = JSON.stringify(data)
  if (new TextEncoder().encode(value).length > maxBytes)
    throw Error('The workspace exceeds 20 MB. Export your data and shorten long notes.')
  if (window.mark) {
    if (!window.mark.save(value))
      throw Error(
        'Windows could not save this update. Check your disk space and access to the app data folder.',
      )
  } else localStorage.setItem(key, value)
}
export function load() {
  const stored = window.mark ? window.mark.load() : localStorage.getItem(key)
  if (stored === null) {
    const data = fresh()
    persist(data)
    return data
  }
  return workspaceSchema.parse(JSON.parse(stored))
}

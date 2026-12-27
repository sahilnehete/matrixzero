import { workspaceSchema, type Data } from './model'
import { maxBytes } from './storage'

const utf8 = new TextEncoder()
const magic = utf8.encode('MZERO-BACKUP-1')
const saltSize = 16,
  ivSize = 12,
  tagSize = 16
export const backupLimit = maxBytes + magic.length + saltSize + ivSize + tagSize
export function isProtected(bytes: Uint8Array) {
  return magic.every((b, i) => bytes[i] === b)
}
async function backupKey(passphrase: string, salt: Uint8Array<ArrayBuffer>) {
  const material = await crypto.subtle.importKey('raw', utf8.encode(passphrase), 'PBKDF2', false, [
    'deriveKey',
  ])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}
export async function encodeBackup(data: Data, password?: string) {
  const plain = utf8.encode(JSON.stringify(data))
  if (plain.length > maxBytes) throw Error('Workspace too large')
  if (password === undefined) return plain
  if (password.length < 12) throw Error('Passphrase too short')
  const salt = crypto.getRandomValues(new Uint8Array(saltSize)),
    iv = crypto.getRandomValues(new Uint8Array(ivSize))
  const key = await backupKey(password, salt)
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: magic }, key, plain)
  const result = new Uint8Array(magic.length + salt.length + iv.length + encrypted.byteLength)
  let pos = 0
  for (const chunk of [magic, salt, iv, new Uint8Array(encrypted)]) {
    result.set(chunk, pos)
    pos += chunk.length
  }
  return result
}
export async function decodeBackup(bytes: Uint8Array<ArrayBuffer>, password?: string): Promise<Data> {
  if (bytes.length > backupLimit) throw Error('Backup too large')
  let json = bytes
  if (isProtected(bytes)) {
    if (!password) throw Error('Passphrase required')
    const offset = magic.length
    const salt = bytes.slice(offset, offset + saltSize)
    const iv = bytes.slice(offset + saltSize, offset + saltSize + ivSize)
    const key = await backupKey(password, salt)
    json = new Uint8Array(
      await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv, additionalData: magic },
        key,
        bytes.slice(offset + saltSize + ivSize),
      ),
    )
  }
  if (json.length > maxBytes) throw Error('Workspace too large')
  return workspaceSchema.parse(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(json)))
}
export async function exportBackup(data: Data, today: string, password?: string) {
  const bytes = await encodeBackup(data, password)
  const name = 'Mark-Zero-' + today + (password ? '.mzero' : '.json')
  if (window.mark) return window.mark.exportFile(bytes, name)
  const blob = new Blob([bytes], { type: password ? 'application/octet-stream' : 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 15000)
  return true
}

const fs = require('node:fs/promises')
const path = require('node:path')

// Windows uses per-account OS protection. Never treat access or decryption
// failures as a new workspace. Flush to disk before replacing the last copy.
function vault(folder, storage, windows = process.platform === 'win32') {
  const target = path.join(folder, 'workspace.mz'),
    temporary = target + '.pending'
  async function requireStorage() {
    if (windows && !(await storage.isAsyncEncryptionAvailable()))
      throw Error('Windows data protection unavailable')
  }
  async function readBytes(file) {
    try {
      return await fs.readFile(file)
    } catch (error) {
      if (error.code === 'ENOENT') return null
      throw error
    }
  }
  return {
    async read() {
      await requireStorage()
      let bytes = await readBytes(target)
      if (!bytes) {
        bytes = await readBytes(temporary)
        if (!bytes) return null
        await fs.rename(temporary, target)
      }
      return windows ? (await storage.decryptStringAsync(bytes)).result : bytes.toString('utf8')
    },
    async write(value) {
      await requireStorage()
      if (
        typeof value !== 'string' ||
        Buffer.byteLength(value) > 20 * 1024 * 1024 ||
        JSON.parse(value)?.version !== 1
      )
        throw Error('Invalid workspace')
      const bytes = windows ? await storage.encryptStringAsync(value) : Buffer.from(value)
      await fs.mkdir(folder, { recursive: true, mode: 0o700 })
      await fs.writeFile(temporary, bytes, { flush: true, mode: 0o600 })
      await fs.rename(temporary, target)
    },
  }
}
module.exports = { vault }

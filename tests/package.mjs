// Read-only verification for the staged or installed Windows application.
// Run after the corresponding web build so files can be compared byte-for-byte.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'
import { extractFile, listPackage } from '@electron/asar'
import { getCurrentFuseWire, FuseState, FuseV1Options as fuse } from '@electron/fuses'
import { Data, NtExecutable, NtExecutableResource, Resource } from 'resedit'
import { Resvg } from '@resvg/resvg-js'

if (!process.argv[2]) throw Error('Pass the path of the folder containing Mark Zero.exe')
const root = resolve(process.argv[2]),
  app = join(root, 'Mark Zero.exe'),
  archive = join(root, 'resources', 'app.asar')
const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
const header = readFileSync(app)
assert.equal(header.toString('ascii', 0, 2), 'MZ')
assert.equal(header.readUInt16LE(header.readUInt32LE(0x3c) + 4), 0x8664, 'Windows x64')
const exe = NtExecutable.from(header)
const resources = NtExecutableResource.from(exe)
const ver = Resource.VersionInfo.fromEntries(resources.entries)[0]
const info = ver.getStringValues({ lang: 1033, codepage: 1200 })
assert.equal(info.ProductName, pkg.productName)
assert.equal(info.OriginalFilename, 'Mark Zero.exe')
assert.equal(info.CompanyName, pkg.author)
assert.ok(info.FileDescription.includes('Build with AI by Sahil'))
assert.equal(info.ProductVersion, pkg.version + '.0')
// Check the image payloads, including the versions used at 125% display scaling.
// Explorer can use the shortcut ICO, the executable, or the setup program.
const svg = readFileSync('public/mark.svg')
const sizes = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256]
const expected = sizes.map((size) =>
  new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng(),
)
const verifyIcons = (items, name) => {
  const images = items.map((i) => Buffer.from(i.bin))
  for (const [i, png] of expected.entries()) {
    assert.ok(
      images.some((image) => image.equals(png)),
      name + ' missing ' + sizes[i] + 'px icon',
    )
  }
}
const verifyResource = (resource, name) => {
  const [group] = Resource.IconGroupEntry.fromEntries(resource.entries)
  verifyIcons(group.getIconItemsFromEntries(resource.entries), name)
}
verifyResource(resources, 'App')
const iconFile = Data.IconFile.from(readFileSync(join(root, 'Mark-Zero-' + pkg.version + '.ico')))
verifyIcons(
  iconFile.icons.map((i) => i.data),
  'Shortcut',
)
if (process.argv[3]) {
  const setup = NtExecutable.from(readFileSync(process.argv[3]))
  verifyResource(NtExecutableResource.from(setup), 'Setup')
}
console.log(
  'Verified',
  sizes.length,
  'icon sizes for the app, shortcuts' + (process.argv[3] ? ' and installer.' : '.'),
)
const fuses = await getCurrentFuseWire(app)
assert.equal(fuses[fuse.OnlyLoadAppFromAsar], FuseState.ENABLE)
for (const key of [
  fuse.RunAsNode,
  fuse.EnableNodeCliInspectArguments,
  fuse.EnableNodeOptionsEnvironmentVariable,
  fuse.GrantFileProtocolExtraPrivileges,
]) {
  assert.equal(fuses[key], FuseState.DISABLE)
}
const paths = listPackage(archive).map((p) => p.replaceAll('\\', '/').slice(1))
assert.ok(paths.every((p) => p === 'package.json' || ['dist', 'desktop'].includes(p.split('/')[0])))
assert.equal(JSON.parse(extractFile(archive, 'package.json').toString()).version, pkg.version)
let verified = 0
for (const src of ['desktop', 'dist']) {
  for (const file of readdirSync(src, { recursive: true })) {
    const path = join(src, file)
    if (!statSync(path).isFile()) continue
    assert.ok(extractFile(archive, path).equals(readFileSync(path)), 'Mismatch ' + path)
    verified++
  }
}
assert.ok(readFileSync(join(root, 'LICENSE.txt')).equals(readFileSync('LICENSE')))
assert.ok(readFileSync(join(root, 'INSTALL.txt')).equals(readFileSync('docs/INSTALL.md')))
for (const file of [
  'LICENSE.electron.txt',
  'LICENSES.chromium.html',
  'licenses/minilm.txt',
  'licenses/model-notice.txt',
  'licenses/onnxruntime.txt',
]) {
  assert.ok(statSync(join(root, file)).size > 500)
}
console.log(
  'Windows x64 app verified. Checked version, branding, fuses, notices and ' + verified + ' packaged files.',
)

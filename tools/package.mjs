import { renderWelcome } from './setup-art.mjs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  cpSync,
  copyFileSync,
  renameSync,
  readdirSync,
  mkdtempSync,
  statSync,
} from 'node:fs'
import { Resvg } from '@resvg/resvg-js'
import { createPackage, listPackage } from '@electron/asar'
import { flipFuses, FuseVersion, FuseV1Options as fuse } from '@electron/fuses'
import { NtExecutable, NtExecutableResource, Resource, Data } from 'resedit'

const json = (p) => JSON.parse(readFileSync(p, 'utf8'))
const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex')
const pkg = json('package.json'),
  version = pkg.version
const zipName = 'electron-v' + pkg.devDependencies.electron + '-win32-x64.zip'
const zip = path.resolve(process.env.MARK_ELECTRON_ZIP || '.cache/' + zipName)
mkdirSync('.cache', { recursive: true })
mkdirSync('out', { recursive: true })
if (!existsSync(zip)) {
  if (process.env.MARK_ELECTRON_ZIP) throw Error('MARK_ELECTRON_ZIP is missing')
  execFileSync(
    'curl',
    [
      '--fail',
      '--location',
      '--retry',
      '2',
      '--output',
      zip + '.part',
      'https://github.com/electron/electron/releases/download/v' +
        pkg.devDependencies.electron +
        '/' +
        zipName,
    ],
    { stdio: 'inherit' },
  )
  renameSync(zip + '.part', zip)
}
if (sha(zip) !== json('node_modules/electron/checksums.json')[zipName])
  throw Error('Unexpected Electron archive SHA-256')
const build = mkdtempSync(path.resolve('out/build-'))
const win = path.join(build, 'win'),
  stage = path.join(build, 'app')
console.log('Building in', build)
mkdirSync(win)
if (process.platform === 'win32') execFileSync('tar', ['-xf', zip, '-C', win])
else execFileSync('unzip', ['-q', zip, '-d', win])
// Preserve all upstream notices in addition to the app's MIT license.
renameSync(path.join(win, 'LICENSE'), path.join(win, 'LICENSE.electron.txt'))
renameSync(path.join(win, 'resources/default_app.asar'), path.join(build, 'unused-default.asar'))
for (const [source, dest] of [
  ['LICENSE', 'LICENSE.txt'],
  ['docs/INSTALL.md', 'INSTALL.txt'],
])
  copyFileSync(source, path.join(win, dest))
cpSync('licenses', path.join(win, 'licenses'), { recursive: true })
for (const name of [
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  '@fontsource-variable/dm-sans',
  'zod',
]) {
  copyFileSync(
    'node_modules/' + name + '/LICENSE',
    path.join(win, 'licenses', name.replaceAll('/', '-') + '.txt'),
  )
}
mkdirSync(stage)
for (const folder of ['desktop', 'dist']) cpSync(folder, path.join(stage, folder), { recursive: true })
const { name, productName, author, license, main, description } = pkg
writeFileSync(
  path.join(stage, 'package.json'),
  JSON.stringify({ name, productName, version, author, license, main, description }),
)
const archive = path.join(win, 'resources/app.asar')
await createPackage(stage, archive)
const contents = listPackage(archive).map((p) => p.replaceAll('\\', '/'))
for (const file of [
  '/' + main,
  '/dist/index.html',
  '/desktop/preload.cjs',
  '/dist/may/minilm.onnx',
  '/dist/may/ort.wasm',
  '/dist/may/ort.mjs',
]) {
  if (!contents.includes(file)) throw Error('Missing ' + file)
}

// Encode the app mark as a multi-resolution Windows icon.
renderWelcome(path.join(build, 'welcome.bmp'))
const svg = readFileSync('public/mark.svg')
const resolutions = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256]
const header = Buffer.alloc(6 + 16 * resolutions.length)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(resolutions.length, 4)
let offset = header.length
const images = resolutions.map((size, i) => {
  const image = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng()
  const p = 6 + 16 * i
  header[p] = header[p + 1] = size % 256
  header.writeUInt16LE(1, p + 4)
  header.writeUInt16LE(32, p + 6)
  header.writeUInt32LE(image.length, p + 8)
  header.writeUInt32LE(offset, p + 12)
  offset += image.length
  return image
})
const ico = Buffer.concat([header, ...images])
writeFileSync(path.join(build, 'app.ico'), ico)
// A versioned icon path lets Explorer refresh existing shortcuts on upgrade.
writeFileSync(path.join(win, 'Mark-Zero-' + version + '.ico'), ico)
const exe = path.join(win, 'Mark Zero.exe')
renameSync(path.join(win, 'electron.exe'), exe)
const binary = NtExecutable.from(readFileSync(exe), { ignoreCert: true })
const resources = NtExecutableResource.from(binary)
const group = Resource.IconGroupEntry.fromEntries(resources.entries)[0]
Resource.IconGroupEntry.replaceIconsForResource(
  resources.entries,
  group.id,
  group.lang,
  Data.IconFile.from(ico).icons.map((i) => i.data),
)
const ver = Resource.VersionInfo.fromEntries(resources.entries)[0]
ver.setFileVersion(version + '.0', 1033)
ver.setProductVersion(version + '.0', 1033)
ver.setStringValues(
  { lang: 1033, codepage: 1200 },
  {
    CompanyName: author,
    ProductName: productName,
    FileDescription: 'Mark Zero · Build with AI by Sahil',
    OriginalFilename: 'Mark Zero.exe',
    InternalName: productName,
    LegalCopyright: 'Copyright © 2026 Sahil Nehete',
  },
)
ver.outputToResourceEntries(resources.entries)
resources.outputResource(binary)
writeFileSync(exe, Buffer.from(binary.generate()))
await flipFuses(exe, {
  version: FuseVersion.V1,
  [fuse.RunAsNode]: false,
  [fuse.EnableNodeOptionsEnvironmentVariable]: false,
  [fuse.EnableNodeCliInspectArguments]: false,
  [fuse.OnlyLoadAppFromAsar]: true,
  [fuse.GrantFileProtocolExtraPrivileges]: false,
})

// The uninstaller removes just these files. Never recurse through user data.
const uninstall = [],
  directories = []
let size = 0
for (const file of readdirSync(win, { recursive: true })) {
  const stat = statSync(path.join(win, file)),
    item = '"$INSTDIR\\' + file.replaceAll('/', '\\') + '"'
  if (stat.isDirectory()) directories.unshift('RMDir ' + item)
  else {
    uninstall.push('Delete ' + item)
    size += stat.size
  }
}
writeFileSync(path.join(build, 'files.nsh'), [...uninstall, ...directories].join('\n') + '\n')
const output = path.resolve('out/Mark-Zero-' + version + '-Setup-x64.exe')
const arg = process.platform === 'win32' ? '/' : '-'
execFileSync(
  process.env.MAKENSIS || 'makensis',
  [
    arg + 'V3',
    arg + 'DBUILD=' + build,
    arg + 'DOUTPUT=' + output,
    arg + 'DVERSION=' + version,
    arg + 'DKB=' + Math.ceil(size / 1024),
    path.resolve('tools/installer.nsi'),
  ],
  { stdio: 'inherit' },
)
console.log('Windows installer:', output, '\nSHA-256:', sha(output))

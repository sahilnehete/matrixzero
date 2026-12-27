import { _electron as electron } from 'playwright'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'

const dir = await mkdtemp(path.join(os.tmpdir(), 'mark-zero-test-'))
const start = () =>
  electron.launch({
    executablePath: process.env.MARK_ELECTRON,
    args: ['.', ...(process.env.TEST_NO_SANDBOX ? ['--no-sandbox'] : [])],
    env: { ...process.env, XDG_CONFIG_HOME: dir, APPDATA: dir },
    timeout: 20000,
  })
const app = await start()
try {
  const page = await app.firstWindow()
  page.setDefaultTimeout(8000)
  page.on('pageerror', (e) => console.log('Page error', e.message))
  page.on('console', (m) => console.log(m.type(), m.text().slice(0, 200)))
  await page.waitForLoadState('domcontentloaded')
  console.log('Loaded', page.url(), (await page.locator('body').innerText()).slice(0, 130))
  assert.equal(await page.evaluate(() => typeof window.mark?.save), 'function')
  assert.equal(await page.evaluate(() => typeof window.require), 'undefined')
  assert.equal(await page.evaluate(() => typeof window.process), 'undefined')
  assert.equal(await app.evaluate(({ app }) => app.getPath('userData')), path.join(dir, 'Mark Zero'))
  await page.locator('.hero').waitFor()
  await page.getByRole('checkbox', { name: 'Complete Read a chapter' }).click()
  await page.fill('.ask input', 'Plan my day')
  await page.press('.ask input', 'Enter')
  await page.locator('.assistant .actions').waitFor({ timeout: 30000 })
  assert.match(await page.locator('.assistant').innerText(), /MiniLM · Offline/)
  assert.match(await page.locator('.assistant').innerText(), /3 open items/)
  const file = path.join(dir, 'test.json')
  await app.evaluate(({ dialog }, file) => {
    dialog.showSaveDialog = async () => ({ canceled: false, filePath: file })
  }, file)
  await page.locator('aside').getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('button', { name: 'Export JSON' }).click()
  await page.getByText('JSON exported').waitFor()
  assert.equal(JSON.parse(await readFile(file, 'utf8')).tasks.filter((t) => t.done).length, 1)
  console.log('Desktop export verified.')
  console.log('Desktop bridge, saved task and local AI OK.')
  // Opt in explicitly. Only the synthetic chat prompt goes to a running local model.
  const model = process.env.MARK_OLLAMA_MODEL
  if (model) {
    await page.getByRole('button', { name: 'Find models' }).click()
    await page.getByRole('combobox', { name: 'Local model' }).selectOption(model)
    await page.locator('aside').getByRole('button', { name: 'May', exact: true }).click()
    const mode = page.getByRole('combobox', { name: 'May mode' })
    assert.equal(await mode.inputValue(), '')
    await mode.selectOption(model)
    const input = page.getByRole('textbox', { name: 'Message May' })
    await input.fill('Suggest one simple way to prepare for a busy morning in a single sentence.')
    await input.press('Enter')
    const answer = page.locator('.assistant').nth(1)
    await answer.locator('p:not(.thinking)').waitFor({ timeout: 125000 })
    assert.equal(await answer.locator('small').innerText(), model + ' · Ollama')
    assert.equal(await answer.getByRole('button').count(), 0)
    const text = (await answer.locator('p').innerText()).trim()
    assert.ok(text.length > 0 && !text.includes('Couldn’t reach that model'))
    console.log('Local Ollama response received from', model, text.length, 'characters.')
    await mode.selectOption('')
    await input.fill('Remind me to water plants tomorrow at noon')
    await input.press('Enter')
    const draft = page.locator('.assistant').nth(2)
    await draft.getByRole('button', { name: 'Review draft' }).waitFor({ timeout: 30000 })
    assert.match(await draft.innerText(), /MiniLM · Offline/)
    console.log('Switched back to offline planning and verified draft review.')
  }
} finally {
  await app.close()
}
const reopened = await start()
try {
  const page = await reopened.firstWindow()
  await page.locator('.home-plan').waitFor({ timeout: 8000 })
  assert.equal(
    await page.getByRole('checkbox', { name: 'Complete Read a chapter' }).getAttribute('aria-checked'),
    'true',
  )
  assert.equal(await page.locator('.assistant').count(), 0)
  console.log('Desktop restart persistence OK.')
  console.log(
    'Verified workspace file',
    (await readdir(path.join(dir, 'Mark Zero'))).includes('workspace.mz'),
    (await readFile(path.join(dir, 'Mark Zero', 'workspace.mz'))).length,
    'bytes',
  )
} finally {
  await reopened.close()
}

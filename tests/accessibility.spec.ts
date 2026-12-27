import { test, expect } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'

test('automated accessibility checks on dashboard and task dialog', async ({ page }) => {
  await page.goto('/')
  await page.locator('.hero').waitFor()
  async function check() {
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    expect(result.violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])])).toEqual([])
  }
  await check()
  await page.getByRole('button', { name: 'Add task', exact: true }).click()
  await check()
  await page.keyboard.press('Escape')
  await page.locator('aside').getByRole('button', { name: 'Settings' }).click()
  await page.getByLabel('Appearance').selectOption('Dark')
  await page.locator('aside').getByRole('button', { name: 'Today' }).click()
  await check()
})

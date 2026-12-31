import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

const dataset = JSON.parse(
  readFileSync(new URL('../../examples/dataset.json', import.meta.url), 'utf8'),
)

for (const scenario of dataset.cases) {
  test(`daily-read browser — ${scenario.name}`, async ({ page }) => {
    await page.goto('/playground/')
    await page.fill('#input', JSON.stringify(scenario.input))
    await page.click('#run')

    const error = await page.locator('#error').textContent()
    expect(error).toBe('')

    const output = JSON.parse(await page.inputValue('#output'))
    // Compare every expected field, not only the headline classification.
    expect(output).toMatchObject(scenario.expected)
  })
}

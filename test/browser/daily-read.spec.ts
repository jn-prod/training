import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

// Test d'intégration navigateur : le moteur daily-read exécuté dans un vrai
// navigateur, via le playground servi en statique. Déterministe, gate de CI.
// Le volet « agent frais » est probabiliste : évaluation périodique, pas un gate.
const dataset = JSON.parse(readFileSync(new URL('../../examples/dataset.json', import.meta.url), 'utf8'))

for (const c of dataset.cases) {
  test(`daily-read navigateur — ${c.name}`, async ({ page }) => {
    await page.goto('/playground/')
    await page.fill('#input', JSON.stringify(c.input))
    await page.click('#run')
    const out = JSON.parse(await page.inputValue('#output'))
    expect(out.light).toBe(c.expected.light)
    expect(out.score).toBe(c.expected.score)
    expect(out.scoreProvenance).toBe(c.expected.scoreProvenance)
    expect(out.tsb).toBeCloseTo(c.expected.tsb, 6)
    expect(out.engineVersion).toBe(dataset.engineVersion)
  })
}

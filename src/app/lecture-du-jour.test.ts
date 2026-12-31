import { describe, it, expect } from 'vitest'
import { lectureDuJour } from './lecture-du-jour.js'
import type { TrainingInput } from '../ports/use-cases.js'
import type { Activity, JournalDay } from '../domain/types.js'

const dayMs = 86400000
const iso = (i: number) => new Date(Date.UTC(2026, 0, 1) + i * dayMs).toISOString().slice(0, 10)
const TODAY = iso(150)

const activities: Activity[] = []
for (let i = 0; i <= 150; i++)
  activities.push({ date: iso(i), sport: 'Run', movingTimeSec: 3600, avgHr: 160 }) // ~100 TSS/day

const journal: JournalDay[] = [
  { date: iso(148), intent: 'training', blessure: false, maladie: false, narrative: 'felt strong, long climb', markers: { sommeil: 4, recuperation: 4, lassitude: 4, humeur: 4, stress: 4, faim: 3, soif: 3 } },
  { date: iso(149), intent: 'training', blessure: false, maladie: false, narrative: 'a bit tired in the legs', markers: { sommeil: 3, recuperation: 3, lassitude: 3, humeur: 4, stress: 3, faim: 3, soif: 3 } },
  { date: TODAY, intent: 'training', blessure: false, maladie: false, narrative: 'short night, heavy legs, no pain', markers: { sommeil: 2, recuperation: 2, lassitude: 3, humeur: 3, stress: 3, faim: 3, soif: 3 } },
]

const input: TrainingInput = {
  format: '1.0',
  date: TODAY,
  profile: { maxHr: 190, thresholdHr: 160, faimNormal: 3, soifNormal: 3 },
  activities,
  journal,
  objectives: [],
}

describe('lectureDuJour', () => {
  it('produces a coherent DayReading from the normalized JSON input', () => {
    const r = lectureDuJour(input)
    expect(r.date).toBe(TODAY)
    expect(r.engineVersion).toBe('2.0.0-beta.2')
    expect(typeof r.ctl).toBe('number')
    expect(typeof r.atl).toBe('number')
    expect(typeof r.tsb).toBe('number')
    expect(r.dailyTss[TODAY]).toBeGreaterThan(0)
    expect(r.scoreContributions.sommeil).toBeDefined()
    // poor sleep/recovery pulls readiness down but not to a veto → amber, not green
    expect(r.score).toBeGreaterThan(0)
    expect(r.score).toBeLessThan(80)
    expect(r.light).toBe('amber')
    expect(r.recentNarrative.length).toBeGreaterThan(0)
    expect(r.recentNarrative.some((n) => n.includes(TODAY))).toBe(true)
    expect(r.tsbProvenance).toContain('computed:JN-hrTSS') // recomputed from raw HR
    expect(r.scoreProvenance).toBe('journal')
  })

  it('flags the score as a neutral default when the day has no journal entry', () => {
    const r = lectureDuJour({ ...input, journal: [] })
    expect(r.scoreProvenance).toBe('neutral-default (no journal entry)')
  })

  it('rejects malformed activity objects before calculation', () => {
    const bad = {
      ...input,
      activities: [{ date: TODAY, sport: 'Run', movingTimeSec: 3600, unexpected: true }],
    }
    expect(() => lectureDuJour(bad as unknown as TrainingInput)).toThrow(/not allowed/)
  })

  it('rejects an incomplete journal day instead of measuring it', () => {
    const bad = {
      ...input,
      journal: [{ ...journal[2], markers: { ...journal[2].markers, sommeil: 0 } }],
    }
    expect(() => lectureDuJour(bad)).toThrow(/sommeil/)
  })
})

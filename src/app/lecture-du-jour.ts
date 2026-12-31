import { DayReading, TrainingInput } from '../ports/use-cases.js'
import { computeTSS } from '../domain/tss.js'
import { computePMC } from '../domain/pmc.js'
import { computeSubjectiveScore } from '../domain/subjective.js'
import { readOfTheDaySkeleton } from '../domain/reading.js'
import { JournalDay, Markers } from '../domain/types.js'

export const ENGINE_VERSION = '2.0.0-beta.2'

const dayMs = 86400000
const RECENT_DAYS = 7
const MARKER_KEYS = ['sommeil', 'recuperation', 'lassitude', 'humeur', 'stress', 'faim', 'soif'] as const

const shift = (iso: string, days: number) =>
  new Date(new Date(iso + 'T00:00:00Z').getTime() + days * dayMs).toISOString().slice(0, 10)

const neutralMarkers: Markers = { sommeil: 3, recuperation: 3, lassitude: 3, humeur: 3, stress: 3, faim: 3, soif: 3 }

// Minimal runtime guard for the presented JSON (full schema:
// schemas/training-input.schema.json). An incomplete journal day is not a
// measured entry: the host completes it with the user or omits the day,
// which triggers the declared neutral score.
export function assertTrainingInput(input: TrainingInput): void {
  if (input.format !== '1.0') throw new Error(`unsupported format: ${String(input.format)}`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) throw new Error(`invalid date: ${input.date}`)
  const { maxHr, faimNormal, soifNormal } = input.profile
  if (!(maxHr > 0)) throw new Error('profile.maxHr must be > 0')
  for (const [name, v] of [['faimNormal', faimNormal], ['soifNormal', soifNormal]] as const)
    if (!Number.isInteger(v) || v < 1 || v > 5) throw new Error(`profile.${name} must be an integer 1-5`)
  for (const day of input.journal)
    for (const key of MARKER_KEYS) {
      const v = day.markers[key]
      if (!Number.isInteger(v) || v < 1 || v > 5)
        throw new Error(`journal ${day.date}: marker ${key} must be an integer 1-5`)
    }
}

// The competence: normalized JSON in, dated read out. Pure — no file, no
// network, no token, no stored state (contrat.md).
export function lectureDuJour(input: TrainingInput): DayReading {
  assertTrainingInput(input)
  const { date, profile, objectives, journal } = input
  const activities = input.activities.filter((a) => a.date <= date)

  const dailyTss: Record<string, number> = {}
  const provenances = new Set<string>()
  let tookIncompatible = false
  for (const a of activities) {
    const m = computeTSS(a, profile)
    dailyTss[a.date] = (dailyTss[a.date] ?? 0) + m.value
    if (m.provenance !== 'none') provenances.add(m.provenance)
    if (m.incompatible && m.provenance !== 'none') tookIncompatible = true
  }

  const { ctl, atl, tsb } = computePMC(dailyTss, date)

  const today: JournalDay | undefined = journal.find((d) => d.date === date)
  const markers = today?.markers ?? neutralMarkers
  const { score, lowestDrivers, contributions } = computeSubjectiveScore(markers, profile)
  // Provenance-first-class: a defaulted score must never pass for a measured one.
  const scoreProvenance = today ? 'journal' : 'neutral-default (no journal entry)'

  const inBuildBlock = objectives.some(
    (o) => o.kind === 'camp' && date >= o.startDate && date <= o.endDate,
  )

  const journalForRead: JournalDay = today ?? {
    date,
    intent: 'training',
    markers: neutralMarkers,
    blessure: false,
    maladie: false,
    narrative: '',
  }

  const skeleton = readOfTheDaySkeleton({ tsb, score, lowestDrivers, journal: journalForRead, inBuildBlock })

  const recentFrom = shift(date, -RECENT_DAYS)
  const recentNarrative = journal
    .filter((d) => d.date >= recentFrom && d.date <= date && d.narrative.length > 0)
    .map((d) => `${d.date}: ${d.narrative}`)

  const tsbProvenance = tookIncompatible
    ? `mixed — incompatible source taken (flagged): ${[...provenances].join(', ')}`
    : [...provenances].join(', ') || 'none'

  return {
    engineVersion: ENGINE_VERSION,
    date,
    dailyTss,
    ctl,
    atl,
    light: skeleton.light,
    tsb,
    tsbProvenance,
    score,
    scoreContributions: contributions,
    scoreProvenance,
    reason: skeleton.reason,
    vigilance: skeleton.vigilance,
    recentNarrative,
  }
}

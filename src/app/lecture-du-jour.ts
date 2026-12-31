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
const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const assertKeys = (
  value: Record<string, unknown>,
  allowed: string[],
  required: string[],
  label: string,
) => {
  for (const key of required)
    if (!Object.hasOwn(value, key)) throw new Error(`${label}.${key} is required`)
  for (const key of Object.keys(value))
    if (!allowed.includes(key)) throw new Error(`${label}.${key} is not allowed`)
}

const assertNumber = (value: unknown, label: string, minimum?: number, exclusive = false) => {
  if (typeof value !== 'number' || !Number.isFinite(value) ||
      (minimum !== undefined && (exclusive ? value <= minimum : value < minimum)))
    throw new Error(`${label} must be a finite number`)
}

const assertDate = (value: unknown, label: string) => {
  if (typeof value !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value) ||
      new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) !== value)
    throw new Error(`${label} must be a valid YYYY-MM-DD date`)
}

const SPORTS = ['Ride', 'Run', 'Trail', 'Hike', 'Swim', 'Strength', 'Stretch', 'Meditation', 'Yoga', 'Surf', 'SUP', 'Other']
const MARKERS = ['sommeil', 'recuperation', 'lassitude', 'humeur', 'stress', 'faim', 'soif'] as const

// Runtime validation mirrors schemas/training-input.schema.json. The engine is
// also called outside the HTTP adapter, so validation belongs at this boundary.
export function assertTrainingInput(input: TrainingInput): void {
  if (!isRecord(input)) throw new Error('input must be an object')
  assertKeys(input, ['format', 'date', 'profile', 'activities', 'journal', 'objectives'],
    ['format', 'date', 'profile', 'activities', 'journal', 'objectives'], 'input')
  if (input.format !== '1.0') throw new Error(`unsupported format: ${String(input.format)}`)
  assertDate(input.date, 'input.date')

  if (!isRecord(input.profile)) throw new Error('profile must be an object')
  const profile = input.profile
  assertKeys(profile, ['maxHr', 'thresholdHr', 'ftp', 'faimNormal', 'soifNormal'],
    ['maxHr', 'faimNormal', 'soifNormal'], 'profile')
  assertNumber(profile.maxHr, 'profile.maxHr', 0, true)
  for (const key of ['thresholdHr', 'ftp'])
    if (profile[key] !== undefined) assertNumber(profile[key], `profile.${key}`, 0, true)
  for (const key of ['faimNormal', 'soifNormal'])
    if (!Number.isInteger(profile[key]) || (profile[key] as number) < 1 || (profile[key] as number) > 5)
      throw new Error(`profile.${key} must be an integer 1-5`)

  if (!Array.isArray(input.activities)) throw new Error('activities must be an array')
  for (const [index, activity] of input.activities.entries()) {
    const label = `activities[${index}]`
    if (!isRecord(activity)) throw new Error(`${label} must be an object`)
    assertKeys(activity, ['date', 'sport', 'movingTimeSec', 'avgHr', 'power', 'np', 'rpe', 'providedTss'],
      ['date', 'sport', 'movingTimeSec'], label)
    assertDate(activity.date, `${label}.date`)
    if (typeof activity.sport !== 'string' || !SPORTS.includes(activity.sport))
      throw new Error(`${label}.sport is invalid`)
    assertNumber(activity.movingTimeSec, `${label}.movingTimeSec`, 0)
    for (const key of ['avgHr', 'power', 'np', 'rpe']) {
      if (activity[key] === undefined) continue
      const min = key === 'avgHr' ? 0 : key === 'rpe' ? 1 : 0
      const exclusive = key === 'avgHr'
      assertNumber(activity[key], `${label}.${key}`, min, exclusive)
      if (key === 'rpe' && (activity.rpe as number) > 10)
        throw new Error(`${label}.rpe must be between 1 and 10`)
    }
    if (activity.providedTss !== undefined) {
      if (!isRecord(activity.providedTss)) throw new Error(`${label}.providedTss must be an object`)
      const tss = activity.providedTss
      assertKeys(tss, ['value', 'provenance', 'incompatible'], ['value', 'provenance', 'incompatible'], `${label}.providedTss`)
      assertNumber(tss.value, `${label}.providedTss.value`)
      if (typeof tss.provenance !== 'string' || tss.provenance.length < 1)
        throw new Error(`${label}.providedTss.provenance must be a non-empty string`)
      if (typeof tss.incompatible !== 'boolean')
        throw new Error(`${label}.providedTss.incompatible must be a boolean`)
    }
  }

  if (!Array.isArray(input.journal)) throw new Error('journal must be an array')
  for (const [index, day] of input.journal.entries()) {
    const label = `journal[${index}]`
    if (!isRecord(day)) throw new Error(`${label} must be an object`)
    assertKeys(day, ['date', 'intent', 'markers', 'blessure', 'maladie', 'hrv', 'poulsRepos', 'poids', 'narrative'],
      ['date', 'intent', 'markers', 'blessure', 'maladie', 'narrative'], label)
    assertDate(day.date, `${label}.date`)
    if (!['training', 'competition', 'rest'].includes(String(day.intent)))
      throw new Error(`${label}.intent is invalid`)
    if (!isRecord(day.markers)) throw new Error(`${label}.markers must be an object`)
    assertKeys(day.markers, [...MARKERS], [...MARKERS], `${label}.markers`)
    for (const key of MARKERS) {
      const value = day.markers[key]
      if (!Number.isInteger(value) || (value as number) < 1 || (value as number) > 5)
        throw new Error(`${label}.markers.${key} must be an integer 1-5`)
    }
    if (typeof day.blessure !== 'boolean' || typeof day.maladie !== 'boolean')
      throw new Error(`${label}.blessure and maladie must be booleans`)
    if (typeof day.narrative !== 'string') throw new Error(`${label}.narrative must be a string`)
    for (const key of ['hrv', 'poulsRepos', 'poids'])
      if (day[key] !== undefined) assertNumber(day[key], `${label}.${key}`)
  }

  if (!Array.isArray(input.objectives)) throw new Error('objectives must be an array')
  for (const [index, objective] of input.objectives.entries()) {
    const label = `objectives[${index}]`
    if (!isRecord(objective)) throw new Error(`${label} must be an object`)
    assertKeys(objective, ['name', 'sport', 'startDate', 'endDate', 'kind'],
      ['name', 'sport', 'startDate', 'endDate', 'kind'], label)
    if (typeof objective.name !== 'string' || objective.name.length < 1)
      throw new Error(`${label}.name must be a non-empty string`)
    if (typeof objective.sport !== 'string' || !SPORTS.includes(objective.sport))
      throw new Error(`${label}.sport is invalid`)
    assertDate(objective.startDate, `${label}.startDate`)
    assertDate(objective.endDate, `${label}.endDate`)
    if (!['race', 'camp'].includes(String(objective.kind)))
      throw new Error(`${label}.kind is invalid`)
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

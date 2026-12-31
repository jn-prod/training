import { Light } from '../domain/reading.js'
import { Activity, AthleteProfile, JournalDay, Objective } from '../domain/types.js'

// Input contract (contrat.md, schemas/training-input.schema.json): one normalized
// JSON object presented by the host LLM, which connects to the user's declared
// sources and translates what it finds. The domain connects to nothing.
export interface TrainingInput {
  format: '1.0'
  date: string // YYYY-MM-DD, the day being read
  profile: AthleteProfile
  activities: Activity[] // normalized by the host, ideally ~200 days up to `date`
  journal: JournalDay[] // at minimum the 7 days before `date`, and `date` itself
  objectives: Objective[] // may be empty; a `camp` covering `date` = assumed load block
}

// Output contract: a dated read, proposed to the user's external memory and
// written by the host on the user's approval. The domain stores nothing.
export interface DayReading {
  engineVersion: string
  date: string
  dailyTss: Record<string, number>
  ctl: number
  atl: number
  light: Light
  tsb: number
  tsbProvenance: string
  score: number
  scoreContributions: Record<string, number>
  scoreProvenance: string
  reason: string
  vigilance: string
  recentNarrative: string[]
}

export type LectureDuJour = (input: TrainingInput) => DayReading

// Ensembles de reliques : les ensembles de tolérance répondent chacun à une corruption de boss.
import setData from '../relic-sets.json'

export interface ToleranceSet {
  id: string
  name: string // « Tolérance Écrasement »
  corruption: string // « Écrasement »
  three: string // bonus à 3 pièces
  five: string // bonus à 5 pièces
  bosses: string[] // identifiants des boss qui infligent cette corruption
}

export const TOLERANCE_SETS = (setData as unknown as { tolerance: ToleranceSet[] }).tolerance

// Ensembles de tolérance à monter contre un boss donné.
export const toleranceSetsForBoss = (bossId: string): ToleranceSet[] =>
  TOLERANCE_SETS.filter((s) => s.bosses.includes(bossId))

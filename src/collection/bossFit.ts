// Adéquation personnage ↔ boss, d'après les classements relevés sur les pages de boss (boss-fit.json).
import fitData from '../boss-fit.json'
import { SLUG_TO_NAME } from './catalog'

export type Importance = 'essential' | 'important' | 'bonus' | 'other'

export interface Fit {
  bossId: string
  criterion: string
  importance: Importance
  rank: number // 1 = meilleur palier du critère
  tier: string // « Meilleur palier », « Deuxième palier »…
  detail: string // « 100 % du temps », « adéquation 90 à 99 »…
}

interface FitFile {
  bosses: Record<
    string,
    {
      name: string
      criteria: {
        id: string
        title: string
        importance: string
        tiers: { rank: number; label: string; description: string; members: string[] }[]
      }[]
    }
  >
}

export const IMPORTANCE_LABEL: Record<Importance, string> = {
  essential: 'Essentiel',
  important: 'Important',
  bonus: 'Bonus',
  other: 'Autre',
}

const IMPORTANCE_ORDER: Importance[] = ['essential', 'important', 'bonus', 'other']

const FITS = new Map<string, Fit[]>()

for (const [bossId, boss] of Object.entries((fitData as unknown as FitFile).bosses)) {
  for (const criterion of boss.criteria) {
    const importance = (IMPORTANCE_ORDER as string[]).includes(criterion.importance)
      ? (criterion.importance as Importance)
      : 'other'
    for (const tier of criterion.tiers) {
      for (const slug of tier.members) {
        const name = SLUG_TO_NAME.get(slug)
        if (!name) continue // personnage absent de ta liste
        const list = FITS.get(name) ?? []
        list.push({
          bossId,
          criterion: criterion.title,
          importance,
          rank: tier.rank,
          tier: tier.label,
          detail: tier.description,
        })
        FITS.set(name, list)
      }
    }
  }
}

// Pour l'affichage : on ne garde que les deux meilleurs paliers de chaque critère,
// triés par importance puis par rang.
export function fitsFor(name: string): Fit[] {
  return (FITS.get(name) ?? [])
    .filter((f) => f.rank <= 2)
    .sort(
      (a, b) =>
        IMPORTANCE_ORDER.indexOf(a.importance) - IMPORTANCE_ORDER.indexOf(b.importance) || a.rank - b.rank,
    )
}

// « Conseillé » = dans les deux meilleurs paliers d'au moins un critère essentiel du boss.
export function recommendedBossIds(name: string): string[] {
  return [...new Set(fitsFor(name).filter((f) => f.importance === 'essential').map((f) => f.bossId))]
}

// Boss retenus pour un personnage : conseillés par le site + ajoutés à la main.
export function effectiveBossIds(name: string, manual: string[]): string[] {
  return [...new Set([...recommendedBossIds(name), ...manual])]
}

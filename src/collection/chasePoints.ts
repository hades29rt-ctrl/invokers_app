// Barème de la Poursuite : points rapportés par chaque objet remis (relevé sur les écrans du jeu).

export const BLASONS = [
  { cat: 1, points: 1 },
  { cat: 2, points: 10 },
  { cat: 3, points: 100 },
]

export const STARS = [
  { id: 'modernite', label: 'Étoile de modernité', points: 10 },
  { id: 'destin', label: 'Étoile du destin', points: 500 },
  { id: 'avenir', label: "Étoile de l'avenir", points: 1000 },
  { id: 'radiance', label: 'Étoile de radiance', points: 5000 },
  { id: 'divin', label: 'Étoile du divin', points: 10000 },
]

// Invocateurs : « elem » = feu, terre, vent et eau ; « ld » = lumière et obscurité (null = n'existe pas).
export const SUMMON_RARITIES = [
  { id: 'ordinaire', label: 'Ordinaire', elem: 10, ld: null },
  { id: 'chroma-ordinaire', label: 'Chroma ordinaire', elem: 20, ld: null },
  { id: 'recherchee', label: 'Recherchée', elem: 20, ld: 100 },
  { id: 'chroma-recherche', label: 'Chroma recherché', elem: 40, ld: 200 },
  { id: 'rare', label: 'Rare', elem: 1000, ld: 1500 },
  { id: 'chroma-rare', label: 'Chroma rare', elem: 2000, ld: 3000 },
  { id: 'epique', label: 'Épique', elem: 5000, ld: 10000 },
  { id: 'chroma-epique', label: 'Chroma épique', elem: 10000, ld: 20000 },
  { id: 'legendaire', label: 'Légendaire', elem: 10000, ld: 20000 },
  { id: 'chroma-legendaire', label: 'Chroma légendaire', elem: 20000, ld: 40000 },
] as const

export const SUMMON_GROUPS = [
  { id: 'elem', label: 'Feu, terre, vent, eau' },
  { id: 'ld', label: 'Lumière, obscurité' },
] as const

// Reliques : points par nombre d'étoiles et par rareté.
export const RELIC_RARITIES = [
  { id: 'ordinaire', label: 'Ordinaire' },
  { id: 'recherchee', label: 'Recherchée' },
  { id: 'rare', label: 'Rare' },
  { id: 'epique', label: 'Épique' },
  { id: 'legendaire', label: 'Légendaire' },
] as const
export const RELIC_POINTS: Record<number, number[]> = {
  3: [30, 30, 40, 50, 60],
  4: [40, 50, 60, 70, 100],
  5: [230, 250, 300, 400, 450],
  6: [800, 1300, 1900, 2100, 2500],
}

// Clés d'objets (stockées dans la sauvegarde).
export const blasonKey = (cat: number) => `blason:${cat}`
export const starKey = (id: string) => `etoile:${id}`
export const summonKey = (rarity: string, group: string) => `invocateur:${rarity}:${group}`
export const relicKey = (stars: number, rarity: string) => `relique:${stars}:${rarity}`
// Objets sans barème relevé (essences, accessoires, étincelles) : les points par objet sont indiqués par l'utilisateur.
export const FREE_KINDS = [
  { id: 'essence', label: 'Essence' },
  { id: 'accessoire', label: 'Accessoire' },
  { id: 'etincelle', label: 'Étincelle' },
] as const
export const freeKey = (kind: string, points: number) => `${kind}:${Math.max(0, Math.round(points) || 0)}`

export type ItemKind = 'blason' | 'etoile' | 'invocateur' | 'relique' | 'essence' | 'accessoire' | 'etincelle'
export const ALL_KINDS: ItemKind[] = ['blason', 'etoile', 'invocateur', 'relique', 'essence', 'accessoire', 'etincelle']

export interface ItemInfo {
  label: string
  points: number
}

// Libellé et points d'une clé ; undefined si la clé n'existe pas dans le barème.
export function itemInfo(key: string): ItemInfo | undefined {
  const [type, a, b] = key.split(':')
  if (type === 'blason') {
    const x = BLASONS.find((s) => String(s.cat) === a)
    return x && { label: `Blason, catégorie ${x.cat}`, points: x.points }
  }
  if (type === 'etoile') {
    const x = STARS.find((s) => s.id === a)
    return x && { label: x.label, points: x.points }
  }
  if (type === 'invocateur') {
    const r = SUMMON_RARITIES.find((s) => s.id === a)
    const g = SUMMON_GROUPS.find((s) => s.id === b)
    const pts = r && g ? r[g.id] : null
    return r && g && pts != null ? { label: `Invocateur ${r.label.toLowerCase()} (${g.label.toLowerCase()})`, points: pts } : undefined
  }
  const free = FREE_KINDS.find((f) => f.id === type)
  if (free) {
    const pts = Number(a)
    return Number.isFinite(pts) && pts >= 0 ? { label: pts > 0 ? `${free.label} (${pts} pt)` : `${free.label} (sans points)`, points: pts } : undefined
  }
  if (type === 'relique') {
    const idx = RELIC_RARITIES.findIndex((s) => s.id === b)
    const table = RELIC_POINTS[Number(a)]
    return idx >= 0 && table ? { label: `Relique ${a}★ ${RELIC_RARITIES[idx].label.toLowerCase()}`, points: table[idx] } : undefined
  }
  return undefined
}

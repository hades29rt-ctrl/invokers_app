// Reliques : huit emplacements d'équipement, plus cinq accessoires ouverts un par un par l'éveil.
// Données reprises des pages « Emplacements » et « Accessoires » du site (relic-slots.json).
import slotData from '../relic-slots.json'

export type MainSlot = 'casque' | 'plastron' | 'ceinture' | 'epauliere' | 'arme' | 'gant' | 'chaussures' | 'bouclier'
export type AccessorySlot = 'amulette' | 'boucles' | 'banniere' | 'talisman' | 'calice'
export type SlotId = MainSlot | AccessorySlot

type SlotStats = { main: string[]; subs: string[]; unlock?: number }

// Statistiques autorisées par emplacement : une principale, jusqu'à quatre sous-stats.
export const SLOT_STATS = (slotData as unknown as { slots: Partial<Record<SlotId, SlotStats>> }).slots
export const MAX_SUBS = 4

export const MAIN_SLOTS: { id: MainSlot; label: string }[] = [
  { id: 'casque', label: 'Casque' },
  { id: 'plastron', label: 'Plastron' },
  { id: 'ceinture', label: 'Ceinture' },
  { id: 'epauliere', label: 'Épaulière' },
  { id: 'arme', label: 'Arme' },
  { id: 'gant', label: 'Gant' },
  { id: 'chaussures', label: 'Chaussures' },
  { id: 'bouclier', label: 'Bouclier' },
]

// « unlock » = éveil minimum du personnage pour activer l'accessoire (0 = dès le départ).
export const ACCESSORY_SLOTS: { id: AccessorySlot; label: string; unlock: number }[] = [
  { id: 'amulette', label: 'Amulette' },
  { id: 'boucles', label: "Boucles d'oreille" },
  { id: 'banniere', label: 'Bannière' },
  { id: 'talisman', label: 'Talisman' },
  { id: 'calice', label: 'Calice' },
].map((s) => ({ ...s, id: s.id as AccessorySlot, unlock: SLOT_STATS[s.id as AccessorySlot]?.unlock ?? 0 }))

export const SLOT_IDS: SlotId[] = [...MAIN_SLOTS.map((s) => s.id), ...ACCESSORY_SLOTS.map((s) => s.id)]

// Du vert (recherché) au mythique, en passant par l'orange (légendaire) : le gris (ordinaire) n'est pas utilisé.
export type RelicRarity = 'recherche' | 'rare' | 'epique' | 'legendaire' | 'mythique'
export const RELIC_RARITIES: RelicRarity[] = ['recherche', 'rare', 'epique', 'legendaire', 'mythique']
export const RELIC_RARITY_LABEL: Record<RelicRarity, string> = {
  recherche: 'Recherché',
  rare: 'Rare',
  epique: 'Épique',
  legendaire: 'Légendaire',
  mythique: 'Mythique',
}

export const MAX_RELIC_STARS = 6
export const MAX_RELIC_LEVEL = 20 // niveau d'amélioration : +0 à +20

export interface Relic {
  stars: number // 1 à 6
  rarity: RelicRarity
  level: number // 0 à 20
  main?: string // statistique principale
  subs?: string[] // sous-statistiques (4 au maximum)
}

export type Relics = Partial<Record<SlotId, Relic>>

export const isAccessory = (slot: SlotId): slot is AccessorySlot => ACCESSORY_SLOTS.some((s) => s.id === slot)

// Un accessoire est actif quand l'éveil du personnage atteint le seuil de l'emplacement.
export function isSlotActive(slot: SlotId, awakening: number): boolean {
  const acc = ACCESSORY_SLOTS.find((s) => s.id === slot)
  return acc ? awakening >= acc.unlock : true
}

// Accessoires : la rareté donne des sous-stats de départ (recherché 1, rare 2, épique 3, légendaire et mythique 4),
// et la pièce en gagne une de plus aux niveaux 5, 10, 15 et 20.
const START_SUBS: Record<RelicRarity, number> = { recherche: 1, rare: 2, epique: 3, legendaire: 4, mythique: 4 }
export function accessorySubsAllowed(rarity: RelicRarity, level: number): number {
  return Math.min(MAX_SUBS, START_SUBS[rarity] + Math.floor(level / 5))
}

// Anciens noms d'emplacements et de raretés des versions précédentes.
const LEGACY_SLOT: Record<string, SlotId> = { collier: 'amulette', boucle: 'boucles' }
const LEGACY_RARITY: Record<string, RelicRarity> = { peucommun: 'recherche', ordinaire: 'recherche' }

// Garde uniquement des emplacements connus et des valeurs valides.
export function cleanRelics(value: unknown): Relics {
  const out: Relics = {}
  if (!value || typeof value !== 'object') return out
  for (const [rawSlot, raw] of Object.entries(value as Record<string, unknown>)) {
    const slot = (LEGACY_SLOT[rawSlot] ?? rawSlot) as SlotId
    if (!(SLOT_IDS as string[]).includes(slot) || !raw || typeof raw !== 'object') continue
    const r = raw as Partial<Relic>
    const stars = Math.round(Number(r.stars))
    if (!(stars >= 1)) continue
    const level = Math.round(Number(r.level))
    const allowed = SLOT_STATS[slot]
    const main = typeof r.main === 'string' && allowed?.main.includes(r.main) ? r.main : undefined
    const subs = Array.isArray(r.subs)
      ? [...new Set(r.subs.filter((s): s is string => typeof s === 'string' && !!allowed?.subs.includes(s)))].slice(0, MAX_SUBS)
      : []
    const rarityRaw = String(r.rarity)
    const rarity = RELIC_RARITIES.includes(rarityRaw as RelicRarity)
      ? (rarityRaw as RelicRarity)
      : (LEGACY_RARITY[rarityRaw] ?? 'recherche')
    out[slot] = {
      stars: Math.min(MAX_RELIC_STARS, stars),
      rarity,
      level: Number.isFinite(level) ? Math.min(MAX_RELIC_LEVEL, Math.max(0, level)) : 0,
      ...(main ? { main } : {}),
      ...(subs.length > 0 ? { subs } : {}),
    }
  }
  return out
}

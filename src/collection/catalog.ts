// Catalogue des personnages et liste des boss, construits à partir de bosses.json.
// ⚠️ Adapte uniquement la ligne d'import ci-dessous si ton bosses.json
// n'est pas dans le dossier src/ (chemin relatif à ce fichier).
import bossesData from '../bosses.json'
import infoData from '../invokers-info.json'
import extraData from '../extra-characters.json'
import tierListData from '../boss-tierlists.json'

export type Rarity = 'legendaire' | 'epique' | 'rare' | 'peucommun' | 'commun'
export type Element = 'feu' | 'terre' | 'eau' | 'vent' | 'lumiere' | 'obscurite'

export type Role = 'tank' | 'melee' | 'ranged' | 'support'

export interface Character {
  name: string
  element: Element
  rarity: Rarity
  role?: Role
  faction?: string
  exclusive?: boolean // exclusif du marché : marque permanente « Exclu »
}

export interface Boss {
  id: string
  name: string
  categoryId: string
  categoryLabel: string
}

export interface BossGroup {
  id: string
  label: string
  bosses: Boss[]
}

interface BossesFile {
  categories: {
    id: string
    label: string
    bosses: {
      id: string
      name: string
      ranked?: boolean
      characters: { name: string; element: string; rarity: string }[]
    }[]
  }[]
}

export const RARITIES: Rarity[] = ['legendaire', 'epique', 'rare', 'peucommun', 'commun']
export const ELEMENTS: Element[] = ['feu', 'terre', 'eau', 'vent', 'lumiere', 'obscurite']

export const RARITY_LABEL: Record<Rarity, string> = {
  legendaire: 'Légendaire',
  epique: 'Épique',
  rare: 'Rare',
  peucommun: 'Peu commun',
  commun: 'Commun',
}

export const ROLES: Role[] = ['tank', 'melee', 'ranged', 'support']

export const ROLE_LABEL: Record<Role, string> = {
  tank: 'Tank',
  melee: 'Attaquant de mêlée',
  ranged: 'Attaquant à distance',
  support: 'Soutien',
}

export const ROLE_SHORT: Record<Role, string> = {
  tank: 'Tank',
  melee: 'Mêlée',
  ranged: 'Distance',
  support: 'Soutien',
}

// Noms français des factions (les accessoires ne s'équipent que sur leur faction).
export const FACTION_LABEL: Record<string, string> = {
  beastbloods: 'Feralins',
  cambion: 'Cambions',
  eldrin: 'Eldrins',
  freeborn: 'Librelances',
  ironbands: 'Marchefers',
  lightseekers: 'Clairgardes',
  magi: 'Mages',
  nocturna: 'Nocturnes',
  stonehearts: 'Forgepierres',
}

export const ELEMENT_LABEL: Record<Element, string> = {
  feu: 'Feu',
  terre: 'Terre',
  eau: 'Eau',
  vent: 'Vent',
  lumiere: 'Lumière',
  obscurite: 'Obscurité',
}

const isRarity = (v: string): v is Rarity => (RARITIES as string[]).includes(v)
const isElement = (v: string): v is Element => (ELEMENTS as string[]).includes(v)

const file = bossesData as unknown as BossesFile
const info = (infoData as unknown as { characters: Record<string, { class?: string; slug?: string; faction?: string }> }).characters

// Personnages ajoutés dans extra-characters.json (fusionnés avec ceux de bosses.json).
interface ExtraCharacter {
  name: string
  element: string
  rarity: string
  class?: string
  slug?: string
  image?: string
  faction?: string
  ranks?: Record<string, number> // rang imposé par boss (prioritaire)
  tiers?: Record<string, string> // note par boss (SS, S, A…), convertie en rang via « tierRanks »
}
const tierRanks = (extraData as unknown as { tierRanks?: Record<string, number> }).tierRanks ?? {}
const EXCLUSIVES = new Set<string>((extraData as unknown as { exclusives?: string[] }).exclusives ?? [])
const extras = ((extraData as unknown as { characters?: ExtraCharacter[] }).characters ?? []).flatMap((c) =>
  isRarity(c.rarity) && isElement(c.element) ? [{ ...c, rarity: c.rarity, element: c.element }] : [],
)
const isRole = (v: unknown): v is Role => typeof v === 'string' && (ROLES as string[]).includes(v)

// Correspondances identifiant du site -> nom du personnage.
export const SLUG_TO_NAME = new Map<string, string>()
for (const [name, v] of Object.entries(info)) if (v.slug) SLUG_TO_NAME.set(v.slug, name)
for (const x of extras) if (x.slug) SLUG_TO_NAME.set(x.slug, x.name)

// Tier lists du site (boss de clan non classés dans l'Excel) : palier et score de chaque personnage.
interface TierEntry {
  slug: string
  tier: string | null
  score: number | null
}
const tierLists = (tierListData as unknown as { bosses?: Record<string, { entries: TierEntry[] }> }).bosses ?? {}

function buildCatalog(): Character[] {
  const seen = new Map<string, Character>()

  for (const category of file.categories) {
    for (const boss of category.bosses) {
      for (const c of boss.characters) {
        if (seen.has(c.name)) continue
        if (!isRarity(c.rarity) || !isElement(c.element)) continue
        const role = info[c.name]?.class
        seen.set(c.name, {
          name: c.name,
          element: c.element,
          rarity: c.rarity,
          role: isRole(role) ? role : undefined,
          faction: info[c.name]?.faction || undefined,
          exclusive: EXCLUSIVES.has(c.name) || undefined,
        })
      }
    }
  }

  for (const x of extras) {
    if (seen.has(x.name)) continue
    seen.set(x.name, {
      name: x.name,
      element: x.element,
      rarity: x.rarity,
      role: isRole(x.class) ? x.class : undefined,
      faction: x.faction || undefined,
      exclusive: EXCLUSIVES.has(x.name) || undefined,
    })
  }

  // Légendaires d'abord, puis épiques, puis rares ; ordre alphabétique dans chaque groupe.
  return [...seen.values()].sort(
    (a, b) =>
      RARITIES.indexOf(a.rarity) - RARITIES.indexOf(b.rarity) ||
      a.name.localeCompare(b.name, 'fr'),
  )
}

export const CATALOG: Character[] = buildCatalog()

// Boss regroupés par catégorie (équipement, classe, titan, essence, clan…).
export const BOSS_GROUPS: BossGroup[] = file.categories.map((cat) => ({
  id: cat.id,
  label: cat.label,
  bosses: cat.bosses.map((b) => ({
    id: b.id,
    name: b.name,
    categoryId: cat.id,
    categoryLabel: cat.label,
  })),
}))

// Classement par boss (ton Excel) : ordre des personnages, du meilleur au moins bon.
// Les boss marqués « ranked: false » (clan) ne sont pas classés : l'ordre n'a pas de sens.
export const BOSS_RANKING: Record<string, string[]> = {}
export const BOSS_IS_RANKED: Record<string, boolean> = {}
// D'où vient le classement d'un boss : de ton Excel, ou de la tier list du site.
export const BOSS_RANK_SOURCE: Record<string, 'excel' | 'site'> = {}
export const BOSS_TIER_OF: Record<string, Map<string, { tier: string; score: number | null }>> = {}
for (const cat of file.categories) {
  for (const boss of cat.bosses) {
    const list = boss.ranked === false ? tierLists[boss.id]?.entries : undefined
    if (list) {
      // Boss non classé dans l'Excel : classement issu de la tier list du site, score décroissant.
      const ordered = [...list].sort((a, b) => (b.score ?? -1) - (a.score ?? -1))
      const ranked: string[] = []
      const tiers = new Map<string, { tier: string; score: number | null }>()
      for (const e of ordered) {
        const n = SLUG_TO_NAME.get(e.slug)
        if (n && !tiers.has(n)) {
          ranked.push(n)
          tiers.set(n, { tier: e.tier ?? '', score: e.score })
        }
      }
      // Personnages absents de la tier list : en fin de classement.
      const rest = [...boss.characters.map((c) => c.name), ...extras.map((x) => x.name)]
      for (const n of rest) if (!tiers.has(n) && !ranked.includes(n)) ranked.push(n)
      BOSS_RANKING[boss.id] = ranked
      BOSS_IS_RANKED[boss.id] = true
      BOSS_RANK_SOURCE[boss.id] = 'site'
      BOSS_TIER_OF[boss.id] = tiers
      continue
    }
    BOSS_RANK_SOURCE[boss.id] = 'excel'
    const names = boss.characters.map((c) => c.name)
    // Personnages de extra-characters.json : au rang demandé (« ranks » ou note « tiers »), sinon en fin de classement.
    // Les boss non classés n'ont pas d'ordre : les nouveaux personnages sont simplement ajoutés à la fin.
    const pending = extras
      .filter((x) => !names.includes(x.name))
      .map((x, order) => ({
        x,
        order,
        wanted: boss.ranked === false ? undefined : (x.ranks?.[boss.id] ?? tierRanks[x.tiers?.[boss.id] ?? '']),
      }))
    const placed = pending
      .filter((p) => p.wanted !== undefined && p.wanted >= 1)
      .sort((a, b) => (a.wanted as number) - (b.wanted as number) || a.order - b.order)
    const sameRank = new Map<number, number>()
    for (const p of placed) {
      const w = p.wanted as number
      const k = sameRank.get(w) ?? 0 // à rang égal, l'ordre du fichier est conservé
      sameRank.set(w, k + 1)
      names.splice(Math.min(w - 1 + k, names.length), 0, p.x.name)
    }
    for (const p of pending) if (!placed.includes(p)) names.push(p.x.name)
    BOSS_RANKING[boss.id] = names
    BOSS_IS_RANKED[boss.id] = boss.ranked !== false
  }
}

export const EXTRA_IMAGES: Record<string, string> = Object.fromEntries(
  extras.filter((x) => x.image).map((x) => [x.name, x.image as string]),
)

export const BOSSES: Boss[] = BOSS_GROUPS.flatMap((g) => g.bosses)
export const BOSS_BY_ID = new Map<string, Boss>(BOSSES.map((b) => [b.id, b]))

const RANK_BY_BOSS: Record<string, Map<string, number>> = {}
for (const [id, names] of Object.entries(BOSS_RANKING)) {
  RANK_BY_BOSS[id] = new Map(names.map((n, i) => [n, i + 1] as [string, number]))
}

// Rang (1 = meilleur) d'un personnage dans le classement d'un boss ; undefined si le boss n'est pas classé.
export function rankOf(bossId: string, name: string): number | undefined {
  return BOSS_IS_RANKED[bossId] ? RANK_BY_BOSS[bossId]?.get(name) : undefined
}

// Boss pour lesquels le personnage est dans le top N du classement Excel.
export function excelBossIds(name: string, topN: number): string[] {
  return BOSSES.filter((b) => {
    const r = rankOf(b.id, name)
    return r !== undefined && r <= topN
  }).map((b) => b.id)
}

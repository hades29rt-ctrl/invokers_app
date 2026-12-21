import type { Character, Element, Rarity, Role } from './catalog'
import type { Entry } from './useCollection'

export type Status = 'all' | 'owned' | 'missing'

// Filtres communs aux pages Héros et Boss. Une liste vide = « Tout » (aucun filtre sur ce critère).
export interface Filters {
  search: string
  rarities: Rarity[]
  elements: Element[]
  roles: Role[]
  status: Status
}

export const NO_FILTERS: Filters = { search: '', rarities: [], elements: [], roles: [], status: 'all' }

export const normalize = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function hasActiveFilters(f: Filters): boolean {
  return (
    f.search.trim() !== '' ||
    f.rarities.length > 0 ||
    f.elements.length > 0 ||
    f.roles.length > 0 ||
    f.status !== 'all'
  )
}

// Un personnage passe si, pour chaque critère, il correspond à au moins une des valeurs choisies.
export function matches(c: Character, e: Entry, f: Filters): boolean {
  if (f.rarities.length > 0 && !f.rarities.includes(c.rarity)) return false
  if (f.elements.length > 0 && !f.elements.includes(c.element)) return false
  if (f.roles.length > 0 && (!c.role || !f.roles.includes(c.role))) return false
  if (f.status === 'owned' && !e.owned) return false
  if (f.status === 'missing' && e.owned) return false
  const q = normalize(f.search.trim())
  return q === '' || normalize(c.name).includes(q)
}

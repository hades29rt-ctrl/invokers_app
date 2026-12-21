import { useCallback, useEffect, useState } from 'react'
import { BOSS_BY_ID, CATALOG, excelBossIds } from './catalog'
import { cleanRelics, type Relics } from './relics'

export const MAX_STARS = 6
export const MAX_LEVEL = 60 // niveau maximum d'un personnage (le compte joueur monte à 100)
// Éveil : indépendant des étoiles, mais jamais supérieur au nombre d'étoiles du personnage.
export const MAX_AWAKENING = 6

export interface Entry {
  owned: boolean
  stars: number
  level: number
  awakening: number
  // Identifiants des boss pour lesquels ce personnage a une spécificité (plusieurs possibles).
  bosses: string[]
  // false : les boss viennent du classement Excel ; true : liste choisie à la main.
  bossesEdited: boolean
  // Reliques portées par ce personnage, par emplacement.
  relics: Relics
}

export type CollectionState = Record<string, Entry>

const STORAGE_KEY = 'invokers.collection.v1'
const SETTINGS_KEY = 'invokers.settings.v1'
// Seuil du classement Excel : un personnage est retenu pour un boss s'il est dans le top N.
export const AUTO_TOP_CHOICES = [10, 20, 30, 50, 100]
export const DEFAULT_TOP = 20
const KNOWN_NAMES = new Set(CATALOG.map((c) => c.name))

function clamp(value: unknown, min: number, max: number): number {
  const n = Math.round(Number(value))
  if (!Number.isFinite(n)) return min
  return Math.min(max, Math.max(min, n))
}

// Garde uniquement des boss connus, sans doublon.
function cleanBosses(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const ids = value.filter((v): v is string => typeof v === 'string' && BOSS_BY_ID.has(v))
  return [...new Set(ids)]
}

// Ne garde que les personnages connus et force des valeurs valides.
function sanitize(raw: unknown): CollectionState {
  const out: CollectionState = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [name, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!KNOWN_NAMES.has(name) || !value || typeof value !== 'object') continue
    const e = value as Partial<Entry>
    const stars = clamp(e.stars, 0, MAX_STARS)
    const bosses = cleanBosses(e.bosses)
    out[name] = {
      owned: e.owned === true,
      stars,
      level: clamp(e.level, 0, MAX_LEVEL),
      // Les anciennes sauvegardes sans éveil donnent 0 ; l'éveil ne dépasse jamais les étoiles.
      awakening: Math.min(clamp(e.awakening, 0, MAX_AWAKENING), stars),
      bosses,
      // Anciennes sauvegardes : une liste non vide veut dire que les boss ont été cochés à la main.
      bossesEdited: e.bossesEdited === true || (e.bossesEdited === undefined && bosses.length > 0),
      relics: cleanRelics(e.relics),
    }
  }
  return out
}

function load(): CollectionState {
  try {
    const text = localStorage.getItem(STORAGE_KEY)
    return text ? sanitize(JSON.parse(text)) : {}
  } catch {
    return {}
  }
}

function loadTopN(): number {
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as { topN?: unknown }
    return AUTO_TOP_CHOICES.includes(Number(raw.topN)) ? Number(raw.topN) : DEFAULT_TOP
  } catch {
    return DEFAULT_TOP
  }
}

export interface ImportResult {
  ok: boolean
  count: number
  error?: string
}

export function useCollection() {
  const [state, setState] = useState<CollectionState>(load)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Stockage indisponible ou plein : la collection reste en mémoire pour la session.
    }
  }, [state])

  const update = useCallback((name: string, patch: Partial<Entry>) => {
    setState((prev) => {
      const cur = prev[name] ?? { owned: false, stars: 0, level: 0, awakening: 0, bosses: [], bossesEdited: false, relics: {} }
      const merged = { ...cur, ...patch }
      const stars = clamp(merged.stars, 0, MAX_STARS)
      const level = clamp(merged.level, 0, MAX_LEVEL)
      // Si on baisse les étoiles, l'éveil descend avec elles.
      const awakening = Math.min(clamp(merged.awakening, 0, MAX_AWAKENING), stars)
      const bosses = cleanBosses(merged.bosses)
      // Renseigner des étoiles, un niveau ou un éveil marque le personnage comme possédé.
      const owned = patch.owned ?? (cur.owned || stars > 0 || level > 0 || awakening > 0)
      // Cocher ou décocher un boss à la main fige la liste ; « bossesEdited: false » revient au classement.
      const bossesEdited = patch.bossesEdited ?? (patch.bosses !== undefined ? true : cur.bossesEdited)
      const relics = cleanRelics(merged.relics)
      return { ...prev, [name]: { owned, stars, level, awakening, bosses, bossesEdited, relics } }
    })
  }, [])

  const exportJson = useCallback((): string => {
    return JSON.stringify(
      { version: 1, exportedAt: new Date().toISOString(), characters: state },
      null,
      2,
    )
  }, [state])

  // Remplace la collection actuelle par celle du fichier.
  const importJson = useCallback((text: string): ImportResult => {
    try {
      const parsed: unknown = JSON.parse(text)
      const source =
        parsed && typeof parsed === 'object' && 'characters' in parsed
          ? (parsed as { characters: unknown }).characters
          : parsed
      const next = sanitize(source)
      const count = Object.keys(next).length
      if (count === 0) {
        return { ok: false, count: 0, error: 'Aucun personnage reconnu dans ce fichier.' }
      }
      setState(next)
      return { ok: true, count }
    } catch {
      return { ok: false, count: 0, error: "Ce fichier n'est pas un JSON valide." }
    }
  }, [])

  const reset = useCallback(() => setState({}), [])

  const [topN, setTopNState] = useState<number>(loadTopN)
  const setTopN = useCallback((n: number) => {
    setTopNState(n)
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ topN: n }))
    } catch {
      // Réglage non enregistré : il reste valable pour la session.
    }
  }, [])

  // Boss d'un personnage : ceux du classement Excel (top N), sauf s'ils ont été choisis à la main.
  const tagsFor = useCallback(
    (name: string): string[] => {
      const e = state[name]
      return e?.bossesEdited ? e.bosses : excelBossIds(name, topN)
    },
    [state, topN],
  )

  return { state, update, exportJson, importJson, reset, topN, setTopN, tagsFor }
}

export type Collection = ReturnType<typeof useCollection>

// Événement « Poursuite » : suivi des runs par donjon, taux de drop observé et runs restants pour atteindre l'objectif.
import { useCallback, useEffect, useState } from 'react'
import { ALL_KINDS, itemInfo, type ItemKind } from './chasePoints'
import { tournamentOfDungeon } from './tournaments'

export interface Dungeon {
  id: string
  name: string
  runs: number // runs effectués
  drops: number // runs qui ont donné des points
  points: number // points obtenus au total
  items: Record<string, number> // objets obtenus (clés du barème) et leur quantité
  kinds?: ItemKind[] // types d'objets que ce donjon peut donner (tous si absent)
  tournament?: string // tournoi alimenté par les runs de ce donjon
  rate?: number // taux de drop annoncé, en %
  perDrop?: number // points annoncés par drop
}

interface RunLog {
  dungeonId: string
  points: number
  items?: Record<string, number>
  tournament?: string
}

// Ne garde que les objets connus du barème, avec des quantités valides.
function cleanItems(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const n = Math.round(Number(v))
    if (itemInfo(k) && n >= 1) out[k] = Math.min(1e6, n)
  }
  return out
}

interface Stored {
  event: string
  target: number // points à atteindre
  current: number // points actuels (modifiables pour se recaler sur le jeu)
  dungeons: Dungeon[]
  history: RunLog[] // pour pouvoir annuler le dernier run
  tournaments: Record<string, number> // points de chaque tournoi
}

const KEY = 'invokers.chase.v1'
const EMPTY: Stored = { event: '', target: 1000, current: 0, dungeons: [], history: [], tournaments: {} }
const MAX_HISTORY = 300
// Donjons de l'événement : chacun ne donne qu'un seul type d'objet.
export const EVENT_DUNGEONS: { name: string; kinds: ItemKind[] }[] = [
  { name: 'Aktar', kinds: ['relique'] },
  { name: 'Ulgorim', kinds: ['relique'] },
  { name: 'Sakiel', kinds: ['relique'] },
  { name: 'Yskara', kinds: ['blason'] },
  { name: 'Hyxxis', kinds: ['blason'] },
  { name: 'Galvos', kinds: ['blason'] },
  { name: 'Koltmos', kinds: ['blason'] },
  { name: 'Pentiax', kinds: ['etincelle'] },
  { name: 'Sorgott', kinds: ['accessoire'] },
  { name: 'Omnissi astral', kinds: ['essence'] },
  { name: 'Omnissi de la terre', kinds: ['essence'] },
  { name: 'Omnissi du feu', kinds: ['essence'] },
  { name: "Omnissi de l'eau", kinds: ['essence'] },
  { name: 'Omnissi de lumière', kinds: ['essence'] },
  { name: "Omnissi de l'obscurité", kinds: ['essence'] },
  { name: 'Omnissi du vent', kinds: ['essence'] },
]

export const MIN_RUNS = 10 // en dessous, les statistiques observées sont jugées trop fragiles

const int = (v: unknown, min = 0, max = 1e9) => {
  const n = Math.round(Number(v))
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min
}
const optNum = (v: unknown, max: number) => {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? Math.min(max, n) : undefined
}

function sanitize(raw: unknown): Stored {
  if (!raw || typeof raw !== 'object') return { ...EMPTY }
  const r = raw as Partial<Record<keyof Stored, unknown>>
  const dungeons: Dungeon[] = []
  if (Array.isArray(r.dungeons)) {
    for (const d of r.dungeons as Record<string, unknown>[]) {
      if (!d || typeof d.id !== 'string' || typeof d.name !== 'string') continue
      const runs = int(d.runs)
      dungeons.push({
        id: d.id,
        name: d.name.slice(0, 40),
        runs,
        drops: Math.min(runs, int(d.drops)),
        points: int(d.points),
        items: cleanItems(d.items),
        kinds: Array.isArray(d.kinds) ? (d.kinds as ItemKind[]).filter((k) => ALL_KINDS.includes(k)) : undefined,
        tournament: typeof d.tournament === 'string' ? d.tournament : undefined,
        rate: optNum(d.rate, 100),
        perDrop: optNum(d.perDrop, 100000),
      })
    }
  }
  const history: RunLog[] = []
  if (Array.isArray(r.history)) {
    for (const h of r.history as Record<string, unknown>[]) {
      if (h && typeof h.dungeonId === 'string')
        history.push({ dungeonId: h.dungeonId, points: int(h.points), items: cleanItems(h.items), tournament: typeof h.tournament === 'string' ? h.tournament : undefined })
    }
  }
  return {
    event: typeof r.event === 'string' ? r.event.slice(0, 60) : '',
    target: int(r.target, 0, 1e7) || EMPTY.target,
    current: int(r.current, 0, 1e7),
    dungeons,
    history: history.slice(-MAX_HISTORY),
    tournaments: (() => {
      const t: Record<string, number> = {}
      if (r.tournaments && typeof r.tournaments === 'object') {
        for (const [k, v] of Object.entries(r.tournaments as Record<string, unknown>)) t[k] = int(v, 0, 1e9)
      }
      return t
    })(),
  }
}

function load(): Stored {
  try {
    const text = localStorage.getItem(KEY)
    return text ? sanitize(JSON.parse(text)) : { ...EMPTY }
  } catch {
    return { ...EMPTY }
  }
}

function persist(s: Stored) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    // stockage indisponible : les données restent en mémoire pour la session
  }
}

export interface DungeonStats {
  dropRate?: number // % de runs qui donnent des points
  perRun?: number // points moyens par run
  perDrop?: number // points moyens par drop
  estimate?: number // points par run retenus pour l'estimation
  source?: 'observé' | 'annoncé' | 'peu de données'
  runsLeft?: number
}

export function dungeonStats(d: Dungeon, remaining: number): DungeonStats {
  const dropRate = d.runs > 0 ? (d.drops / d.runs) * 100 : undefined
  const perRun = d.runs > 0 ? d.points / d.runs : undefined
  const perDrop = d.drops > 0 ? d.points / d.drops : undefined
  const announced = d.rate !== undefined && d.perDrop !== undefined ? (d.rate / 100) * d.perDrop : undefined
  let estimate: number | undefined
  let source: DungeonStats['source']
  if (perRun !== undefined && d.runs >= MIN_RUNS) {
    estimate = perRun
    source = 'observé'
  } else if (announced !== undefined) {
    estimate = announced
    source = 'annoncé'
  } else if (perRun !== undefined) {
    estimate = perRun
    source = 'peu de données'
  }
  const runsLeft = estimate && estimate > 0 ? Math.ceil(Math.max(0, remaining) / estimate) : undefined
  return { dropRate, perRun, perDrop, estimate, source, runsLeft }
}

export function useChase() {
  const [stored, setStored] = useState<Stored>(load)

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY || e.key === null) setStored(load())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const update = useCallback((fn: (prev: Stored) => Stored) => {
    setStored((prev) => {
      const next = fn(prev)
      persist(next)
      return next
    })
  }, [])

  const setEvent = useCallback((event: string) => update((p) => ({ ...p, event: event.slice(0, 60) })), [update])
  const setTarget = useCallback((n: number) => update((p) => ({ ...p, target: int(n, 1, 1e7) })), [update])
  const setTournament = useCallback(
    (id: string, points: number) => update((p) => ({ ...p, tournaments: { ...p.tournaments, [id]: int(points, 0, 1e9) } })),
    [update],
  )
  const setCurrent = useCallback((n: number) => update((p) => ({ ...p, current: int(n, 0, 1e7) })), [update])

  const addDungeon = useCallback(
    (name: string) =>
      update((p) => ({
        ...p,
        dungeons: [
          ...p.dungeons,
          { id: `d-${Date.now().toString(36)}-${p.dungeons.length}`, name: name.trim().slice(0, 40) || 'Donjon', runs: 0, drops: 0, points: 0, items: {} },
        ],
      })),
    [update],
  )
  // Ajoute les donjons de l'événement qui ne sont pas déjà dans la liste.
  const addEventDungeons = useCallback(
    () =>
      update((p) => {
        const have = new Set(p.dungeons.map((d) => d.name))
        const added = EVENT_DUNGEONS.filter((e) => !have.has(e.name)).map((e, i) => ({
          id: `d-${Date.now().toString(36)}-e${i}`,
          name: e.name,
          runs: 0,
          drops: 0,
          points: 0,
          items: {},
          kinds: e.kinds,
          tournament: tournamentOfDungeon(e.name)?.id,
        }))
        return { ...p, dungeons: [...p.dungeons, ...added] }
      }),
    [update],
  )
  const removeDungeon = useCallback(
    (id: string) => update((p) => ({ ...p, dungeons: p.dungeons.filter((d) => d.id !== id), history: p.history.filter((h) => h.dungeonId !== id) })),
    [update],
  )
  const patchDungeon = useCallback(
    (id: string, patch: Partial<Dungeon>) =>
      update((p) => ({ ...p, dungeons: p.dungeons.map((d) => (d.id === id ? { ...d, ...patch } : d)) })),
    [update],
  )
  const resetDungeon = useCallback(
    (id: string) =>
      update((p) => ({
        ...p,
        dungeons: p.dungeons.map((d) => (d.id === id ? { ...d, runs: 0, drops: 0, points: 0, items: {} } : d)),
        history: p.history.filter((h) => h.dungeonId !== id),
      })),
    [update],
  )

  // Un run terminé : points = 0 s'il n'y a pas eu de drop ; « items » détaille les objets obtenus.
  const logRun = useCallback(
    (id: string, points: number, items?: Record<string, number>) =>
      update((p) => {
        const pts = int(points)
        if (!p.dungeons.some((d) => d.id === id)) return p
        const got = cleanItems(items)
        const dungeon = p.dungeons.find((d) => d.id === id)
        const tid = dungeon?.tournament
        return {
          ...p,
          current: Math.min(1e7, p.current + pts),
          tournaments: tid ? { ...p.tournaments, [tid]: Math.min(1e9, (p.tournaments[tid] ?? 0) + pts) } : p.tournaments,
          dungeons: p.dungeons.map((d) => {
            if (d.id !== id) return d
            const merged = { ...d.items }
            for (const [k, n] of Object.entries(got)) merged[k] = (merged[k] ?? 0) + n
            return { ...d, runs: d.runs + 1, drops: d.drops + (pts > 0 ? 1 : 0), points: d.points + pts, items: merged }
          }),
          history: [...p.history, { dungeonId: id, points: pts, items: got, tournament: tid }].slice(-MAX_HISTORY),
        }
      }),
    [update],
  )

  // Annule le dernier run enregistré.
  const undo = useCallback(
    () =>
      update((p) => {
        const last = p.history[p.history.length - 1]
        if (!last) return p
        const tid = last.tournament
        return {
          ...p,
          current: Math.max(0, p.current - last.points),
          tournaments: tid ? { ...p.tournaments, [tid]: Math.max(0, (p.tournaments[tid] ?? 0) - last.points) } : p.tournaments,
          dungeons: p.dungeons.map((d) => {
            if (d.id !== last.dungeonId) return d
            const items = { ...d.items }
            for (const [k, n] of Object.entries(last.items ?? {})) {
              const left = (items[k] ?? 0) - n
              if (left > 0) items[k] = left
              else delete items[k]
            }
            return {
              ...d,
              runs: Math.max(0, d.runs - 1),
              drops: Math.max(0, d.drops - (last.points > 0 ? 1 : 0)),
              points: Math.max(0, d.points - last.points),
              items,
            }
          }),
          history: p.history.slice(0, -1),
        }
      }),
    [update],
  )

  return { ...stored, setTournament, setEvent, setTarget, setCurrent, addDungeon, addEventDungeons, removeDungeon, patchDungeon, resetDungeon, logRun, undo }
}

export type Chase = ReturnType<typeof useChase>

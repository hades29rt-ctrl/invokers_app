// Garanties d'invocation (« pity ») et bonus : compteurs regroupés par type d'invocation.
import { useCallback, useEffect, useMemo, useState } from 'react'

// « garantie » : après N invocations sans la rareté visée, elle est garantie.
// « bonus » : après N étoiles d'invocation utilisées, un objet est offert.
export type CounterKind = 'garantie' | 'bonus'

export interface PityCounter {
  id: string
  kind: CounterKind
  threshold: number
  what: string // ce qui est garanti ou offert
  missing?: string // « sans … » : la rareté qu'on n'obtient pas (garanties)
}

export interface PityGroup {
  id: string
  name: string // type d'invocation
  color: string
  counters: PityCounter[]
  custom?: boolean // groupe ajouté par l'utilisateur
}

// Relevé sur l'écran « Système de garanties » du jeu.
export const DEFAULT_GROUPS: PityGroup[] = [
  {
    id: 'modernite',
    name: 'Étoile de modernité',
    color: '#4ade80',
    counters: [
      { id: 'modernite', kind: 'garantie', threshold: 40, what: 'Invocateur recherché lumière ou obscurité', missing: 'recherché' },
    ],
  },
  {
    id: 'avenir',
    name: "Étoile de l'avenir",
    color: '#d946ef',
    counters: [
      { id: 'avenir', kind: 'garantie', threshold: 190, what: 'Invocateur légendaire terre, vent, eau ou feu', missing: 'légendaire' },
    ],
  },
  {
    id: 'destin',
    name: 'Étoiles du destin et de la destinée',
    color: '#818cf8',
    counters: [
      { id: 'destin-g', kind: 'garantie', threshold: 30, what: 'Invocateur épique terre, vent, eau ou feu', missing: 'épique' },
      { id: 'destin-b', kind: 'bonus', threshold: 85, what: 'Étoile du divin GRATUITE' },
    ],
  },
  {
    id: 'divin',
    name: 'Étoile du divin',
    color: '#fb923c',
    counters: [
      { id: 'divin-g', kind: 'garantie', threshold: 15, what: 'Invocateur légendaire terre, vent, eau ou feu', missing: 'légendaire' },
      { id: 'divin-b', kind: 'bonus', threshold: 45, what: 'Invocateur légendaire de terre, vent, eau ou feu GRATUIT' },
    ],
  },
  {
    id: 'radiance',
    name: 'Étoile de radiance',
    color: '#67e8f9',
    counters: [
      { id: 'radiance-e', kind: 'garantie', threshold: 30, what: 'Invocateur épique lumière ou obscurité', missing: 'épique' },
      { id: 'radiance-l', kind: 'garantie', threshold: 200, what: 'Invocateur légendaire lumière ou obscurité', missing: 'légendaire' },
      { id: 'radiance-b', kind: 'bonus', threshold: 10, what: 'Étoile de radiance GRATUITE' },
    ],
  },
]

const KEY = 'invokers.pity.v1'

interface Stored {
  counts: Record<string, number> // valeur de chaque compteur
  custom: PityGroup[]
}

const EMPTY: Stored = { counts: {}, custom: [] }

function sanitize(raw: unknown): Stored {
  const out: Stored = { counts: {}, custom: [] }
  if (!raw || typeof raw !== 'object') return out
  const r = raw as { counts?: unknown; custom?: unknown }
  if (r.counts && typeof r.counts === 'object') {
    for (const [id, v] of Object.entries(r.counts as Record<string, unknown>)) {
      const n = Math.round(Number(v))
      if (Number.isFinite(n) && n >= 0) out.counts[id] = n
    }
  }
  if (Array.isArray(r.custom)) {
    for (const g of r.custom as Record<string, unknown>[]) {
      if (!g || typeof g.id !== 'string') continue
      const gid: string = g.id
      const color = typeof g.color === 'string' ? g.color : '#38bdf8'
      // Ancien format : un compteur seul (nom, seuil) ; nouveau format : un groupe de compteurs.
      const list = Array.isArray(g.counters) ? (g.counters as Record<string, unknown>[]) : [g]
      const counters: PityCounter[] = []
      list.forEach((c) => {
        const threshold = Math.round(Number(c.threshold))
        if (!(threshold >= 1)) return
        const kind: CounterKind = c.kind === 'bonus' ? 'bonus' : 'garantie'
        counters.push({
          id: Array.isArray(g.counters) && typeof c.id === 'string' ? c.id : gid,
          kind,
          threshold: Math.min(9999, threshold),
          what: String((c.what ?? c.guaranteed) ?? '').slice(0, 80),
          missing: typeof c.missing === 'string' ? c.missing.slice(0, 30) : undefined,
        })
      })
      if (counters.length > 0 && typeof g.name === 'string') {
        out.custom.push({ id: gid, name: g.name.slice(0, 40), color, counters, custom: true })
      }
    }
  }
  return out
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
    // stockage indisponible : les comptes restent en mémoire pour la session
  }
}

// Ajoute des invocations : au seuil, la garantie (ou le bonus) est donnée et le compteur repart de zéro.
const advance = (cur: number, delta: number, threshold: number) => {
  const next = cur + delta
  if (next < 0) return 0
  return next % threshold
}

export function usePity() {
  const [stored, setStored] = useState<Stored>(load)

  // L'application et l'overlay partagent le même stockage : on se resynchronise à chaque changement.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY || e.key === null) setStored(load())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const groups = useMemo(() => [...DEFAULT_GROUPS, ...stored.custom], [stored.custom])

  const update = useCallback((fn: (prev: Stored) => Stored) => {
    setStored((prev) => {
      const next = fn(prev)
      persist(next)
      return next
    })
  }, [])

  const allGroups = (prev: Stored) => [...DEFAULT_GROUPS, ...prev.custom]

  // +1 invocation sur tous les compteurs du type d'invocation (une invocation = une étoile).
  const addGroup = useCallback(
    (groupId: string, delta: number) =>
      update((prev) => {
        const g = allGroups(prev).find((x) => x.id === groupId)
        if (!g) return prev
        const counts = { ...prev.counts }
        for (const c of g.counters) counts[c.id] = advance(counts[c.id] ?? 0, delta, c.threshold)
        return { ...prev, counts }
      }),
    [update],
  )

  // Correction d'un seul compteur.
  const addCounter = useCallback(
    (counterId: string, delta: number) =>
      update((prev) => {
        const c = allGroups(prev).flatMap((g) => g.counters).find((x) => x.id === counterId)
        if (!c) return prev
        return { ...prev, counts: { ...prev.counts, [counterId]: advance(prev.counts[counterId] ?? 0, delta, c.threshold) } }
      }),
    [update],
  )

  const setCounter = useCallback(
    (counterId: string, value: number) =>
      update((prev) => {
        const c = allGroups(prev).flatMap((g) => g.counters).find((x) => x.id === counterId)
        if (!c || !Number.isFinite(value)) return prev
        const v = Math.min(c.threshold - 1, Math.max(0, Math.round(value)))
        return { ...prev, counts: { ...prev.counts, [counterId]: v } }
      }),
    [update],
  )

  // Rareté obtenue avant la garantie : le compteur repart de zéro.
  const resetCounter = useCallback((counterId: string) => setCounter(counterId, 0), [setCounter])

  const addCustomGroup = useCallback(
    (name: string, threshold: number, what: string, missing: string, kind: CounterKind) =>
      update((prev) => {
        const id = `perso-${Date.now().toString(36)}`
        const group: PityGroup = {
          id,
          name: name.trim().slice(0, 40) || 'Invocation',
          color: '#38bdf8',
          custom: true,
          counters: [
            {
              id,
              kind,
              threshold: Math.min(9999, Math.max(1, Math.round(threshold) || 1)),
              what: what.trim().slice(0, 80),
              missing: kind === 'garantie' ? missing.trim().slice(0, 30) : undefined,
            },
          ],
        }
        return { ...prev, custom: [...prev.custom, group] }
      }),
    [update],
  )

  const removeGroup = useCallback(
    (groupId: string) =>
      update((prev) => {
        const g = prev.custom.find((x) => x.id === groupId)
        const counts = { ...prev.counts }
        g?.counters.forEach((c) => delete counts[c.id])
        return { counts, custom: prev.custom.filter((x) => x.id !== groupId) }
      }),
    [update],
  )

  return { groups, counts: stored.counts, addGroup, addCounter, setCounter, resetCounter, addCustomGroup, removeGroup }
}

export type Pity = ReturnType<typeof usePity>

// Texte court d'un compteur.
export const counterText = (c: PityCounter) =>
  c.kind === 'garantie'
    ? `${c.what} garanti, toutes les ${c.threshold} invocations sans ${c.missing || 'la rareté visée'}`
    : `${c.what}, toutes les ${c.threshold} étoiles`
